const FASE = ["A", "B", "C"];
const ELEMEN = {
  BIL: "Bilangan", ALJ: "Aljabar", PGK: "Pengukuran", GEO: "Geometri",
  ADP: "Analisis Data dan Peluang",
};
const KELAS = ["I", "II", "III", "IV", "V", "VI"];
const BENTUK = ["PG", "PGK", "IS", "UR", "TD", "SU", "TM", "BU"];
const KESULITAN = ["Mudah", "Sedang", "Sulit"];
const LEVEL = ["L1", "L2", "L3"];
const PENDAMPINGAN = ["P0", "P1", "P2", "P3", "P4"];
const BAGIAN_TP = "MTK-[ABC]-(?:BIL|ALJ|PGK|GEO|ADP)-[0-9]{2}";
const BAGIAN_SOAL = `SOAL-${BAGIAN_TP}(?:-[0-9]{2}){3}`;
const AKHIR = "(?![\\s\\S])";
const POLA_TP = new RegExp(`^TP-${BAGIAN_TP}${AKHIR}`);
const POLA_INDIKATOR = new RegExp(`^IND-${BAGIAN_TP}(?:-[0-9]{2}){2}${AKHIR}`);
const POLA_SOAL = new RegExp(`^${BAGIAN_SOAL}${AKHIR}`);
const POLA_ASET = new RegExp(`^(${BAGIAN_SOAL})-(?:(STATIS|PILIHAN-[A-D]|PEMBAHASAN)-v([0-9]+)\\.svg|(INTERAKTIF)-v([0-9]+)\\.html)${AKHIR}`);
const POLA_VERSI = /^[0-9a-f]{12}(?![\s\S])/;
const POLA_KODE = /^[A-Z]+[0-9]+(?![\s\S])/;
const POLA_KELOMPOK = /^K[0-9]+(?![\s\S])/;
const POLA_GAMBAR = /^D[0-9]+(?![\s\S])/;
const LAMBANG = ["=", "<", ">", "+", "−"];
const JENIS_IS = ["bilangan", "lambang", "operasi", "rentang", "puluhan_satuan", "dua_susunan", "persen", "desimal", "pecahan", "isian_ganda", "susunan_nilai", "rupiah", "petak", "durasi", "pecahan_campuran"];
const JENIS_BENTUK = { PG: "pilih_satu", PGK: "pilih_banyak", UR: "urutan", TD: "tandai", SU: "susun", TM: "kelompok", BU: "banyak" };
const ATURAN_JENIS = { pilih_satu: "N1", pilih_banyak: "N2", bilangan: "N1", lambang: "N1", rentang: "N4", puluhan_satuan: "N3", dua_susunan: "N6", urutan: "N3", tandai: "N6", susun: "N3", kelompok: "N3", banyak: "N3", persen: "N1", desimal: "N5", pecahan: "N5", rupiah: "N1", petak: "N1", durasi: "N1", isian_ganda: "N3", susunan_nilai: "N6", rubrik: "Rubrik ceklis" };
const PESAN = {
  luring: "Sambungan internet terputus. Periksa sambungan, lalu coba lagi.",
  waktu: "Waktu memuat data habis. Coba lagi saat sambungan lebih stabil.",
  peladen: "Peladen belum siap. Coba lagi nanti.",
  "tidak-ada": "Soal atau materi tidak tersedia.",
  rusak: "Data latihan tidak dapat dibaca. Silakan muat ulang.",
};
const RINCIAN = new WeakMap();

export class GalatData extends Error {
  constructor(kode, pesan = PESAN[kode], cause) {
    super(pesan);
    this.name = "GalatData";
    this.kode = kode;
    if (cause !== undefined) this.cause = cause;
  }
}

function galat(kode, sebab, rincian = {}) {
  const hasil = new GalatData(kode, PESAN[kode], sebab);
  RINCIAN.set(hasil, rincian);
  return hasil;
}

function rusak(bagian, alasan, rincian) {
  throw galat("rusak", new Error(`${bagian}: ${alasan}.`), rincian);
}

function wajib(kondisi, bagian, alasan) {
  if (!kondisi) rusak(bagian, alasan);
}

function objek(nilai) {
  return nilai !== null && typeof nilai === "object" && !Array.isArray(nilai);
}

function milik(obj, nama) {
  return Object.prototype.hasOwnProperty.call(obj, nama);
}

function lengkap(nilai, kunci, bagian) {
  wajib(objek(nilai), bagian, "harus berupa objek");
  for (const nama of kunci) wajib(milik(nilai, nama), `${bagian}.${nama}`, "kunci tidak ada");
}

function teks(nilai) { return typeof nilai === "string" && nilai.trim().length > 0; }
function punyaKotak(k) { return objek(k) && teks(k.label) && bilangan(k.kunci); }
function bilangan(nilai) { return Number.isSafeInteger(nilai) && nilai >= 0; }
function daftar(nilai) { return Array.isArray(nilai) && nilai.length > 0; }
function cocok(pola, nilai) { return typeof nilai === "string" && pola.test(nilai); }
function unik(nilai) { return new Set(nilai).size === nilai.length; }
function idTpSoal(id) { return `TP-${id.split("-").slice(1, 5).join("-")}`; }

function bekuDalam(nilai, terlihat = new WeakSet()) {
  if (nilai !== null && typeof nilai === "object" && !terlihat.has(nilai)) {
    terlihat.add(nilai);
    for (const isi of Object.values(nilai)) bekuDalam(isi, terlihat);
    Object.freeze(nilai);
  }
  return nilai;
}

function periksaRingkas(soal, idTp, bagian) {
  lengkap(soal, ["id", "kelas", "bentuk", "kesulitan"], bagian);
  wajib(cocok(POLA_SOAL, soal.id) && idTpSoal(soal.id) === idTp, `${bagian}.id`, "ID soal tidak sesuai TP");
  for (const [k, nilai] of Object.entries({ kelas: KELAS, bentuk: BENTUK, kesulitan: KESULITAN })) {
    wajib(nilai.includes(soal[k]), `${bagian}.${k}`, "nilai tidak sah");
  }
}

function idIndikatorSoal(id) { return `IND-${id.split("-").slice(1, -1).join("-")}`; }

function periksaIndikator(tp, bagian) {
  wajib(daftar(tp.indikator), bagian, "daftar indikator tidak sah atau kosong");
  const id = [];
  for (const [i, indikator] of tp.indikator.entries()) {
    const letak = `${bagian}[${i}]`;
    lengkap(indikator, ["id", "rumusan"], letak);
    wajib(cocok(POLA_INDIKATOR, indikator.id) && idTpSoal(indikator.id) === tp.id, `${letak}.id`, "ID indikator tidak sesuai TP");
    wajib(teks(indikator.rumusan), `${letak}.rumusan`, "rumusan tidak sah");
    wajib(i === 0 || id[i - 1] < indikator.id, `${letak}.id`, "ID indikator tidak urut atau berulang");
    id.push(indikator.id);
  }
  const harus = [...new Set(tp.soal.map(soal => idIndikatorSoal(soal.id)))].sort();
  wajib(id.length === harus.length && id.every((nilai, i) => nilai === harus[i]), bagian, "kumpulan ID indikator tidak sama dengan soal");
}

function samaNilai(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((nilai, i) => samaNilai(nilai, b[i]));
  }
  if (!objek(a) || !objek(b)) return false;
  const kunci = Object.keys(a);
  return kunci.length === Object.keys(b).length && kunci.every(k => milik(b, k) && samaNilai(a[k], b[k]));
}

function periksaIndeks(indeks) {
  lengkap(indeks, ["skema", "versi_data", "jumlah_soal", "fase"], "indeks");
  wajib(indeks.skema === 1, "indeks.skema", "skema harus 1");
  wajib(cocok(POLA_VERSI, indeks.versi_data), "indeks.versi_data", "versi tidak sah");
  wajib(bilangan(indeks.jumlah_soal), "indeks.jumlah_soal", "jumlah tidak sah");
  wajib(Array.isArray(indeks.fase), "indeks.fase", "harus berupa daftar");
  const faseDitemui = new Set(), tpDitemui = new Set(), soalDitemui = new Set();
  let denganIndikator = null;
  for (const [i, fase] of indeks.fase.entries()) {
    const bf = `indeks.fase[${i}]`;
    lengkap(fase, ["kode", "elemen"], bf);
    wajib(FASE.includes(fase.kode) && !faseDitemui.has(fase.kode), `${bf}.kode`, "kode fase tidak sah atau berulang");
    faseDitemui.add(fase.kode);
    wajib(daftar(fase.elemen), `${bf}.elemen`, "daftar elemen tidak sah");
    const elemenDitemui = new Set();
    for (const [j, elemen] of fase.elemen.entries()) {
      const be = `${bf}.elemen[${j}]`;
      lengkap(elemen, ["kode", "nama", "tp"], be);
      wajib(typeof elemen.kode === "string" && milik(ELEMEN, elemen.kode) && !elemenDitemui.has(elemen.kode), `${be}.kode`, "kode elemen tidak sah atau berulang");
      elemenDitemui.add(elemen.kode);
      wajib(elemen.nama === ELEMEN[elemen.kode], `${be}.nama`, "nama elemen tidak sesuai kode");
      wajib(daftar(elemen.tp), `${be}.tp`, "daftar TP tidak sah");
      for (const [k, tp] of elemen.tp.entries()) {
        const bt = `${be}.tp[${k}]`;
        lengkap(tp, ["id", "rumusan", "soal"], bt);
        wajib(cocok(POLA_TP, tp.id) && tp.id.startsWith(`TP-MTK-${fase.kode}-${elemen.kode}-`) && !tpDitemui.has(tp.id), `${bt}.id`, "ID TP tidak sesuai atau berulang");
        tpDitemui.add(tp.id);
        wajib(teks(tp.rumusan), `${bt}.rumusan`, "rumusan TP tidak sah");
        wajib(daftar(tp.soal), `${bt}.soal`, "daftar soal tidak sah");
        for (const [l, soal] of tp.soal.entries()) {
          const bs = `${bt}.soal[${l}]`;
          periksaRingkas(soal, tp.id, bs);
          wajib(!soalDitemui.has(soal.id), `${bs}.id`, "ID soal berulang");
          soalDitemui.add(soal.id);
        }
        const adaIndikator = milik(tp, "indikator");
        if (denganIndikator === null) denganIndikator = adaIndikator;
        wajib(denganIndikator === adaIndikator, `${bt}.indikator`, "keberadaan indikator antar-TP tidak konsisten");
        if (adaIndikator) periksaIndikator(tp, `${bt}.indikator`);
      }
    }
  }
  wajib(indeks.jumlah_soal === soalDitemui.size, "indeks.jumlah_soal", "jumlah tidak sama dengan isi indeks");
  return indeks;
}

function periksaMedia(media, soal, jenis, bagian) {
  lengkap(media, ["berkas", "keterangan"], bagian);
  wajib(teks(media.keterangan), `${bagian}.keterangan`, "keterangan tidak sah");
  const nama = typeof media.berkas === "string" ? POLA_ASET.exec(media.berkas) : null;
  wajib(nama !== null && nama[1] === soal.id && (nama[2] ?? nama[4]) === jenis && Number(nama[3] ?? nama[5]) === soal.versi,
    `${bagian}.berkas`, "nama atau versi aset tidak sesuai");
  if (jenis === "INTERAKTIF") {
    lengkap(media, ["mengirim_jawaban"], bagian);
    wajib(typeof media.mengirim_jawaban === "boolean", `${bagian}.mengirim_jawaban`, "harus berupa boolean");
  }
}

function periksaPilihan(soal, bagian) {
  const pilihan = soal.pilihan;
  wajib(Array.isArray(pilihan), bagian, "harus berupa daftar");
  const pilihanWajib = ["PG", "PGK"].includes(soal.bentuk);
  wajib(pilihanWajib ? pilihan.length >= 2 && pilihan.length <= 5 : pilihan.length === 0, bagian, "jumlah pilihan tidak sesuai bentuk");
  for (const [i, p] of pilihan.entries()) {
    const letak = `${bagian}[${i}]`;
    lengkap(p, ["kode", "teks", "gambar"], letak);
    wajib(p.kode === "ABCDE"[i] && (i < 4 || p.gambar === null), `${letak}.kode`, "kode tidak berurutan dari A atau gambar melebihi D");
    wajib((teks(p.teks) && p.gambar === null) || (p.teks === null && objek(p.gambar)), letak, "harus tepat teks atau gambar");
    if (p.gambar !== null) periksaMedia(p.gambar, soal, `PILIHAN-${p.kode}`, `${letak}.gambar`);
  }
  wajib(pilihan.length === 0 || pilihan.every(p => (p.gambar === null) === (pilihan[0].gambar === null)), bagian, "pilihan gambar dan teks tercampur");
}

function periksaDaftarKode(nilai, bagian, pola = POLA_KODE) {
  wajib(daftar(nilai) && nilai.every(k => cocok(pola, k)) && unik(nilai), bagian, "daftar kode tidak sah atau berulang");
}

function periksaPasangan(nilai, bagian, polaKunci, periksaNilai) {
  wajib(objek(nilai), bagian, "bukan objek pasangan");
  const pasangan = Object.entries(nilai);
  wajib(pasangan.length > 0, bagian, "pasangan kosong");
  for (const [kode, isi] of pasangan) {
    wajib(cocok(polaKunci, kode) && periksaNilai(isi), `${bagian}.${kode}`, "kode atau nilai tidak sah");
  }
}

function periksaJawaban(soal, bagian) {
  const j = soal.jawaban;
  lengkap(j, ["jenis"], bagian);
  wajib(j.jenis === "rubrik" ? ["SU","TD"].includes(soal.bentuk) : soal.bentuk === "IS" ? JENIS_IS.includes(j.jenis) : JENIS_BENTUK[soal.bentuk] === j.jenis, `${bagian}.jenis`, "jenis tidak sesuai bentuk soal");
  if (j.jenis === "rubrik") wajib(["SU", "TD"].includes(soal.bentuk) && soal.aturan === "Rubrik ceklis", bagian, "rubrik tidak sesuai bentuk");
  else wajib(soal.aturan !== "Rubrik ceklis", bagian, "aturan rubrik memerlukan jenis rubrik");
  if (j.jenis === "tandai") wajib(["N1", "N6"].includes(soal.aturan), bagian, "aturan tanda tidak sah");
  else if (j.jenis !== "operasi" && j.jenis !== "pecahan_campuran") wajib(soal.aturan === ATURAN_JENIS[j.jenis], `${bagian}.aturan`, "aturan tidak sesuai jenis jawaban");
  const bidang = {
    operasi: ["diterima"], rentang: ["dari", "sampai", "sebenarnya"],
    puluhan_satuan: ["puluhan", "satuan"], dua_susunan: ["diterima", "wajib_puluhan"], tandai: ["diterima"],
    isian_ganda: ["kotak"], susunan_nilai: ["nilai", "satuan", "wajib_dua_besar"], rubrik: ["butir"],
    pecahan: ["pembilang", "penyebut", "penyebut_tetap"], pecahan_campuran: ["bulat", "pembilang", "penyebut", "syarat"], durasi: ["jam", "menit"],
  };
  lengkap(j, bidang[j.jenis] ?? ["kunci"], bagian);
  const kodePilihan = soal.pilihan.map(p => p.kode);
  if (j.jenis === "pilih_satu") {
    wajib(kodePilihan.includes(j.kunci), `${bagian}.kunci`, "kode bukan pilihan");
  } else if (j.jenis === "pilih_banyak") {
    wajib(daftar(j.kunci) && j.kunci.every(k => kodePilihan.includes(k)) && unik(j.kunci) && j.kunci.every((k, i) => i === 0 || j.kunci[i - 1] < k), `${bagian}.kunci`, "kode PGK tidak sah atau tidak urut");
  } else if (j.jenis === "bilangan" || j.jenis === "lambang") {
    wajib(j.jenis === "bilangan" ? bilangan(j.kunci) : LAMBANG.includes(j.kunci), `${bagian}.kunci`, "bilangan atau lambang tidak sah");
    if (j.jenis === "lambang" && milik(j, "pilihan")) wajib(samaNilai(j.pilihan, ["<", ">", "="]) && j.pilihan.includes(j.kunci), bagian, "pilihan lambang tidak sah");
  } else if (j.jenis === "rupiah" || j.jenis === "petak" || j.jenis === "durasi") {
    wajib(soal.aturan === "N1", bagian, "aturan tidak sah");
    if (j.jenis === "rupiah") wajib(bilangan(j.kunci), bagian, "rupiah tidak sah");
    if (j.jenis === "petak") wajib(cocok(/^[A-Z][1-9][0-9]?(?![\s\S])/, j.kunci), bagian, "petak tidak sah");
    if (j.jenis === "durasi") wajib(bilangan(j.jam) && j.jam >= 1 && bilangan(j.menit) && j.menit >= 1 && j.menit <= 59, bagian, "durasi tidak sah");
  } else if (j.jenis === "pecahan_campuran") {
    wajib(bilangan(j.bulat) && bilangan(j.pembilang) && j.pembilang >= 1 && bilangan(j.penyebut) && j.pembilang < j.penyebut &&
      ["senilai","campuran","persis"].includes(j.syarat) && soal.aturan === (j.syarat === "persis" ? "N1" : "N5") &&
      (j.syarat !== "campuran" || j.bulat >= 1), bagian, "pecahan campuran tidak sah");
  } else if (j.jenis === "persen") {
    wajib(bilangan(j.kunci), bagian, "persen tidak sah");
  } else if (j.jenis === "desimal") {
    wajib(cocok(/^[0-9]+,[0-9]+(?![\s\S])/, j.kunci), bagian, "desimal tidak sah");
  } else if (j.jenis === "pecahan") {
    wajib(bilangan(j.pembilang) && bilangan(j.penyebut) && j.penyebut > 0 && typeof j.penyebut_tetap === "boolean", bagian, "pecahan tidak sah");
  } else if (j.jenis === "isian_ganda") {
    wajib(daftar(j.kotak) && j.kotak.length >= 1 && j.kotak.length <= 6 && j.kotak.every(k => punyaKotak(k)) && unik(j.kotak.map(k => k.label)), bagian, "kotak isian tidak sah");
  } else if (j.jenis === "susunan_nilai") {
    wajib(bilangan(j.nilai) && (samaNilai(j.satuan, ["ratusan","puluhan","satuan"]) || samaNilai(j.satuan, ["ribuan","ratusan","puluhan","satuan"]) || samaNilai(j.satuan, ["puluhan_ribu","ribuan","ratusan","puluhan","satuan"]) || samaNilai(j.satuan, ["ratusan_ribu","puluhan_ribu","ribuan","ratusan","puluhan","satuan"])) && typeof j.wajib_dua_besar === "boolean", bagian, "susunan nilai tidak sah");
  } else if (j.jenis === "rubrik") {
    wajib(Array.isArray(j.butir) && j.butir.length >= 2 && j.butir.every(teks) && unik(j.butir), bagian, "butir rubrik tidak sah");
  } else if (j.jenis === "operasi") {
    wajib(daftar(j.diterima) && j.diterima.every(o => Array.isArray(o) && o.length === 3 && bilangan(o[0]) && ["+", "−"].includes(o[1]) && bilangan(o[2])), `${bagian}.diterima`, "operasi tidak sah");
    wajib((soal.aturan === "N1" && j.diterima.length === 1) || (soal.aturan === "N6" && j.diterima.length >= 2), `${bagian}.aturan`, "aturan atau jumlah operasi tidak sesuai");
  } else if (j.jenis === "rentang") {
    wajib([j.dari, j.sampai, j.sebenarnya].every(bilangan) && j.dari <= j.sebenarnya && j.sebenarnya <= j.sampai, bagian, "rentang bilangan tidak sah");
  } else if (j.jenis === "puluhan_satuan") {
    wajib(bilangan(j.puluhan) && bilangan(j.satuan), bagian, "puluhan/satuan tidak sah");
  } else if (j.jenis === "dua_susunan") {
    wajib(daftar(j.diterima) && j.diterima.length >= 2 && j.diterima.every(o => Array.isArray(o) && o.length === 2 && o.every(bilangan)), `${bagian}.diterima`, "daftar susunan tidak sah");
    wajib(unik(j.diterima.map(o => o.join(","))) && j.diterima.every(o => o[0] * 10 + o[1] === j.diterima[0][0] * 10 + j.diterima[0][1]), `${bagian}.diterima`, "susunan berulang atau nilainya berbeda");
    wajib(j.wajib_puluhan === null || (bilangan(j.wajib_puluhan) && j.diterima.some(o => o[0] === j.wajib_puluhan)), `${bagian}.wajib_puluhan`, "syarat puluhan tidak terpenuhi");
  } else if (j.jenis === "urutan") {
    periksaDaftarKode(j.kunci, `${bagian}.kunci`);
  } else if (j.jenis === "tandai") {
    wajib(daftar(j.diterima), `${bagian}.diterima`, "daftar jawaban tidak sah");
    for (const [i, isi] of j.diterima.entries()) {
      periksaDaftarKode(isi, `${bagian}.diterima[${i}]`);
      wajib(isi.every((kode, k) => k === 0 || isi[k - 1] < kode), `${bagian}.diterima[${i}]`, "kode harus urut abjad");
    }
    wajib(unik(j.diterima.map(isi => isi.join(","))), `${bagian}.diterima`, "jawaban lengkap berulang");
    wajib(j.diterima.length === 1 || j.diterima.every(isi => isi.length === 1), `${bagian}.diterima`, "jawaban gabungan tidak boleh memiliki alternatif");
  } else if (j.jenis === "susun") {
    wajib(daftar(j.kunci), `${bagian}.kunci`, "daftar susunan tidak sah");
    for (const [i, isi] of j.kunci.entries()) {
      const letak = `${bagian}.kunci[${i}]`;
      lengkap(isi, ["benda", "tempat", "putaran"], letak);
      wajib(cocok(POLA_KODE, isi.benda) && isi.tempat === `T${i + 1}` && isi.putaran === 0, letak, "benda, urutan tempat, atau putaran tidak sah");
    }
  } else if (j.jenis === "kelompok") {
    periksaPasangan(j.kunci, `${bagian}.kunci`, POLA_GAMBAR, nilai => cocok(POLA_KELOMPOK, nilai));
  } else if (j.jenis === "banyak") {
    periksaPasangan(j.kunci, `${bagian}.kunci`, /^[KT][0-9]+(?![\s\S])/, bilangan);
  }
}

function periksaSoal(soal, idTp, bagian) {
  const kunciTeks = ["aturan", "pertanyaan", "petunjuk", "kunci_tampil", "pembahasan", "panduan_orang_tua", "refleksi", "tujuan", "pengalaman_belajar"];
  lengkap(soal, ["id", "versi", "kelas", "bentuk", "level", "kesulitan", "pendampingan", "konteks", "gambar", "alat", "pilihan", "jawaban", "gambar_pembahasan", "dimensi", "elemen_proses", ...kunciTeks], bagian);
  periksaRingkas(soal, idTp, bagian);
  wajib(bilangan(soal.versi) && soal.versi >= 1, `${bagian}.versi`, "versi soal tidak sah");
  wajib(LEVEL.includes(soal.level), `${bagian}.level`, "level tidak sah");
  wajib(daftar(soal.pendampingan) && soal.pendampingan.every(k => PENDAMPINGAN.includes(k)), `${bagian}.pendampingan`, "kode pendampingan tidak sah");
  wajib(soal.konteks === null || teks(soal.konteks), `${bagian}.konteks`, "harus berupa teks atau null");
  for (const kunci of kunciTeks) wajib(teks(soal[kunci]), `${bagian}.${kunci}`, "teks kosong atau tidak sah");
  wajib((soal.penjelasan_materi ?? null) === null || teks(soal.penjelasan_materi), `${bagian}.penjelasan_materi`, "harus berupa teks atau null");
  for (const kunci of ["dimensi", "elemen_proses"]) wajib(daftar(soal[kunci]) && soal[kunci].every(teks), `${bagian}.${kunci}`, "daftar teks tidak sah");
  if (soal.gambar !== null) periksaMedia(soal.gambar, soal, "STATIS", `${bagian}.gambar`);
  if (soal.alat !== null) periksaMedia(soal.alat, soal, "INTERAKTIF", `${bagian}.alat`);
  wajib(soal.alat === null || soal.gambar === null, bagian, "alat dan gambar utama tidak boleh bersamaan");
  const aktif = ["UR", "TD", "SU", "TM", "BU"].includes(soal.bentuk);
  wajib(aktif ? soal.alat !== null && soal.alat.mengirim_jawaban : soal.alat === null || !soal.alat.mengirim_jawaban, `${bagian}.alat`, "alat tidak sesuai bentuk soal");
  const perluGambar = ["TD", "SU", "TM", "BU"].includes(soal.bentuk);
  wajib(perluGambar === (soal.gambar_pembahasan !== null) || (soal.bentuk === "SU" && soal.aturan === "N3" && soal.gambar_pembahasan === null), `${bagian}.gambar_pembahasan`, "gambar pembahasan tidak sesuai bentuk soal");
  if (soal.gambar_pembahasan !== null) periksaMedia(soal.gambar_pembahasan, soal, "PEMBAHASAN", `${bagian}.gambar_pembahasan`);
  periksaPilihan(soal, `${bagian}.pilihan`);
  periksaJawaban(soal, `${bagian}.jawaban`);
}

function periksaTp(tp, ringkasan) {
  const bagian = ringkasan.id;
  lengkap(tp, ["skema", "id", "rumusan", "soal"], bagian);
  wajib(tp.skema === 1, `${bagian}.skema`, "skema harus 1");
  wajib(tp.id === ringkasan.id, `${bagian}.id`, "ID TP berbeda dari yang diminta");
  wajib(teks(tp.rumusan), `${bagian}.rumusan`, "rumusan tidak sah");
  wajib(Array.isArray(tp.soal), `${bagian}.soal`, "bukan daftar soal");
  const id = [];
  for (const [i, soal] of tp.soal.entries()) {
    lengkap(soal, ["id"], `${bagian}.soal[${i}]`);
    wajib(cocok(POLA_SOAL, soal.id), `${bagian}.soal[${i}].id`, "ID soal tidak sah");
    id.push(soal.id);
  }
  if (id.length !== ringkasan.soal.length || id.some((nilai, i) => nilai !== ringkasan.soal[i].id)) {
    rusak(`${bagian}.soal`, "daftar ID soal berbeda dari indeks", { segarkan: true });
  }
  if (tp.rumusan !== ringkasan.rumusan) rusak(`${bagian}.rumusan`, "rumusan TP berbeda dari indeks", { segarkan: true });
  if (milik(tp, "indikator") !== milik(ringkasan, "indikator") || !samaNilai(tp.indikator, ringkasan.indikator)) {
    rusak(`${bagian}.indikator`, "indikator TP berbeda dari indeks", { segarkan: true });
  }
  for (const [i, soal] of tp.soal.entries()) {
    periksaSoal(soal, tp.id, `${bagian}.soal[${i}]`);
    for (const kunci of ["kelas", "bentuk", "kesulitan"]) if (soal[kunci] !== ringkasan.soal[i][kunci]) rusak(`${bagian}.soal[${i}].${kunci}`, "nilai berbeda dari indeks", { segarkan: true });
  }
  return tp;
}

function buatPotret(indeks) {
  const tp = new Map(), soal = new Map();
  for (const fase of indeks.fase) {
    for (const elemen of fase.elemen) {
      const ringkasElemen = bekuDalam({ kode: elemen.kode, nama: elemen.nama });
      const urutan = elemen.tp.flatMap(t => t.soal.map(s => s.id));
      const urutanKelas = new Map();
      for (const s of elemen.tp.flatMap(t => t.soal)) {
        if (!urutanKelas.has(s.kelas)) urutanKelas.set(s.kelas, []);
        urutanKelas.get(s.kelas).push(s.id);
      }
      const posisiKelas = new Map();
      let posisi = 0;
      for (const t of elemen.tp) {
        tp.set(t.id, t);
        const ringkasTp = bekuDalam({ id: t.id, rumusan: t.rumusan });
        for (const [i, s] of t.soal.entries()) {
          const teman = urutanKelas.get(s.kelas), k = posisiKelas.get(s.kelas) ?? 0;
          posisiKelas.set(s.kelas, k + 1);
          soal.set(s.id, bekuDalam({ tp: ringkasTp, elemen: ringkasElemen, fase: fase.kode,
            nomor: i + 1, jumlah: t.soal.length, sebelumnya: urutan[posisi - 1] ?? null,
            berikutnya: urutan[posisi + 1] ?? null,
            sekelas: { sebelumnya: teman[k - 1] ?? null, berikutnya: teman[k + 1] ?? null } }));
          posisi += 1;
        }
      }
    }
  }
  return { indeks: bekuDalam(indeks), tp, soal, simpanTp: new Map(), janjiPaket: new Map(), penyegaran: null };
}

function keadaanBaru() { return { potret: null, janjiIndeks: null }; }

function galatId() { return galat("tidak-ada"); }

function jedaWaktu(ms) { return new Promise(selesai => setTimeout(selesai, ms)); }

function batasPeladen(respons) {
  if (![429, 503].includes(respons.status)) return null;
  const nilai = respons.headers?.get?.("Retry-After");
  return typeof nilai === "string" && /^[0-9]+(?:\.[0-9]+)?$/.test(nilai.trim()) ? Math.min(10000, Number(nilai.trim()) * 1000) : null;
}

function periksaStatus(respons) {
  if (respons.ok) return;
  const status = respons.status;
  const tidakAda = status === 404 || status === 410;
  throw galat(tidakAda ? "tidak-ada" : "peladen", new Error(`Status HTTP ${status}.`), {
    ulang: [408, 425, 429].includes(status) || status >= 500,
    segarkan: tidakAda, jedaPeladen: batasPeladen(respons),
  });
}

export function buatPemuat(opsi = {}) {
  const ambil = opsi.ambil ?? ((alamat, pilihan) => globalThis.fetch(alamat, pilihan));
  const bawaan = new URL("../", import.meta.url);
  const dasar = opsi.alamatDasar === undefined ? bawaan : new URL(opsi.alamatDasar, bawaan);
  if (!dasar.pathname.endsWith("/")) dasar.pathname += "/";
  const batasWaktu = opsi.batasWaktu ?? 15000;
  const jeda = [...(opsi.jeda ?? [600, 1800])];
  const acak = opsi.acak ?? Math.random;
  let keadaan = keadaanBaru();

  async function satuPercobaan(alamat, cache, periksa) {
    const pengendali = new AbortController();
    let pengatur;
    let habis = false;
    const waktu = new Promise((_, tolak) => {
      pengatur = setTimeout(() => {
        habis = true;
        tolak(galat("waktu", new Error(`Batas waktu ${batasWaktu} milidetik habis.`), { ulang: true }));
        pengendali.abort();
      }, batasWaktu);
    });
    async function proses() {
      const pilihan = { signal: pengendali.signal };
      if (cache !== undefined) pilihan.cache = cache;
      let respons;
      try {
        respons = await ambil(alamat, pilihan);
      } catch (sebab) {
        throw galat(habis ? "waktu" : "luring", sebab, { ulang: true });
      }
      periksaStatus(respons);
      let data;
      try {
        data = await respons.json();
      } catch (sebab) {
        throw galat(habis ? "waktu" : "rusak", new Error(`Isi JSON ${alamat} gagal dibaca.`, { cause: sebab }), { ulang: true });
      }
      return bekuDalam(periksa(data));
    }
    try {
      return await Promise.race([proses(), waktu]);
    } finally {
      clearTimeout(pengatur);
    }
  }

  async function minta(alamat, cacheAwal, periksa) {
    let cache = cacheAwal;
    for (let i = 0; ; i += 1) {
      try {
        return await satuPercobaan(alamat, cache, periksa);
      } catch (sebab) {
        if (!(sebab instanceof GalatData)) sebab = galat("rusak", sebab);
        const rincian = RINCIAN.get(sebab) ?? {};
        const bolehUlang = !rincian.segarkan && (rincian.ulang || sebab.kode === "rusak");
        if (!bolehUlang || i >= jeda.length) throw sebab;
        let tunggu = jeda[i] * (0.75 + 0.5 * acak());
        if (rincian.jedaPeladen !== undefined && rincian.jedaPeladen !== null) tunggu = Math.min(10000, Math.max(tunggu, rincian.jedaPeladen));
        cache = sebab.kode === "rusak" ? "reload" : cacheAwal;
        await jedaWaktu(tunggu);
      }
    }
  }

  function mintaIndeks() {
    return minta(new URL("data/indeks.json", dasar).href, "no-cache", periksaIndeks).then(buatPotret);
  }

  function dapatIndeks(kondisi) {
    if (kondisi.potret !== null) return Promise.resolve(kondisi.potret);
    if (kondisi.janjiIndeks !== null) return kondisi.janjiIndeks;
    kondisi.janjiIndeks = mintaIndeks().then(potret => {
      kondisi.potret = potret;
      return potret;
    }).finally(() => { kondisi.janjiIndeks = null; });
    return kondisi.janjiIndeks;
  }

  function segarkanIndeks(kondisi, potret, penyegaranAwal) {
    if (kondisi.potret !== potret) return Promise.resolve(kondisi.potret);
    const lama = potret.penyegaran;
    // Permintaan TP yang bertumpang tindih berbagi penyegaran.
    if (lama && (!lama.selesai || lama !== penyegaranAwal)) return lama.janji;
    const catatan = { selesai: false, janji: null };
    potret.penyegaran = catatan;
    catatan.janji = mintaIndeks().then(baru => {
      if (kondisi.potret !== potret) return kondisi.potret;
      if (baru.indeks.versi_data !== potret.indeks.versi_data) kondisi.potret = baru;
      return kondisi.potret;
    }).finally(() => { catatan.selesai = true; });
    return catatan.janji;
  }

  function alamatTpDalam(potret, id) {
    wajib(cocok(POLA_TP, id), "tp.id", "ID TP tidak sah");
    wajib(potret !== null, "tp.versi_data", "indeks belum termuat");
    const alamat = new URL(`data/tp/${encodeURIComponent(id)}.json`, dasar);
    alamat.searchParams.set("v", potret.indeks.versi_data);
    return alamat.href;
  }

  function alamatTp(idTp) {
    return alamatTpDalam(keadaan.potret, idTp);
  }

  function dapatTp(potret, id) {
    if (!potret.tp.has(id)) return Promise.reject(galatId());
    const simpanan = potret.simpanTp;
    if (simpanan.has(id)) return simpanan.get(id);
    const janji = minta(alamatTpDalam(potret, id), undefined, data => periksaTp(data, potret.tp.get(id))).catch(sebab => {
      if (simpanan.get(id) === janji) simpanan.delete(id);
      throw sebab;
    });
    simpanan.set(id, janji);
    return janji;
  }

  async function muatPaket(kondisi, potret, id) {
    const penyegaranAwal = potret.penyegaran?.selesai ? potret.penyegaran : null;
    let tp;
    try {
      tp = await dapatTp(potret, id);
    } catch (sebab) {
      if (!RINCIAN.get(sebab)?.segarkan) throw sebab;
      const baru = await segarkanIndeks(kondisi, potret, penyegaranAwal);
      if (baru.indeks.versi_data === potret.indeks.versi_data) throw sebab;
      return { potret: baru, tp: await dapatTp(baru, id) };
    }
    if (kondisi.potret !== potret) {
      const baru = kondisi.potret;
      return { potret: baru, tp: await dapatTp(baru, id) };
    }
    return { potret, tp };
  }

  function dapatPaket(kondisi, potret, id) {
    const janji = potret.janjiPaket;
    if (!janji.has(id)) janji.set(id, muatPaket(kondisi, potret, id).finally(() => janji.delete(id)));
    return janji.get(id);
  }

  async function ambilIndeks() {
    return (await dapatIndeks(keadaan)).indeks;
  }

  async function ambilTp(idTp) {
    if (!cocok(POLA_TP, idTp)) throw galatId();
    const kondisi = keadaan;
    const potret = await dapatIndeks(kondisi);
    return (await dapatPaket(kondisi, potret, idTp)).tp;
  }

  async function ambilSoal(idSoal) {
    if (!cocok(POLA_SOAL, idSoal)) throw galatId();
    const kondisi = keadaan;
    const potret = await dapatIndeks(kondisi);
    const awal = potret.soal.get(idSoal);
    if (!awal) throw galatId();
    const paket = await dapatPaket(kondisi, potret, awal.tp.id);
    const data = paket.potret.soal.get(idSoal);
    if (!data) throw galatId();
    const soal = paket.tp.soal[data.nomor - 1];
    wajib(soal?.id === idSoal, `${idSoal}.id`, "soal dan indeks tidak sesuai");
    return bekuDalam({ soal, ...data });
  }

  function alamatAset(berkas) {
    wajib(cocok(POLA_ASET, berkas), "aset.berkas", "nama berkas aset tidak sah");
    wajib(keadaan.potret !== null, "aset.versi_data", "indeks belum termuat");
    const alamat = new URL(`aset/${encodeURIComponent(berkas)}`, dasar);
    alamat.searchParams.set("v", keadaan.potret.indeks.versi_data);
    return alamat.href;
  }

  function muatUlang() {
    // Permintaan lama tidak dapat mengisi simpanan baru.
    keadaan = keadaanBaru();
  }

  return { ambilIndeks, ambilTp, ambilSoal, alamatAset, alamatTp, muatUlang };
}

export const pemuat = buatPemuat();
