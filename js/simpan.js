const KUNCI = { MTK: "zoal.kemajuan", BIN: "zoal.kemajuan.BIN" };
const POLA_ID = {
  MTK: /^SOAL-MTK-[ABC]-(?:BIL|ALJ|PGK|GEO|ADP)(?:-[0-9]{2}){4}(?![\s\S])/,
  BIN: /^SOAL-BIN-[ABC]-(?:SIM|BAC|BIC|TUL)(?:-[0-9]{2}){4}(?![\s\S])/
};
const DAFTAR_KELAS = ["", "I", "II", "III", "IV", "V", "VI"];

const mapelDari = (id) => typeof id === "string" ?
  Object.keys(POLA_ID).find((mapel) => POLA_ID[mapel].test(id)) ?? null : null;
const hasilSah = (hasil) => hasil === "benar" || hasil === "salah";
const kelasSah = (kelas) => DAFTAR_KELAS.includes(kelas);
const objek = (nilai) => nilai !== null && typeof nilai === "object" && !Array.isArray(nilai);
const kamus = () => Object.create(null);
// Kelas berlaku untuk kedua mata pelajaran, jadi hanya disimpan bersama kemajuan MTK.
const kosong = (mapel) => mapel === "MTK" ?
  { skema: 1, soal: kamus(), terakhir: null, kelas: "" } : { skema: 1, soal: kamus(), terakhir: null };
const tanpaPerubahan = () => ({ soal: kamus(), terakhir: undefined, kelas: undefined });

// Hanya menerima bagian yang dikenal. null menandai skema yang lebih baru.
function uraikan(mapel, teks) {
  let isi;
  if (typeof teks === "string") {
    try { isi = JSON.parse(teks); } catch { /* Teks rusak dianggap kosong. */ }
  }
  const hasil = kosong(mapel);
  if (!objek(isi) || !Number.isInteger(isi.skema) || isi.skema <= 0) return hasil;
  if (isi.skema > 1) return null;
  if (objek(isi.soal)) {
    for (const [id, nilai] of Object.entries(isi.soal)) {
      if (mapelDari(id) === mapel && hasilSah(nilai)) hasil.soal[id] = nilai;
    }
  }
  if (mapelDari(isi.terakhir) === mapel) hasil.terakhir = isi.terakhir;
  if (mapel === "MTK" && kelasSah(isi.kelas)) hasil.kelas = isi.kelas;
  return hasil;
}

function isiSama(a, b) {
  if (a.terakhir !== b.terakhir || a.kelas !== b.kelas) return false;
  const daftar = Object.keys(a.soal);
  return daftar.length === Object.keys(b.soal).length &&
    daftar.every((id) => a.soal[id] === b.soal[id]);
}

// Satu mata pelajaran: isinya, catatan tertunda, dan cara menyimpannya.
function buatWadah(mapel, buka) {
  const kunci = KUNCI[mapel];
  let dasar = kosong(mapel);
  let tertunda = tanpaPerubahan();
  let terbaca = false;
  let skemaBaru = false;
  // Jika penghapusan gagal, isi lama tidak boleh dihidupkan kembali.
  let gantiSeluruhnya = false;
  // Soal yang sudah dihapus di memori, tetapi masih ada di penyimpanan karena belum dapat ditulis.
  const belumTerhapus = new Set();

  function bacaUlang(hapusLunas = false) {
    try {
      const penyimpanan = buka();
      const teks = penyimpanan.getItem(kunci);
      const isi = uraikan(mapel, teks);
      terbaca = true;
      skemaBaru = isi === null;
      // Isi yang gagal dihapus ternyata sudah tidak ada.
      if (hapusLunas && teks === null) gantiSeluruhnya = false;
      if (!skemaBaru && !gantiSeluruhnya) {
        dasar = isi;
        for (const id of belumTerhapus) if (!buang(id)) belumTerhapus.delete(id);
      }
      return penyimpanan;
    } catch {
      // Pertahankan isi terakhir yang baik jika akses gagal.
      terbaca = false;
      return null;
    }
  }

  // Mengembalikan apakah soal itu masih tercatat di isi terakhir yang dibaca.
  function buang(id) {
    const ada = dasar.soal[id] !== undefined || dasar.terakhir === id;
    delete dasar.soal[id];
    if (dasar.terakhir === id) dasar.terakhir = null;
    return ada;
  }

  function status(id) { return tertunda.soal[id] ?? dasar.soal[id] ?? "belum"; }
  function terakhir() { return tertunda.terakhir ?? dasar.terakhir; }
  function kelas() { return tertunda.kelas ?? dasar.kelas; }

  function gabungan() {
    const isi = {
      skema: 1,
      soal: Object.assign(kamus(), dasar.soal, tertunda.soal),
      terakhir: terakhir()
    };
    if (mapel === "MTK") isi.kelas = kelas();
    return isi;
  }

  function tersimpan() {
    return terbaca && !skemaBaru && !gantiSeluruhnya && belumTerhapus.size === 0 &&
      tertunda.terakhir === undefined && tertunda.kelas === undefined &&
      Object.keys(tertunda.soal).length === 0;
  }

  function sudahTersimpan(isi) {
    dasar = isi;
    tertunda = tanpaPerubahan();
    gantiSeluruhnya = false;
    belumTerhapus.clear();
    terbaca = true;
    skemaBaru = false;
  }

  function tulis() {
    // Baca kembali agar perubahan yang sudah ditulis tab lain ikut dipertahankan.
    const penyimpanan = bacaUlang();
    if (!penyimpanan || (skemaBaru && !gantiSeluruhnya)) return false;
    const isi = gabungan();
    try { penyimpanan.setItem(kunci, JSON.stringify(isi)); }
    catch { return false; }
    sudahTersimpan(isi);
    return true;
  }

  return {
    mapel, kunci, status, terakhir, kelas, gabungan, tersimpan,
    bacaUlang() { bacaUlang(); },
    pulihkan() { if (!tersimpan()) bacaUlang(true); },
    catat(id, hasil) { tertunda.soal[id] = hasil; return tulis(); },
    ingatTerakhir(id) { tertunda.terakhir = id; return tulis(); },
    ingatKelas(nilai) { tertunda.kelas = nilai; return tulis(); },
    hapusSoal(daftarId) {
      for (const id of daftarId) {
        delete tertunda.soal[id];
        if (tertunda.terakhir === id) tertunda.terakhir = undefined;
        buang(id);
        belumTerhapus.add(id);
      }
      return tulis(); // Jika gagal, penghapusan tetap berlaku di memori.
    },
    hapus() {
      dasar = kosong(mapel);
      tertunda = tanpaPerubahan();
      gantiSeluruhnya = true;
      try {
        const penyimpanan = buka();
        try { penyimpanan.removeItem(kunci); }
        catch { penyimpanan.setItem(kunci, JSON.stringify(dasar)); }
        sudahTersimpan(dasar);
        return true;
      } catch { return false; /* Penghapusan tetap berlaku di memori. */ }
    }
  };
}

export function buatSimpanan(opsi = {}) {
  const wadah = { MTK: buatWadah("MTK", buka), BIN: buatWadah("BIN", buka) };
  const semua = Object.values(wadah);
  const paraPemantau = new Set();
  let dimulai = false;

  function buka() {
    const pembuka = opsi?.bukaPenyimpanan;
    return pembuka === undefined ? globalThis.localStorage : pembuka();
  }

  function semuaTersimpan() { return semua.every((satu) => satu.tersimpan()); }

  // Menjalankan perubahan, lalu memberi tahu pemantau satu kali jika ada yang berubah.
  function ubah(sasaran, perubahan) {
    const sebelum = semua.map((satu) => satu.gabungan());
    const tersimpan = semuaTersimpan();
    const hasil = perubahan();
    // Penyimpanan sudah dapat dipakai lagi: mata pelajaran lain cukup dibaca ulang, tidak ditulis.
    if (sasaran.some((satu) => satu.tersimpan())) {
      for (const satu of semua) if (!sasaran.includes(satu)) satu.pulihkan();
    }
    if (tersimpan !== semuaTersimpan() ||
      semua.some((satu, i) => !isiSama(sebelum[i], satu.gabungan()))) beriTahu();
    return hasil;
  }

  function beriTahu() {
    // Pemantau baru menunggu perubahan berikutnya; yang sudah berhenti dilewati.
    for (const pemantau of [...paraPemantau]) {
      if (!paraPemantau.has(pemantau)) continue;
      try { pemantau.fungsi(); }
      catch (galat) {
        try { console.error("Pemantau simpanan gagal:", galat); } catch { /* Tetap lanjut. */ }
      }
    }
  }

  function segarkan(sasaran) {
    if (sasaran.length > 0) ubah(sasaran, () => { for (const satu of sasaran) satu.bacaUlang(); });
  }

  function mulai() {
    if (dimulai) return;
    dimulai = true;
    for (const satu of semua) satu.bacaUlang();
    try {
      const pilihan = opsi?.sasaran;
      const sasaran = pilihan === undefined ? globalThis.window : pilihan;
      sasaran?.addEventListener("storage", (peristiwa) => {
        segarkan(semua.filter((satu) => peristiwa.key === null || peristiwa.key === satu.kunci));
      });
      sasaran?.addEventListener("pageshow", (peristiwa) => {
        if (peristiwa.persisted === true) segarkan(semua);
      });
    } catch { /* Simpanan tetap dapat dipakai tanpa pendengar. */ }
  }

  // Hanya menghapus soal pada daftar ini. ID yang tidak dikenal dilewati.
  function hapusSoal(daftarId) {
    mulai();
    const perMapel = new Map();
    for (const id of Array.isArray(daftarId) ? daftarId : []) {
      const mapel = mapelDari(id);
      if (mapel !== null) perMapel.set(mapel, [...(perMapel.get(mapel) ?? []), id]);
    }
    if (perMapel.size === 0) return false;
    const sasaran = [...perMapel.keys()].map((mapel) => wadah[mapel]);
    return ubah(sasaran, () => sasaran.map((satu) => satu.hapusSoal(perMapel.get(satu.mapel))).every(Boolean));
  }

  // Tanpa isian berarti semua; nilai yang tidak dikenal tidak menghapus apa pun.
  function hapusSemua(mapel) {
    mulai();
    const sasaran = semua.filter((satu) => mapel === undefined || mapel === satu.mapel);
    if (sasaran.length === 0) return false;
    return ubah(sasaran, () => sasaran.map((satu) => satu.hapus()).every(Boolean));
  }

  function keadaan() {
    mulai();
    return semuaTersimpan() ? "tersimpan" : "tidak-tersimpan";
  }

  function pantau(fungsi) {
    mulai();
    if (typeof fungsi !== "function") return () => {};
    const pemantau = { fungsi };
    paraPemantau.add(pemantau);
    return () => { paraPemantau.delete(pemantau); };
  }

  function nilaiStatus(id) {
    const mapel = mapelDari(id);
    return mapel === null ? "belum" : wadah[mapel].status(id);
  }

  return {
    status(id) {
      mulai();
      return nilaiStatus(id);
    },
    catat(id, hasil) {
      mulai();
      const mapel = mapelDari(id);
      if (mapel === null || !hasilSah(hasil)) return false;
      return ubah([wadah[mapel]], () => wadah[mapel].catat(id, hasil));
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
    soalTerakhir(mapel = "MTK") {
      mulai();
      return semua.find((satu) => satu.mapel === mapel)?.terakhir() ?? null;
    },
    ingatTerakhir(id) {
      mulai();
      const mapel = mapelDari(id);
      if (mapel === null) return false;
      return ubah([wadah[mapel]], () => wadah[mapel].ingatTerakhir(id));
    },
    kelas() {
      mulai();
      return wadah.MTK.kelas();
    },
    ingatKelas(kelas) {
      mulai();
      if (!kelasSah(kelas)) return false;
      return ubah([wadah.MTK], () => wadah.MTK.ingatKelas(kelas));
    },
    hapusSoal,
    hapusSemua,
    keadaan,
    pantau
  };
}

export const simpanan = buatSimpanan();
