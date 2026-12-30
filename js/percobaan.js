const KUNCI = { MTK: "zoal.percobaan", BIN: "zoal.percobaan.BIN" };
const POLA_ID = {
  MTK: /^SOAL-MTK-[ABC]-(?:BIL|ALJ|PGK|GEO|ADP)(?:-[0-9]{2}){4}(?![\s\S])/,
  BIN: /^SOAL-BIN-[ABC]-(?:SIM|BAC|BIC|TUL)(?:-[0-9]{2}){4}(?![\s\S])/
};
const POLA_TANGGAL = /^[0-9]{4}-[0-9]{2}-[0-9]{2}(?![\s\S])/;

const mapelDari = (id) => typeof id === "string" ?
  Object.keys(POLA_ID).find((mapel) => POLA_ID[mapel].test(id)) ?? null : null;
const hasilSah = (hasil) => hasil === "benar" || hasil === "salah";
const tanggalSah = (tanggal) => typeof tanggal === "string" && POLA_TANGGAL.test(tanggal);
const objek = (nilai) => nilai !== null && typeof nilai === "object" && !Array.isArray(nilai);
const kamus = () => Object.create(null);
const kosong = () => ({ skema: 1, soal: kamus() });

// Di memori: [tanggal, hasil, habis]. habis berarti sudah dua kali salah pada tanggal itu.
// Di penyimpanan, habis ditulis terpisah supaya versi lama situs tetap dapat membaca "soal".
function tulis(isi) {
  const hasil = { skema: 1, soal: {}, habis: {} };
  for (const [id, [tanggal, nilai, habis]] of Object.entries(isi.soal)) {
    hasil.soal[id] = [tanggal, nilai];
    if (habis) hasil.habis[id] = tanggal;
  }
  return JSON.stringify(hasil);
}

// Catatan sesudah satu jawaban; objek yang sama berarti jawaban itu tidak dihitung.
function sesudah(lama, tanggal, hasil) {
  if (lama?.[0] !== tanggal) return [tanggal, hasil, false];
  if (lama[1] === "benar" || lama[2]) return lama;
  return hasil === "benar" ? [tanggal, "benar", false] : [tanggal, "salah", true];
}

// Untuk tanggal yang sama, catatan yang lebih jauh didahulukan: benar, habis, lalu salah.
const tahap = (nilai) => nilai[1] === "benar" ? 2 : nilai[2] ? 1 : 0;

// Hanya menerima bagian yang dikenal. null menandai skema yang lebih baru.
function uraikan(mapel, teks) {
  let isi;
  if (typeof teks === "string") {
    try { isi = JSON.parse(teks); } catch { /* Teks rusak dianggap kosong. */ }
  }
  const hasil = kosong();
  if (!objek(isi) || !Number.isInteger(isi.skema) || isi.skema <= 0) return hasil;
  if (isi.skema > 1) return null;
  if (objek(isi.soal)) {
    for (const [id, nilai] of Object.entries(isi.soal)) {
      if (mapelDari(id) === mapel && Array.isArray(nilai) && nilai.length === 2 &&
        tanggalSah(nilai[0]) && hasilSah(nilai[1])) {
        const habis = nilai[1] === "salah" && objek(isi.habis) &&
          Object.prototype.hasOwnProperty.call(isi.habis, id) && isi.habis[id] === nilai[0];
        hasil.soal[id] = [nilai[0], nilai[1], habis];
      }
    }
  }
  return hasil;
}

function isiSama(a, b) {
  // Perubahan tanggal saja tidak mengubah hasil yang dipantau.
  const daftar = Object.keys(a.soal);
  return daftar.length === Object.keys(b.soal).length &&
    daftar.every((id) => a.soal[id][1] === b.soal[id]?.[1] && a.soal[id][2] === b.soal[id][2]);
}

// Satu mata pelajaran: isinya, catatan tertunda, dan cara menyimpannya.
function buatWadah(mapel, buka) {
  const kunci = KUNCI[mapel];
  let dasar = kosong();
  let tertunda = kamus();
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
        for (const [id, nilai] of Object.entries(tertunda)) {
          const tersimpan = dasar.soal[id];
          if (tersimpan?.[0] === nilai[0] && tahap(tersimpan) >= tahap(nilai)) delete tertunda[id];
        }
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
    const ada = dasar.soal[id] !== undefined;
    delete dasar.soal[id];
    return ada;
  }

  function nilaiIsi(id) { return tertunda[id] ?? dasar.soal[id]; }

  function gabungan() {
    return { skema: 1, soal: Object.assign(kamus(), dasar.soal, tertunda) };
  }

  function tersimpan() {
    return terbaca && !skemaBaru && !gantiSeluruhnya && belumTerhapus.size === 0 &&
      Object.keys(tertunda).length === 0;
  }

  function sudahTersimpan(isi) {
    dasar = isi;
    tertunda = kamus();
    gantiSeluruhnya = false;
    belumTerhapus.clear();
    terbaca = true;
    skemaBaru = false;
  }

  return {
    mapel, kunci, nilaiIsi, gabungan, tersimpan,
    bacaUlang() { bacaUlang(); },
    pulihkan() { if (!tersimpan()) bacaUlang(true); },
    catat(id, hasil, tanggal) {
      const penyimpanan = bacaUlang();
      const dapatDitulis = penyimpanan && (!skemaBaru || gantiSeluruhnya);
      // Catatan tertunda dari tanggal berbeda tidak menggeser catatan hari ini.
      if (dapatDitulis && !gantiSeluruhnya && dasar.soal[id]?.[0] === tanggal &&
        tertunda[id] && tertunda[id][0] !== tanggal) delete tertunda[id];
      const lama = nilaiIsi(id);
      const baru = sesudah(lama, tanggal, hasil);
      if (baru !== lama) tertunda[id] = baru;
      // Jika soal ini sudah tersimpan, tetap coba menyimpan soal lain yang tertunda.
      let berhasil = Boolean(dapatDitulis && !gantiSeluruhnya &&
        dasar.soal[id]?.[0] === tanggal && tertunda[id] === undefined);
      if (dapatDitulis && (gantiSeluruhnya || Object.keys(tertunda).length > 0)) {
        const isi = gabungan();
        try {
          penyimpanan.setItem(kunci, tulis(isi));
          sudahTersimpan(isi);
          berhasil = true;
        } catch { /* Percobaan tertunda tetap diingat. */ }
      }
      return berhasil;
    },
    hapusSoal(daftarId) {
      for (const id of daftarId) {
        delete tertunda[id];
        buang(id);
        belumTerhapus.add(id);
      }
      const penyimpanan = bacaUlang();
      if (!penyimpanan || (skemaBaru && !gantiSeluruhnya)) return false;
      const isi = gabungan();
      try { penyimpanan.setItem(kunci, tulis(isi)); }
      catch { return false; /* Penghapusan tetap berlaku di memori. */ }
      sudahTersimpan(isi);
      return true;
    },
    hapus() {
      dasar = kosong();
      tertunda = kamus();
      gantiSeluruhnya = true;
      try {
        const penyimpanan = buka();
        try { penyimpanan.removeItem(kunci); }
        catch { penyimpanan.setItem(kunci, tulis(dasar)); }
        sudahTersimpan(dasar);
        return true;
      } catch { return false; /* Penghapusan tetap berlaku di memori. */ }
    }
  };
}

export function buatPercobaan(opsi = {}) {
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
        try { console.error("Pemantau percobaan gagal:", galat); } catch { /* Tetap lanjut. */ }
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
    } catch { /* Percobaan tetap dapat dipakai tanpa pendengar. */ }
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

  return {
    catat(id, hasil) {
      const mapel = mapelDari(id);
      if (mapel === null || !hasilSah(hasil)) return false;
      const tanggal = hariIni();
      if (!tanggalSah(tanggal)) return false;
      mulai();
      return ubah([wadah[mapel]], () => wadah[mapel].catat(id, hasil, tanggal));
    },
    hasil(id) {
      const mapel = mapelDari(id);
      if (mapel === null) return "belum";
      mulai();
      return wadah[mapel].nilaiIsi(id)?.[1] ?? "belum";
    },
    // Benar jika soal ini sudah dua kali salah hari ini; jawaban berikutnya dihitung besok.
    habisHariIni(id) {
      const mapel = mapelDari(id);
      if (mapel === null) return false;
      mulai();
      const tanggal = hariIni();
      const nilai = wadah[mapel].nilaiIsi(id);
      return tanggalSah(tanggal) && nilai?.[0] === tanggal && nilai[2] === true;
    },
    hapusSoal,
    hapusSemua,
    keadaan,
    pantau
  };
}

export const percobaan = buatPercobaan();
