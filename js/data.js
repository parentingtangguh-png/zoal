const FASE = ["A", "B", "C"];
const ELEMEN = {
  BIL: "Bilangan", ALJ: "Aljabar", PGK: "Pengukuran", GEO: "Geometri",
  ADP: "Analisis Data dan Peluang",
};
const ELEMEN_BIN = {
  SIM: "Menyimak", BAC: "Membaca dan Memirsa", BIC: "Berbicara dan Mempresentasikan",
  TUL: "Menulis",
};
const KELAS = ["I", "II", "III", "IV", "V", "VI"];
const KELAS_FASE = { A: ["I", "II"], B: ["III", "IV"], C: ["V", "VI"] };
const BENTUK = ["PG", "PGK", "IS", "UR", "TD", "SU", "TM", "BU"];
const BENTUK_BIN = ["PG", "IS", "UR", "TD", "TM", "PS", "PB", "LI", "TL", "BN", "TT"];
const KESULITAN = ["Mudah", "Sedang", "Sulit"];
const LEVEL = ["L1", "L2", "L3"];
const PENDAMPINGAN = ["P0", "P1", "P2", "P3", "P4"];
const PENDAMPINGAN_BIN = ["P0", "P5", "P6", "P7", "P8", "P9"];
const AKHIR = "(?![\\s\\S])";

// Semua yang berbeda antar-mata pelajaran ada di sini; mekanisme pemuatannya satu.
function buatMapel(kode, elemen, bentuk, folder, gambar, versi, periksa) {
  const bagianTp = `${kode}-[ABC]-(?:${Object.keys(elemen).join("|")})-[0-9]{2}`;
  const bagianSoal = `SOAL-${bagianTp}(?:-[0-9]{2}){3}`;
  return {
    kode, elemen, bentuk, periksa,
    alamatIndeks: `data/${folder}indeks.json`, folderTp: `data/${folder}tp/`, folderAset: `aset/${folder}`,
    polaTp: new RegExp(`^TP-${bagianTp}${AKHIR}`),
    polaIndikator: new RegExp(`^IND-${bagianTp}(?:-[0-9]{2}){2}${AKHIR}`),
    polaSoal: new RegExp(`^${bagianSoal}${AKHIR}`),
    polaAset: new RegExp(`^(${bagianSoal})-(?:(${gambar[0]})-v(${versi})\\.${gambar[1]}|(INTERAKTIF)-v(${versi})\\.html)${AKHIR}`),
  };
}
const MTK = buatMapel("MTK", ELEMEN, BENTUK, "", ["STATIS|PILIHAN-[A-D]|PEMBAHASAN", "svg"], "[0-9]+", periksaSoal);
const BIN = buatMapel("BIN", ELEMEN_BIN, BENTUK_BIN, "BIN/", ["STATIS(?:-G[1-9])?|PILIHAN-[A-D]", "(?:jpg|svg)"], "[1-9][0-9]*", periksaSoalBin);
const SEMUA_MAPEL = [MTK, BIN];
const POLA_VERSI = /^[0-9a-f]{12}(?![\s\S])/;
const POLA_KODE = /^[A-Z]+[0-9]+(?![\s\S])/;
const POLA_KELOMPOK = /^K[0-9]+(?![\s\S])/;
const POLA_GAMBAR = /^D[0-9]+(?![\s\S])/;
const POLA_KIRI = /^L[0-9]+(?![\s\S])/;
const POLA_KANAN = /^P[0-9]+(?![\s\S])/;
const POLA_BAGIAN = /^B[0-9]+(?![\s\S])/;
const LAMBANG = ["=", "<", ">", "+", "−"];
const JENIS_IS = ["bilangan", "lambang", "operasi", "rentang", "puluhan_satuan", "dua_susunan", "persen", "desimal", "pecahan", "isian_ganda", "susunan_nilai", "rupiah", "petak", "durasi", "pecahan_campuran"];
const JENIS_BENTUK = { PG: "pilih_satu", PGK: "pilih_banyak", UR: "urutan", TD: "tandai", SU: "susun", TM: "kelompok", BU: "banyak" };
const ATURAN_JENIS = { pilih_satu: "N1", pilih_banyak: "N2", bilangan: "N1", lambang: "N1", rentang: "N4", puluhan_satuan: "N3", dua_susunan: "N6", urutan: "N3", tandai: "N6", susun: "N3", kelompok: "N3", banyak: "N3", persen: "N1", desimal: "N5", pecahan: "N5", rupiah: "N1", petak: "N1", durasi: "N1", isian_ganda: "N3", susunan_nilai: "N6", rubrik: "Rubrik ceklis" };
// Jenis dan aturan yang sah untuk setiap bentuk soal BIN.
const RUBRIK_BIN = ["rubrik", "Rubrik ceklis"];
const JAWABAN_BIN = {
  PG: [["pilih_satu", "N1"]], IS: [["kata", "N7"]], UR: [["urutan", "N3"]], TD: [["tandai", "N3"]],
  TM: [["kelompok", "N3"]], PS: [["pasangan", "N3"]], PB: [["perbaikan", "N3"], RUBRIK_BIN],
  LI: [RUBRIK_BIN], TL: [RUBRIK_BIN], BN: [RUBRIK_BIN], TT: [RUBRIK_BIN],
};
const NILAI_PERBAIKAN = {
  kapital: nilai => nilai === true,
  spasi: nilai => Number.isSafeInteger(nilai) && nilai >= 1,
  tanda: nilai => nilai === null || cocok(POLA_KODE, nilai),
  kata: nilai => cocok(POLA_KODE, nilai),
};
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
function mapelDari(pola, nilai) { return SEMUA_MAPEL.find(mapel => cocok(mapel[pola], nilai)) ?? null; }
// Harus sama dengan rapikanKata di nilai.js.
function rapikanKata(nilai) {
  return nilai.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").replace(/^ | $/g, "");
}
function idTpSoal(id) { return `TP-${id.split("-").slice(1, 5).join("-")}`; }

function bekuDalam(nilai, terlihat = new WeakSet()) {
  if (nilai !== null && typeof nilai === "object" && !terlihat.has(nilai)) {
    terlihat.add(nilai);
    for (const isi of Object.values(nilai)) bekuDalam(isi, terlihat);
    Object.freeze(nilai);
  }
  return nilai;
}

function periksaRingkas(mapel, soal, idTp, bagian) {
  lengkap(soal, ["id", "kelas", "bentuk", "kesulitan"], bagian);
  wajib(cocok(mapel.polaSoal, soal.id) && idTpSoal(soal.id) === idTp, `${bagian}.id`, "ID soal tidak sesuai TP");
  for (const [k, nilai] of Object.entries({ kelas: mapel === BIN ? KELAS_FASE[soal.id.split("-")[2]] : KELAS, bentuk: mapel.bentuk, kesulitan: KESULITAN })) {
    wajib(nilai.includes(soal[k]), `${bagian}.${k}`, "nilai tidak sah");
  }
}

function idIndikatorSoal(id) { return `IND-${id.split("-").slice(1, -1).join("-")}`; }

function periksaIndikator(mapel, tp, bagian) {
  wajib(daftar(tp.indikator), bagian, "daftar indikator tidak sah atau kosong");
  const id = [];
  for (const [i, indikator] of tp.indikator.entries()) {
    const letak = `${bagian}[${i}]`;
    lengkap(indikator, ["id", "rumusan"], letak);
    wajib(cocok(mapel.polaIndikator, indikator.id) && idTpSoal(indikator.id) === tp.id, `${letak}.id`, "ID indikator tidak sesuai TP");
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

function periksaIndeks(mapel, indeks) {
  lengkap(indeks, ["skema", "versi_data", "jumlah_soal", "fase"], "indeks");
  wajib(indeks.skema === 1, "indeks.skema", "skema harus 1");
  if (mapel === BIN) {
    lengkap(indeks, ["mapel", "nama"], "indeks");
    wajib(indeks.mapel === "BIN", "indeks.mapel", "mata pelajaran harus BIN");
    wajib(indeks.nama === "Bahasa Indonesia", "indeks.nama", "nama mata pelajaran tidak sesuai");
  }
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
      wajib(typeof elemen.kode === "string" && milik(mapel.elemen, elemen.kode) && !elemenDitemui.has(elemen.kode), `${be}.kode`, "kode elemen tidak sah atau berulang");
      elemenDitemui.add(elemen.kode);
      wajib(elemen.nama === mapel.elemen[elemen.kode], `${be}.nama`, "nama elemen tidak sesuai kode");
      wajib(daftar(elemen.tp), `${be}.tp`, "daftar TP tidak sah");
      for (const [k, tp] of elemen.tp.entries()) {
        const bt = `${be}.tp[${k}]`;
        lengkap(tp, ["id", "rumusan", "soal"], bt);
        wajib(cocok(mapel.polaTp, tp.id) && tp.id.startsWith(`TP-${mapel.kode}-${fase.kode}-${elemen.kode}-`) && !tpDitemui.has(tp.id), `${bt}.id`, "ID TP tidak sesuai atau berulang");
        tpDitemui.add(tp.id);
        wajib(teks(tp.rumusan), `${bt}.rumusan`, "rumusan TP tidak sah");
        wajib(daftar(tp.soal), `${bt}.soal`, "daftar soal tidak sah");
        for (const [l, soal] of tp.soal.entries()) {
          const bs = `${bt}.soal[${l}]`;
          periksaRingkas(mapel, soal, tp.id, bs);
          wajib(!soalDitemui.has(soal.id), `${bs}.id`, "ID soal berulang");
          soalDitemui.add(soal.id);
        }
        const adaIndikator = milik(tp, "indikator");
        wajib(mapel !== BIN || adaIndikator, `${bt}.indikator`, "kunci tidak ada");
        if (denganIndikator === null) denganIndikator = adaIndikator;
        wajib(denganIndikator === adaIndikator, `${bt}.indikator`, "keberadaan indikator antar-TP tidak konsisten");
        if (adaIndikator) periksaIndikator(mapel, tp, `${bt}.indikator`);
      }
    }
  }
  wajib(indeks.jumlah_soal === soalDitemui.size, "indeks.jumlah_soal", "jumlah tidak sama dengan isi indeks");
  return indeks;
}

function periksaMedia(mapel, media, soal, jenis, bagian) {
  lengkap(media, ["berkas", "keterangan"], bagian);
  wajib(teks(media.keterangan), `${bagian}.keterangan`, "keterangan tidak sah");
  const nama = typeof media.berkas === "string" ? mapel.polaAset.exec(media.berkas) : null;
  wajib(nama !== null && nama[1] === soal.id && (nama[2] ?? nama[4]) === jenis && Number(nama[3] ?? nama[5]) === soal.versi,
    `${bagian}.berkas`, "nama atau versi aset tidak sesuai");
  if (jenis === "INTERAKTIF") {
    lengkap(media, ["mengirim_jawaban"], bagian);
    wajib(typeof media.mengirim_jawaban === "boolean", `${bagian}.mengirim_jawaban`, "harus berupa boolean");
  } else if (mapel === BIN) {
    lengkap(media, ["lebar", "tinggi"], bagian);
    for (const sisi of ["lebar", "tinggi"]) wajib(bilangan(media[sisi]) && media[sisi] >= 1, `${bagian}.${sisi}`, "harus bilangan bulat positif");
  }
}

function periksaPilihan(mapel, soal, bagian) {
  const pilihan = soal.pilihan;
  wajib(Array.isArray(pilihan), bagian, "harus berupa daftar");
  const pilihanWajib = ["PG", "PGK"].includes(soal.bentuk);
  const [sedikit, banyak] = mapel === BIN ? [3, 4] : [2, 5];
  wajib(pilihanWajib ? pilihan.length >= sedikit && pilihan.length <= banyak : pilihan.length === 0, bagian, "jumlah pilihan tidak sesuai bentuk");
  for (const [i, p] of pilihan.entries()) {
    const letak = `${bagian}[${i}]`;
    lengkap(p, ["kode", "teks", "gambar"], letak);
    wajib(p.kode === "ABCDE"[i] && (i < 4 || p.gambar === null), `${letak}.kode`, "kode tidak berurutan dari A atau gambar melebihi D");
    wajib((teks(p.teks) && p.gambar === null) || (p.teks === null && objek(p.gambar)), letak, "harus tepat teks atau gambar");
    if (p.gambar !== null) periksaMedia(mapel, p.gambar, soal, `PILIHAN-${p.kode}`, `${letak}.gambar`);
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
  periksaIsiJawaban(soal, bagian);
}

function periksaJawabanBin(soal, bagian) {
  const j = soal.jawaban;
  lengkap(j, ["jenis"], bagian);
  wajib(JAWABAN_BIN[soal.bentuk].some(([jenis, aturan]) => j.jenis === jenis && soal.aturan === aturan), bagian, "jenis atau aturan tidak sesuai bentuk soal");
  periksaIsiJawaban(soal, bagian);
  if (j.jenis === "tandai") wajib(j.diterima.length === 1, `${bagian}.diterima`, "harus tepat satu daftar");
}

// Hanya memeriksa isi; kecocokan jenis dengan bentuk soal sudah diperiksa pemanggilnya.
function periksaIsiJawaban(soal, bagian) {
  const j = soal.jawaban;
  const bidang = {
    operasi: ["diterima"], rentang: ["dari", "sampai", "sebenarnya"],
    puluhan_satuan: ["puluhan", "satuan"], dua_susunan: ["diterima", "wajib_puluhan"], tandai: ["diterima"],
    isian_ganda: ["kotak"], susunan_nilai: ["nilai", "satuan", "wajib_dua_besar"], rubrik: ["butir"],
    pecahan: ["pembilang", "penyebut", "penyebut_tetap"], pecahan_campuran: ["bulat", "pembilang", "penyebut", "syarat"], durasi: ["jam", "menit"],
    kata: ["diterima"], perbaikan: ["cara", "kunci"],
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
  } else if (j.jenis === "kata") {
    wajib(daftar(j.diterima) && j.diterima.every(teks), `${bagian}.diterima`, "daftar kata tidak sah");
    const rapi = j.diterima.map(rapikanKata);
    wajib(rapi.every(isi => isi !== "") && unik(rapi), `${bagian}.diterima`, "kata kosong atau berulang");
  } else if (j.jenis === "pasangan") {
    periksaPasangan(j.kunci, `${bagian}.kunci`, POLA_KIRI, nilai => cocok(POLA_KANAN, nilai));
    wajib(unik(Object.values(j.kunci)), `${bagian}.kunci`, "pilihan dipakai berulang");
  } else if (j.jenis === "perbaikan") {
    wajib(typeof j.cara === "string" && milik(NILAI_PERBAIKAN, j.cara), `${bagian}.cara`, "cara tidak dikenal");
    periksaPasangan(j.kunci, `${bagian}.kunci`, POLA_BAGIAN, NILAI_PERBAIKAN[j.cara]);
  }
}

function periksaSoal(soal, idTp, bagian) {
  const kunciTeks = ["aturan", "pertanyaan", "petunjuk", "kunci_tampil", "pembahasan", "panduan_orang_tua", "refleksi", "tujuan", "pengalaman_belajar"];
  lengkap(soal, ["id", "versi", "kelas", "bentuk", "level", "kesulitan", "pendampingan", "konteks", "gambar", "alat", "pilihan", "jawaban", "gambar_pembahasan", "dimensi", "elemen_proses", ...kunciTeks], bagian);
  periksaRingkas(MTK, soal, idTp, bagian);
  wajib(bilangan(soal.versi) && soal.versi >= 1, `${bagian}.versi`, "versi soal tidak sah");
  wajib(LEVEL.includes(soal.level), `${bagian}.level`, "level tidak sah");
  wajib(daftar(soal.pendampingan) && soal.pendampingan.every(k => PENDAMPINGAN.includes(k)), `${bagian}.pendampingan`, "kode pendampingan tidak sah");
  wajib(soal.konteks === null || teks(soal.konteks), `${bagian}.konteks`, "harus berupa teks atau null");
  for (const kunci of kunciTeks) wajib(teks(soal[kunci]), `${bagian}.${kunci}`, "teks kosong atau tidak sah");
  wajib((soal.penjelasan_materi ?? null) === null || teks(soal.penjelasan_materi), `${bagian}.penjelasan_materi`, "harus berupa teks atau null");
  for (const kunci of ["dimensi", "elemen_proses"]) wajib(daftar(soal[kunci]) && soal[kunci].every(teks), `${bagian}.${kunci}`, "daftar teks tidak sah");
  if (soal.gambar !== null) periksaMedia(MTK, soal.gambar, soal, "STATIS", `${bagian}.gambar`);
  if (soal.alat !== null) periksaMedia(MTK, soal.alat, soal, "INTERAKTIF", `${bagian}.alat`);
  wajib(soal.alat === null || soal.gambar === null, bagian, "alat dan gambar utama tidak boleh bersamaan");
  const aktif = ["UR", "TD", "SU", "TM", "BU"].includes(soal.bentuk);
  wajib(aktif ? soal.alat !== null && soal.alat.mengirim_jawaban : soal.alat === null || !soal.alat.mengirim_jawaban, `${bagian}.alat`, "alat tidak sesuai bentuk soal");
  const perluGambar = ["TD", "SU", "TM", "BU"].includes(soal.bentuk);
  wajib(perluGambar === (soal.gambar_pembahasan !== null) || (soal.bentuk === "SU" && soal.aturan === "N3" && soal.gambar_pembahasan === null), `${bagian}.gambar_pembahasan`, "gambar pembahasan tidak sesuai bentuk soal");
  if (soal.gambar_pembahasan !== null) periksaMedia(MTK, soal.gambar_pembahasan, soal, "PEMBAHASAN", `${bagian}.gambar_pembahasan`);
  periksaPilihan(MTK, soal, `${bagian}.pilihan`);
  periksaJawaban(soal, `${bagian}.jawaban`);
}

function periksaTeksSoal(nilai, bagian) {
  if (nilai === null) return;
  lengkap(nilai, ["jenis", "teks"], bagian);
  wajib(nilai.jenis === null || teks(nilai.jenis), `${bagian}.jenis`, "harus berupa teks atau null");
  wajib(teks(nilai.teks), `${bagian}.teks`, "teks kosong atau tidak sah");
}

function periksaSoalBin(soal, idTp, bagian) {
  const kunciTeks = ["aturan", "konteks", "pertanyaan", "petunjuk", "kunci_tampil", "pembahasan", "panduan_orang_tua", "refleksi", "tujuan", "penjelasan_materi", "pengalaman_belajar"];
  lengkap(soal, ["id", "versi", "kelas", "bentuk", "level", "kesulitan", "pendampingan", "bacaan", "naskah", "gambar", "alat", "pilihan", "jawaban", "dimensi", "komponen_bahasa", ...kunciTeks], bagian);
  periksaRingkas(BIN, soal, idTp, bagian);
  wajib(bilangan(soal.versi) && soal.versi >= 1, `${bagian}.versi`, "versi soal tidak sah");
  wajib(LEVEL.includes(soal.level), `${bagian}.level`, "level tidak sah");
  const damping = soal.pendampingan;
  wajib(daftar(damping) && damping[0] === "P0" && damping.every(k => PENDAMPINGAN_BIN.includes(k)) && unik(damping), `${bagian}.pendampingan`, "kode pendampingan tidak sah");
  for (const kunci of kunciTeks) wajib(teks(soal[kunci]), `${bagian}.${kunci}`, "teks kosong atau tidak sah");
  for (const kunci of ["dimensi", "komponen_bahasa"]) wajib(daftar(soal[kunci]) && soal[kunci].every(teks), `${bagian}.${kunci}`, "daftar teks tidak sah");
  for (const kunci of ["bacaan", "naskah"]) periksaTeksSoal(soal[kunci], `${bagian}.${kunci}`);
  wajib(soal.bacaan === null || soal.naskah === null, bagian, "bacaan dan naskah tidak boleh bersamaan");
  wajib((soal.naskah !== null) === damping.includes("P5"), `${bagian}.naskah`, "naskah tidak sesuai kode pendampingan");
  wajib(Array.isArray(soal.gambar) && soal.gambar.length <= 9, `${bagian}.gambar`, "daftar gambar tidak sah");
  for (const [i, gambar] of soal.gambar.entries()) {
    periksaMedia(BIN, gambar, soal, soal.gambar.length === 1 ? "STATIS" : `STATIS-G${i + 1}`, `${bagian}.gambar[${i}]`);
  }
  wajib((soal.alat !== null) === (soal.aturan === "N3"), `${bagian}.alat`, "alat tidak sesuai aturan soal");
  if (soal.alat !== null) {
    periksaMedia(BIN, soal.alat, soal, "INTERAKTIF", `${bagian}.alat`);
    wajib(soal.alat.mengirim_jawaban === true, `${bagian}.alat.mengirim_jawaban`, "alat harus mengirim jawaban");
    wajib(soal.gambar.length === 0, bagian, "alat dan gambar utama tidak boleh bersamaan");
  }
  periksaPilihan(BIN, soal, `${bagian}.pilihan`);
  wajib(soal.bacaan !== null || soal.naskah !== null || soal.gambar.length > 0 || soal.alat !== null ||
    soal.pilihan.some(p => p.gambar !== null), bagian, "soal tidak mempunyai bacaan, naskah, gambar, atau alat");
  periksaJawabanBin(soal, `${bagian}.jawaban`);
}

function periksaTp(mapel, tp, ringkasan) {
  const bagian = ringkasan.id;
  lengkap(tp, ["skema", "id", "rumusan", "soal"], bagian);
  wajib(tp.skema === 1, `${bagian}.skema`, "skema harus 1");
  wajib(tp.id === ringkasan.id, `${bagian}.id`, "ID TP berbeda dari yang diminta");
  wajib(teks(tp.rumusan), `${bagian}.rumusan`, "rumusan tidak sah");
  wajib(Array.isArray(tp.soal), `${bagian}.soal`, "bukan daftar soal");
  const id = [];
  for (const [i, soal] of tp.soal.entries()) {
    lengkap(soal, ["id"], `${bagian}.soal[${i}]`);
    wajib(cocok(mapel.polaSoal, soal.id), `${bagian}.soal[${i}].id`, "ID soal tidak sah");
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
    mapel.periksa(soal, tp.id, `${bagian}.soal[${i}]`);
    for (const kunci of ["kelas", "bentuk", "kesulitan"]) if (soal[kunci] !== ringkasan.soal[i][kunci]) rusak(`${bagian}.soal[${i}].${kunci}`, "nilai berbeda dari indeks", { segarkan: true });
  }
  return tp;
}

// Satu TP dapat memuat dua kelas. Soal diurutkan dan dinomori per kelas, supaya nomor yang dilihat anak selalu 1, 2, 3, dan seterusnya.
// letak adalah tempat soal di dalam berkas TP. Dipakai juga oleh daftar soal dan laporan orang tua.
export function urutkanSoal(daftar) {
  return KELAS.flatMap(kelas => {
    const sekelas = daftar.map((soal, letak) => ({ soal, letak })).filter(({ soal }) => soal.kelas === kelas);
    return sekelas.map((data, i) => ({ ...data, nomor: i + 1, jumlah: sekelas.length }));
  });
}

function buatPotret(mapel, indeks) {
  const tp = new Map(), soal = new Map();
  for (const fase of indeks.fase) {
    for (const elemen of fase.elemen) {
      const ringkasElemen = bekuDalam({ kode: elemen.kode, nama: elemen.nama });
      const urutan = elemen.tp.flatMap(t => urutkanSoal(t.soal).map(({ soal: s }) => s.id));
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
        for (const { soal: s, letak, nomor, jumlah } of urutkanSoal(t.soal)) {
          const teman = urutanKelas.get(s.kelas), k = posisiKelas.get(s.kelas) ?? 0;
          posisiKelas.set(s.kelas, k + 1);
          soal.set(s.id, bekuDalam({ tp: ringkasTp, elemen: ringkasElemen, fase: fase.kode,
            letak, nomor, jumlah, sebelumnya: urutan[posisi - 1] ?? null,
            berikutnya: urutan[posisi + 1] ?? null,
            sekelas: { sebelumnya: teman[k - 1] ?? null, berikutnya: teman[k + 1] ?? null } }));
          posisi += 1;
        }
      }
    }
  }
  return { mapel, indeks: bekuDalam(indeks), tp, soal, simpanTp: new Map(), janjiPaket: new Map(), penyegaran: null };
}

function keadaanBaru() {
  const satu = mapel => ({ mapel, potret: null, janjiIndeks: null });
  return { MTK: satu(MTK), BIN: satu(BIN) };
}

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

  function mintaIndeks(mapel) {
    return minta(new URL(mapel.alamatIndeks, dasar).href, "no-cache", data => periksaIndeks(mapel, data))
      .then(indeks => buatPotret(mapel, indeks));
  }

  function dapatIndeks(kondisi) {
    if (kondisi.potret !== null) return Promise.resolve(kondisi.potret);
    if (kondisi.janjiIndeks !== null) return kondisi.janjiIndeks;
    kondisi.janjiIndeks = mintaIndeks(kondisi.mapel).then(potret => {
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
    catatan.janji = mintaIndeks(kondisi.mapel).then(baru => {
      if (kondisi.potret !== potret) return kondisi.potret;
      if (baru.indeks.versi_data !== potret.indeks.versi_data) kondisi.potret = baru;
      return kondisi.potret;
    }).finally(() => { catatan.selesai = true; });
    return catatan.janji;
  }

  function alamatTpDalam(potret, id) {
    const alamat = new URL(`${potret.mapel.folderTp}${encodeURIComponent(id)}.json`, dasar);
    alamat.searchParams.set("v", potret.indeks.versi_data);
    return alamat.href;
  }

  function alamatTp(idTp) {
    const mapel = mapelDari("polaTp", idTp);
    wajib(mapel !== null, "tp.id", "ID TP tidak sah");
    const { potret } = keadaan[mapel.kode];
    wajib(potret !== null, "tp.versi_data", "indeks belum termuat");
    return alamatTpDalam(potret, idTp);
  }

  function dapatTp(potret, id) {
    if (!potret.tp.has(id)) return Promise.reject(galatId());
    const simpanan = potret.simpanTp;
    if (simpanan.has(id)) return simpanan.get(id);
    const janji = minta(alamatTpDalam(potret, id), undefined, data => periksaTp(potret.mapel, data, potret.tp.get(id))).catch(sebab => {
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

  async function ambilIndeks(mapel = "MTK") {
    if (!SEMUA_MAPEL.some(({ kode }) => kode === mapel)) throw galatId();
    return (await dapatIndeks(keadaan[mapel])).indeks;
  }

  async function ambilTp(idTp) {
    const mapel = mapelDari("polaTp", idTp);
    if (mapel === null) throw galatId();
    const kondisi = keadaan[mapel.kode];
    const potret = await dapatIndeks(kondisi);
    return (await dapatPaket(kondisi, potret, idTp)).tp;
  }

  async function ambilSoal(idSoal) {
    const mapel = mapelDari("polaSoal", idSoal);
    if (mapel === null) throw galatId();
    const kondisi = keadaan[mapel.kode];
    const potret = await dapatIndeks(kondisi);
    const awal = potret.soal.get(idSoal);
    if (!awal) throw galatId();
    const paket = await dapatPaket(kondisi, potret, awal.tp.id);
    const data = paket.potret.soal.get(idSoal);
    if (!data) throw galatId();
    const soal = paket.tp.soal[data.letak];
    wajib(soal?.id === idSoal, `${idSoal}.id`, "soal dan indeks tidak sesuai");
    return bekuDalam({ soal, mapel: mapel.kode, ...data });
  }

  function alamatAset(berkas) {
    const mapel = mapelDari("polaAset", berkas);
    wajib(mapel !== null, "aset.berkas", "nama berkas aset tidak sah");
    const { potret } = keadaan[mapel.kode];
    wajib(potret !== null, "aset.versi_data", "indeks belum termuat");
    const alamat = new URL(`${mapel.folderAset}${encodeURIComponent(berkas)}`, dasar);
    alamat.searchParams.set("v", potret.indeks.versi_data);
    return alamat.href;
  }

  function muatUlang() {
    // Permintaan lama tidak dapat mengisi simpanan baru.
    keadaan = keadaanBaru();
  }

  return { ambilIndeks, ambilTp, ambilSoal, alamatAset, alamatTp, muatUlang };
}

export const pemuat = buatPemuat();
