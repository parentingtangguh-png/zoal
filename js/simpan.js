const KUNCI = "zoal.kemajuan";
const POLA_ID = /^SOAL-MTK-[ABC]-(?:BIL|ALJ|PGK|GEO|ADP)(?:-[0-9]{2}){4}(?![\s\S])/;
const DAFTAR_KELAS = ["", "I", "II", "III", "IV", "V", "VI"];

const idSah = (id) => typeof id === "string" && POLA_ID.test(id);
const hasilSah = (hasil) => hasil === "benar" || hasil === "salah";
const kelasSah = (kelas) => DAFTAR_KELAS.includes(kelas);
const objek = (nilai) => nilai !== null && typeof nilai === "object" && !Array.isArray(nilai);
const kamus = () => Object.create(null);
const kosong = () => ({ skema: 1, soal: kamus(), terakhir: null, kelas: "" });
const tanpaPerubahan = () => ({ soal: kamus(), terakhir: undefined, kelas: undefined });

// Hanya menerima bagian yang dikenal. null menandai skema yang lebih baru.
function uraikan(teks) {
  let isi;
  if (typeof teks === "string") {
    try { isi = JSON.parse(teks); } catch { /* Teks rusak dianggap kosong. */ }
  }
  const hasil = kosong();
  if (!objek(isi) || !Number.isInteger(isi.skema) || isi.skema <= 0) return hasil;
  if (isi.skema > 1) return null;
  if (objek(isi.soal)) {
    for (const [id, nilai] of Object.entries(isi.soal)) {
      if (idSah(id) && hasilSah(nilai)) hasil.soal[id] = nilai;
    }
  }
  if (idSah(isi.terakhir)) hasil.terakhir = isi.terakhir;
  if (kelasSah(isi.kelas)) hasil.kelas = isi.kelas;
  return hasil;
}

function isiSama(a, b) {
  if (a.terakhir !== b.terakhir || a.kelas !== b.kelas) return false;
  const daftar = Object.keys(a.soal);
  return daftar.length === Object.keys(b.soal).length &&
    daftar.every((id) => a.soal[id] === b.soal[id]);
}

export function buatSimpanan(opsi = {}) {
  let dimulai = false;
  let dasar = kosong();
  let tertunda = tanpaPerubahan();
  let terbaca = false;
  let skemaBaru = false;
  // Jika penghapusan gagal, isi lama tidak boleh dihidupkan kembali.
  let gantiSeluruhnya = false;
  const paraPemantau = new Set();

  function buka() {
    const pembuka = opsi?.bukaPenyimpanan;
    return pembuka === undefined ? globalThis.localStorage : pembuka();
  }

  function bacaUlang() {
    try {
      const penyimpanan = buka();
      const isi = uraikan(penyimpanan.getItem(KUNCI));
      terbaca = true;
      skemaBaru = isi === null;
      if (!skemaBaru && !gantiSeluruhnya) dasar = isi;
      return penyimpanan;
    } catch {
      // Pertahankan isi terakhir yang baik jika akses gagal.
      terbaca = false;
      return null;
    }
  }

  function nilaiStatus(id) {
    return idSah(id) ? tertunda.soal[id] ?? dasar.soal[id] ?? "belum" : "belum";
  }

  function nilaiTerakhir() { return tertunda.terakhir ?? dasar.terakhir; }
  function nilaiKelas() { return tertunda.kelas ?? dasar.kelas; }

  function gabungan() {
    return {
      skema: 1,
      soal: Object.assign(kamus(), dasar.soal, tertunda.soal),
      terakhir: nilaiTerakhir(),
      kelas: nilaiKelas()
    };
  }

  function nilaiKeadaan() {
    return !terbaca || skemaBaru || gantiSeluruhnya ||
      tertunda.terakhir !== undefined || tertunda.kelas !== undefined ||
      Object.keys(tertunda.soal).length > 0 ? "tidak-tersimpan" : "tersimpan";
  }

  function potret() { return { isi: gabungan(), keadaan: nilaiKeadaan() }; }

  function beriTahu(sebelum) {
    if (sebelum.keadaan === nilaiKeadaan() && isiSama(sebelum.isi, gabungan())) return;
    // Pemantau baru menunggu perubahan berikutnya; yang sudah berhenti dilewati.
    for (const pemantau of [...paraPemantau]) {
      if (!paraPemantau.has(pemantau)) continue;
      try { pemantau.fungsi(); }
      catch (galat) {
        try { console.error("Pemantau simpanan gagal:", galat); } catch { /* Tetap lanjut. */ }
      }
    }
  }

  function segarkan() {
    const sebelum = potret();
    bacaUlang();
    beriTahu(sebelum);
  }

  function mulai() {
    if (dimulai) return;
    dimulai = true;
    bacaUlang();
    try {
      const pilihan = opsi?.sasaran;
      const sasaran = pilihan === undefined ? globalThis.window : pilihan;
      sasaran?.addEventListener("storage", (peristiwa) => {
        if (peristiwa.key === KUNCI || peristiwa.key === null) segarkan();
      });
      sasaran?.addEventListener("pageshow", (peristiwa) => {
        if (peristiwa.persisted === true) segarkan();
      });
    } catch { /* Simpanan tetap dapat dipakai tanpa pendengar. */ }
  }

  function sudahTersimpan(isi) {
    dasar = isi;
    tertunda = tanpaPerubahan();
    gantiSeluruhnya = false;
    terbaca = true;
    skemaBaru = false;
  }

  function tulis() {
    // Baca kembali agar perubahan yang sudah ditulis tab lain ikut dipertahankan.
    const penyimpanan = bacaUlang();
    if (!penyimpanan || (skemaBaru && !gantiSeluruhnya)) return false;
    const isi = gabungan();
    try { penyimpanan.setItem(KUNCI, JSON.stringify(isi)); }
    catch { return false; }
    sudahTersimpan(isi);
    return true;
  }

  function ubah(perubahan) {
    const sebelum = potret();
    perubahan();
    const berhasil = tulis();
    beriTahu(sebelum);
    return berhasil;
  }

  return {
    status(id) {
      mulai();
      return nilaiStatus(id);
    },
    catat(id, hasil) {
      mulai();
      if (!idSah(id) || !hasilSah(hasil)) return false;
      return ubah(() => { tertunda.soal[id] = hasil; });
    },
    ringkas(daftarId) {
      mulai();
      const hasil = { jumlah: 0, benar: 0, salah: 0, belum: 0 };
      try {
        if (!Array.isArray(daftarId)) return hasil;
        const panjang = daftarId.length;
        if (!Number.isInteger(panjang) || panjang < 0 || panjang > 0xFFFFFFFF) return hasil;
        hasil.jumlah = panjang;
        for (let i = 0; i < panjang; i++) {
          let status = "belum";
          try { status = nilaiStatus(daftarId[i]); } catch { /* ID tidak dapat dibaca. */ }
          hasil[status]++;
        }
      } catch { /* Masukan bukan daftar yang dapat dibaca. */ }
      return hasil;
    },
    soalTerakhir() {
      mulai();
      return nilaiTerakhir();
    },
    ingatTerakhir(id) {
      mulai();
      if (!idSah(id)) return false;
      return ubah(() => { tertunda.terakhir = id; });
    },
    kelas() {
      mulai();
      return nilaiKelas();
    },
    ingatKelas(kelas) {
      mulai();
      if (!kelasSah(kelas)) return false;
      return ubah(() => { tertunda.kelas = kelas; });
    },
    hapusSemua() {
      mulai();
      const sebelum = potret();
      dasar = kosong();
      tertunda = tanpaPerubahan();
      gantiSeluruhnya = true;
      let berhasil = false;
      try {
        const penyimpanan = buka();
        try { penyimpanan.removeItem(KUNCI); }
        catch { penyimpanan.setItem(KUNCI, JSON.stringify(dasar)); }
        berhasil = true;
        sudahTersimpan(dasar);
      } catch { /* Penghapusan tetap berlaku di memori. */ }
      beriTahu(sebelum);
      return berhasil;
    },
    keadaan() {
      mulai();
      return nilaiKeadaan();
    },
    pantau(fungsi) {
      mulai();
      if (typeof fungsi !== "function") return () => {};
      const pemantau = { fungsi };
      paraPemantau.add(pemantau);
      return () => { paraPemantau.delete(pemantau); };
    }
  };
}

export const simpanan = buatSimpanan();
