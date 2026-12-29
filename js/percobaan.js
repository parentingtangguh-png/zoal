const KUNCI = "zoal.percobaan";
const POLA_ID = /^SOAL-MTK-[ABC]-(?:BIL|ALJ|PGK|GEO|ADP)(?:-[0-9]{2}){4}(?![\s\S])/;
const POLA_TANGGAL = /^[0-9]{4}-[0-9]{2}-[0-9]{2}(?![\s\S])/;

const idSah = (id) => typeof id === "string" && POLA_ID.test(id);
const hasilSah = (hasil) => hasil === "benar" || hasil === "salah";
const tanggalSah = (tanggal) => typeof tanggal === "string" && POLA_TANGGAL.test(tanggal);
const objek = (nilai) => nilai !== null && typeof nilai === "object" && !Array.isArray(nilai);
const kamus = () => Object.create(null);
const kosong = () => ({ skema: 1, soal: kamus() });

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
      if (idSah(id) && Array.isArray(nilai) && nilai.length === 2 &&
        tanggalSah(nilai[0]) && hasilSah(nilai[1])) hasil.soal[id] = nilai;
    }
  }
  return hasil;
}

function isiSama(a, b) {
  // Perubahan tanggal saja tidak mengubah hasil yang dipantau.
  const daftar = Object.keys(a.soal);
  return daftar.length === Object.keys(b.soal).length &&
    daftar.every((id) => a.soal[id][1] === b.soal[id]?.[1]);
}

export function buatPercobaan(opsi = {}) {
  let dimulai = false;
  let dasar = kosong();
  let tertunda = kamus();
  let terbaca = false;
  let skemaBaru = false;
  // Jika penghapusan gagal, isi lama tidak boleh dihidupkan kembali.
  let gantiSeluruhnya = false;
  const paraPemantau = new Set();

  function buka() {
    const pembuka = opsi?.bukaPenyimpanan;
    return pembuka === undefined ? globalThis.localStorage : pembuka();
  }

  function hariIni() {
    try {
      const jam = opsi?.sekarang;
      const kini = jam === undefined ? new Date() : jam();
      const tahun = Date.prototype.getFullYear.call(kini);
      const bulan = Date.prototype.getMonth.call(kini) + 1;
      const hari = Date.prototype.getDate.call(kini);
      if (!Number.isInteger(tahun) || tahun < 0 || tahun > 9999) return null;
      return String(tahun).padStart(4, "0") + "-" +
        String(bulan).padStart(2, "0") + "-" + String(hari).padStart(2, "0");
    } catch { return null; }
  }

  function bacaUlang() {
    try {
      const penyimpanan = buka();
      const isi = uraikan(penyimpanan.getItem(KUNCI));
      terbaca = true;
      skemaBaru = isi === null;
      if (!skemaBaru && !gantiSeluruhnya) {
        dasar = isi;
        // Percobaan pada tanggal yang sama di penyimpanan didahulukan.
        for (const [id, nilai] of Object.entries(tertunda)) {
          if (dasar.soal[id]?.[0] === nilai[0]) delete tertunda[id];
        }
      }
      return penyimpanan;
    } catch {
      // Pertahankan isi terakhir yang baik jika akses gagal.
      terbaca = false;
      return null;
    }
  }

  function nilaiIsi(id) { return tertunda[id] ?? dasar.soal[id]; }

  function gabungan() {
    return { skema: 1, soal: Object.assign(kamus(), dasar.soal, tertunda) };
  }

  function nilaiKeadaan() {
    return !terbaca || skemaBaru || gantiSeluruhnya ||
      Object.keys(tertunda).length > 0 ? "tidak-tersimpan" : "tersimpan";
  }

  function potret() { return { isi: gabungan(), keadaan: nilaiKeadaan() }; }

  function beriTahu(sebelum) {
    if (sebelum.keadaan === nilaiKeadaan() && isiSama(sebelum.isi, gabungan())) return;
    // Pemantau baru menunggu perubahan berikutnya; yang sudah berhenti dilewati.
    for (const pemantau of [...paraPemantau]) {
      if (!paraPemantau.has(pemantau)) continue;
      try { pemantau.fungsi(); }
      catch (galat) {
        try { console.error("Pemantau percobaan gagal:", galat); } catch { /* Tetap lanjut. */ }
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
    } catch { /* Percobaan tetap dapat dipakai tanpa pendengar. */ }
  }

  function sudahTersimpan(isi) {
    dasar = isi;
    tertunda = kamus();
    gantiSeluruhnya = false;
    terbaca = true;
    skemaBaru = false;
  }

  return {
    catat(id, hasil) {
      if (!idSah(id) || !hasilSah(hasil)) return false;
      const tanggal = hariIni();
      if (!tanggalSah(tanggal)) return false;
      mulai();
      const sebelum = potret();
      const penyimpanan = bacaUlang();
      const dapatDitulis = penyimpanan && (!skemaBaru || gantiSeluruhnya);
      if (nilaiIsi(id)?.[0] !== tanggal) {
        if (dapatDitulis && !gantiSeluruhnya && dasar.soal[id]?.[0] === tanggal) {
          // Catatan tertunda dari tanggal berbeda tidak menggeser catatan hari ini.
          delete tertunda[id];
        } else tertunda[id] = [tanggal, hasil];
      }
      // Jika soal ini sudah tersimpan, tetap coba menyimpan soal lain yang tertunda.
      let berhasil = Boolean(dapatDitulis && !gantiSeluruhnya &&
        dasar.soal[id]?.[0] === tanggal && tertunda[id] === undefined);
      if (dapatDitulis && (gantiSeluruhnya || Object.keys(tertunda).length > 0)) {
        const isi = gabungan();
        try {
          penyimpanan.setItem(KUNCI, JSON.stringify(isi));
          sudahTersimpan(isi);
          berhasil = true;
        } catch { /* Percobaan tertunda tetap diingat. */ }
      }
      beriTahu(sebelum);
      return berhasil;
    },
    hasil(id) {
      if (!idSah(id)) return "belum";
      mulai();
      return nilaiIsi(id)?.[1] ?? "belum";
    },
    // Benar jika jawaban berikutnya pada hari ini tidak lagi mengubah catatan.
    sudahHariIni(id) {
      if (!idSah(id)) return false;
      mulai();
      const tanggal = hariIni();
      return tanggalSah(tanggal) && nilaiIsi(id)?.[0] === tanggal;
    },
    hapusSemua() {
      mulai();
      const sebelum = potret();
      dasar = kosong();
      tertunda = kamus();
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

export const percobaan = buatPercobaan();
