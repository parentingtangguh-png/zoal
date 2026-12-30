const BENAR = Object.freeze({ hasil: "benar" });
const SALAH = Object.freeze({ hasil: "salah" });
const TIDAK_SAH = Object.freeze({ hasil: "tidak-sah" });
const LAMBANG = ["=", "<", ">", "+", "−"];
const POLA_ANGKA = /^[0-9]{1,4}(?![\s\S])/;
const POLA_OPERASI = /^([0-9]{1,4})([+−])([0-9]{1,4})(?![\s\S])/;
const POLA_KODE = /^[A-Z]+[0-9]+(?![\s\S])/;
const POLA_PILIHAN = /^[A-E](?![\s\S])/;
const POLA_KELOMPOK = /^K[0-9]+(?![\s\S])/;
const POLA_GAMBAR = /^D[0-9]+(?![\s\S])/;
const POLA_KIRI = /^L[0-9]+(?![\s\S])/;
const POLA_KANAN = /^P[0-9]+(?![\s\S])/;
const POLA_BAGIAN = /^B[0-9]+(?![\s\S])/;
const POLA_BUKAN_KATA = /[^\p{L}\p{M}\p{N}]+/gu;
const PANJANG_KATA = 200;
const POLA_TEMPAT = /^T[1-9][0-9]*(?![\s\S])/;
const POLA_TEPI = /^[\s\u200B-\u200F\u2060\uFEFF]+|[\s\u200B-\u200F\u2060\uFEFF]+$/g;
const POLA_RUANG = /[\s\u200B-\u200F\u2060\uFEFF]/g;
const POLA_MINUS = /[-\u2010-\u2015]/g;

function hasil(sesuai) { return sesuai ? BENAR : SALAH; }

function belum(pesan, bagian = []) {
  return Object.freeze({ hasil: "belum", pesan, bagian: Object.freeze(bagian.slice()) });
}

function objek(nilai) { return nilai !== null && typeof nilai === "object" && !Array.isArray(nilai); }
function milik(nilai, kunci) { return Object.prototype.hasOwnProperty.call(nilai, kunci); }
function punya(nilai, ...kunci) { return objek(nilai) && kunci.every(k => milik(nilai, k)); }
function cocok(pola, nilai) { return typeof nilai === "string" && pola.test(nilai); }
function cacah(nilai) { return Number.isInteger(nilai) && nilai >= 0; }
function unik(nilai) { return new Set(nilai).size === nilai.length; }

function daftar(nilai, predikat, minimal = 1) {
  if (!Array.isArray(nilai) || nilai.length < minimal) return false;
  for (let i = 0; i < nilai.length; i += 1) {
    if (!milik(nilai, i) || !predikat(nilai[i], i)) return false;
  }
  return true;
}

function daftarKode(nilai, pola = POLA_KODE, minimal = 1) {
  return daftar(nilai, kode => cocok(pola, kode), minimal) && unik(nilai);
}

function samaUrutan(a, b) {
  return a.length === b.length && a.every((isi, i) => isi === b[i]);
}

function samaHimpunan(a, b) {
  if (a.length !== b.length) return false;
  const himpunan = new Set(b);
  return a.every(isi => himpunan.has(isi));
}

function kodePilihan(soal) {
  if (!milik(soal, "pilihan") || !daftar(soal.pilihan, p => punya(p, "kode") && cocok(POLA_PILIHAN, p.kode))) return null;
  const kode = soal.pilihan.map(p => p.kode);
  return unik(kode) ? kode : null;
}

function nilaiPilihSatu(soal, kunci, jawaban) {
  const kode = kodePilihan(soal);
  if (!kode || !punya(kunci, "kunci") || !kode.includes(kunci.kunci)) return TIDAK_SAH;
  if (jawaban === null) return belum("Pilih dahulu satu jawaban.");
  if (!kode.includes(jawaban)) return TIDAK_SAH;
  return hasil(jawaban === kunci.kunci);
}

function nilaiPilihBanyak(soal, kunci, jawaban) {
  const kode = kodePilihan(soal);
  if (!kode || !punya(kunci, "kunci") || !daftarKode(kunci.kunci, POLA_PILIHAN) || !kunci.kunci.every(k => kode.includes(k))) return TIDAK_SAH;
  if (!daftarKode(jawaban, POLA_PILIHAN, 0) || !jawaban.every(k => kode.includes(k))) return TIDAK_SAH;
  if (jawaban.length === 0) return belum("Pilih dahulu jawabanmu.");
  return hasil(samaHimpunan(jawaban, kunci.kunci));
}

function rapikanTanda(teks) {
  return teks.replace(POLA_RUANG, "").replace(POLA_MINUS, "−");
}

function bacaKotak(jawaban, nama, batas = 9) {
  const isi = nama.length === 1 ? [jawaban] : punya(jawaban, ...nama) ? nama.map(k => jawaban[k]) : null;
  if (isi === null || !isi.every(v => typeof v === "string")) return TIDAK_SAH;
  const rapi = isi.map(v => v.replace(POLA_TEPI, ""));
  const kosong = nama.filter((_, i) => rapi[i] === "");
  if (kosong.length) return belum(nama.length === 1 ? "Isi dahulu jawabanmu." : "Isi dahulu semua kotak jawaban.", kosong);
  const keliru = nama.filter((_, i) => !/^[0-9.]+(?![\s\S])/.test(rapi[i]) || !/[0-9]/.test(rapi[i]));
  if (keliru.length) return belum("Tulis jawabanmu dengan angka saja.", keliru);
  const titik = nama.filter((_, i) => !/^(?:[0-9]+|[0-9]{1,3}(?:\.[0-9]{3})+)(?![\s\S])/.test(rapi[i]));
  if (titik.length) return belum("Periksa letak titik pada bilanganmu.", titik);
  const panjang = nama.filter((_, i) => rapi[i].replace(/\./g, "").length > batas);
  if (panjang.length) return belum(`Tulis paling banyak ${batas} angka.`, panjang);
  return { angka: rapi.map(v => Number(v.replace(/\./g, ""))) };
}

function nilaiBilangan(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !cacah(kunci.kunci)) return TIDAK_SAH;
  const baca = bacaKotak(jawaban, ["bilangan"]);
  return baca.angka ? hasil(baca.angka[0] === kunci.kunci) : baca;
}

function nilaiRentang(kunci, jawaban) {
  if (!punya(kunci, "dari", "sampai") || !cacah(kunci.dari) || !cacah(kunci.sampai) || kunci.dari > kunci.sampai) return TIDAK_SAH;
  const baca = bacaKotak(jawaban, ["bilangan"]);
  return baca.angka ? hasil(kunci.dari <= baca.angka[0] && baca.angka[0] <= kunci.sampai) : baca;
}

function nilaiLambang(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !LAMBANG.includes(kunci.kunci) || typeof jawaban !== "string") return TIDAK_SAH;
  if (milik(kunci, "pilihan")) {
    if (!daftar(kunci.pilihan, (v,i) => v === ["<",">","="][i]) || kunci.pilihan.length !== 3 || !kunci.pilihan.includes(kunci.kunci)) return TIDAK_SAH;
    const tanda = jawaban.replace(POLA_TEPI, "");
    return ["<",">","="].includes(tanda) ? hasil(tanda === kunci.kunci) : belum("Tulis satu tanda: <, >, atau =.", ["lambang"]);
  }
  const rapi = rapikanTanda(jawaban);
  if (!LAMBANG.includes(rapi)) return belum("Tulis satu tanda: =, <, >, +, atau −.", ["lambang"]);
  return hasil(rapi === kunci.kunci);
}

function operasiSah(nilai) {
  return daftar(nilai, (v, i) => i === 1 ? ["+", "−"].includes(v) : cacah(v)) && nilai.length === 3;
}

function nilaiOperasi(kunci, jawaban) {
  if (!punya(kunci, "diterima") || !daftar(kunci.diterima, operasiSah) || typeof jawaban !== "string") return TIDAK_SAH;
  const cocokOperasi = POLA_OPERASI.exec(rapikanTanda(jawaban));
  if (!cocokOperasi) return belum("Tulis dua bilangan dengan satu lambang di antaranya.", ["operasi"]);
  const operasi = [Number(cocokOperasi[1]), cocokOperasi[2], Number(cocokOperasi[3])];
  return hasil(kunci.diterima.some(o => samaUrutan(operasi, o)));
}

function nilaiPuluhanSatuan(kunci, jawaban) {
  if (!punya(kunci, "puluhan", "satuan") || !cacah(kunci.puluhan) || !cacah(kunci.satuan)) return TIDAK_SAH;
  const baca = bacaKotak(jawaban, ["puluhan", "satuan"]);
  return baca.angka ? hasil(samaUrutan(baca.angka, [kunci.puluhan, kunci.satuan])) : baca;
}

function pasanganSah(nilai) { return daftar(nilai, cacah) && nilai.length === 2; }

function nilaiDuaSusunan(kunci, jawaban) {
  if (!punya(kunci, "diterima", "wajib_puluhan") || !daftar(kunci.diterima, pasanganSah, 2) || (kunci.wajib_puluhan !== null && !cacah(kunci.wajib_puluhan))) return TIDAK_SAH;
  if (!unik(kunci.diterima.map(p => p.join(","))) || !kunci.diterima.every(p => p[0] * 10 + p[1] === kunci.diterima[0][0] * 10 + kunci.diterima[0][1])) return TIDAK_SAH;
  if (kunci.wajib_puluhan !== null && !kunci.diterima.some(p => p[0] === kunci.wajib_puluhan)) return TIDAK_SAH;
  const baca = bacaKotak(jawaban, ["puluhan-1", "satuan-1", "puluhan-2", "satuan-2"]);
  if (!baca.angka) return baca;
  const pertama = baca.angka.slice(0, 2), kedua = baca.angka.slice(2, 4);
  return hasil(!samaUrutan(pertama, kedua) &&
    kunci.diterima.some(p => samaUrutan(p, pertama)) && kunci.diterima.some(p => samaUrutan(p, kedua)) &&
    (kunci.wajib_puluhan === null || pertama[0] === kunci.wajib_puluhan || kedua[0] === kunci.wajib_puluhan));
}

function nilaiUrutan(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !daftarKode(kunci.kunci) || !daftarKode(jawaban) || jawaban.length !== kunci.kunci.length) return TIDAK_SAH;
  return hasil(samaUrutan(jawaban, kunci.kunci));
}

function nilaiTandai(kunci, jawaban) {
  if (!punya(kunci, "diterima") || !daftar(kunci.diterima, d => daftarKode(d)) || !daftarKode(jawaban)) return TIDAK_SAH;
  return hasil(kunci.diterima.some(d => samaHimpunan(jawaban, d)));
}

function bendaSah(nilai) {
  return punya(nilai, "benda", "tempat", "putaran") && cocok(POLA_KODE, nilai.benda) && typeof nilai.tempat === "string" && Number.isInteger(nilai.putaran);
}

function nilaiSusun(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !daftar(kunci.kunci, b => bendaSah(b) && cocok(POLA_TEMPAT, b.tempat)) || !daftar(jawaban, bendaSah)) return TIDAK_SAH;
  const tempat = new Map(kunci.kunci.map(b => [b.tempat, b]));
  if (tempat.size !== kunci.kunci.length || !unik(jawaban.map(b => b.tempat)) || !jawaban.every(b => tempat.has(b.tempat))) return TIDAK_SAH;
  return hasil(jawaban.length === tempat.size && jawaban.every(b => {
    const cocokTempat = tempat.get(b.tempat);
    return b.benda === cocokTempat.benda && b.putaran === cocokTempat.putaran;
  }));
}

function kunciPeta(kunci, pola, sahNilai) {
  if (!punya(kunci, "kunci") || !objek(kunci.kunci)) return null;
  const kode = Reflect.ownKeys(kunci.kunci);
  return kode.length > 0 && kode.every(k => cocok(pola, k) && sahNilai(kunci.kunci[k])) ? kode : null;
}

function petaJawabanSah(jawaban, kode, sahNilai) {
  if (!objek(jawaban)) return false;
  const daftarKodeJawaban = Reflect.ownKeys(jawaban);
  return samaHimpunan(daftarKodeJawaban, kode) && daftarKodeJawaban.every(k => sahNilai(jawaban[k]));
}

function nilaiKelompok(kunci, jawaban) {
  const kode = kunciPeta(kunci, POLA_GAMBAR, v => cocok(POLA_KELOMPOK, v));
  if (!kode || !petaJawabanSah(jawaban, kode, v => v === null || cocok(POLA_KELOMPOK, v))) return TIDAK_SAH;
  return hasil(kode.every(k => jawaban[k] === kunci.kunci[k]));
}

function nilaiBanyak(kunci, jawaban) {
  const kode = kunciPeta(kunci, /^[KT][0-9]+(?![\s\S])/, cacah);
  if (!kode || !petaJawabanSah(jawaban, kode, v => v === null || cacah(v))) return TIDAK_SAH;
  return hasil(kode.every(k => (jawaban[k] === null ? 0 : jawaban[k]) === kunci.kunci[k]));
}

function desimalBaku(s) {
  const [a, b = ""] = s.split(",");
  return (a.replace(/^0+(?=[0-9])/, "") || "0") + "," + b.replace(/0+$/, "");
}

function nilaiDesimal(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !cocok(/^[0-9]+,[0-9]+(?![\s\S])/, kunci.kunci) || typeof jawaban !== "string") return TIDAK_SAH;
  const s = jawaban.replace(POLA_TEPI, "").replace(/\./g, ",");
  if (!s) return belum("Isi dahulu jawabanmu.", ["desimal"]);
  if (/[^0-9,]/.test(s)) return belum("Tulis jawabanmu dengan angka dan satu koma.", ["desimal"]);
  if (!/^[0-9]+(?:,[0-9]+)?(?![\s\S])/.test(s)) return belum("Tulis angka di kiri dan di kanan koma.", ["desimal"]);
  if (s.length > 9) return belum("Tulis jawaban yang lebih pendek.", ["desimal"]);
  return hasil(desimalBaku(s) === desimalBaku(kunci.kunci));
}

function nilaiPersen(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !cacah(kunci.kunci) || typeof jawaban !== "string") return TIDAK_SAH;
  if (jawaban.includes("%")) return belum("Tanda % sudah tersedia. Tulis angkanya saja.", ["bilangan"]);
  return nilaiBilangan(kunci, jawaban);
}

function nilaiPecahan(kunci, jawaban) {
  if (!punya(kunci, "pembilang", "penyebut", "penyebut_tetap") || !cacah(kunci.pembilang) || !cacah(kunci.penyebut) || !kunci.penyebut || typeof kunci.penyebut_tetap !== "boolean") return TIDAK_SAH;
  const baca = bacaKotak(jawaban, ["pembilang", "penyebut"], 4);
  if (!baca.angka) return baca;
  const [a,b] = baca.angka;
  return hasil(b !== 0 && (!kunci.penyebut_tetap || b === kunci.penyebut) && a * kunci.penyebut === b * kunci.pembilang);
}


function nilaiRupiah(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !cacah(kunci.kunci) || typeof jawaban !== "string") return TIDAK_SAH;
  if (/rp/i.test(jawaban)) return belum("Tanda Rp sudah tersedia. Tulis angkanya saja.", ["bilangan"]);
  return nilaiBilangan(kunci, jawaban);
}

function nilaiPetak(kunci, jawaban) {
  if (!punya(kunci, "kunci") || !cocok(/^[A-Z][1-9][0-9]?(?![\s\S])/, kunci.kunci) || typeof jawaban !== "string") return TIDAK_SAH;
  const isi = jawaban.replace(POLA_RUANG, "");
  if (!isi) return belum("Isi dahulu jawabanmu.", ["petak"]);
  const m = /^([A-Za-z])([0-9]{1,2})(?![\s\S])/.exec(isi);
  if (!m) return belum("Tulis satu huruf, lalu angkanya, misalnya A1.", ["petak"]);
  return hasil(m[1].toUpperCase() === kunci.kunci[0] && Number(m[2]) === Number(kunci.kunci.slice(1)));
}

function nilaiDurasi(kunci, jawaban) {
  if (!punya(kunci, "jam", "menit") || !cacah(kunci.jam) || kunci.jam < 1 || !cacah(kunci.menit) || kunci.menit < 1 || kunci.menit > 59) return TIDAK_SAH;
  const baca = bacaKotak(jawaban, ["jam", "menit"]);
  if (!baca.angka) return baca;
  const [jam, menit] = baca.angka;
  if (menit > 59) return belum("Kotak menit hanya diisi bilangan 0 sampai 59.", ["menit"]);
  return hasil(jam === kunci.jam && menit === kunci.menit);
}

function nilaiPecahanCampuran(kunci, jawaban) {
  if (!punya(kunci, "bulat", "pembilang", "penyebut", "syarat") ||
      !cacah(kunci.bulat) || !cacah(kunci.pembilang) || kunci.pembilang < 1 ||
      !cacah(kunci.penyebut) || kunci.pembilang >= kunci.penyebut ||
      !["senilai", "campuran", "persis"].includes(kunci.syarat) ||
      (kunci.syarat === "campuran" && kunci.bulat < 1)) return TIDAK_SAH;
  const nama = ["bulat", "pembilang", "penyebut"];
  if (!punya(jawaban, ...nama) || !nama.every(k => typeof jawaban[k] === "string")) return TIDAK_SAH;
  const isi = { ...jawaban };
  if (kunci.syarat !== "campuran" && !isi.bulat.replace(POLA_TEPI, "")) isi.bulat = "0";
  const kosong = nama.slice(1).filter(k => !isi[k].replace(POLA_TEPI, ""));
  if (kunci.syarat !== "campuran" && kosong.length) return belum("Isi dahulu kotak pembilang dan penyebut.", kosong);
  const baca = bacaKotak(isi, nama, 4);
  if (!baca.angka) return baca;
  const [b, p, d] = baca.angka;
  if (d === 0) return SALAH;
  if (kunci.syarat === "persis") return hasil(b === kunci.bulat && p === kunci.pembilang && d === kunci.penyebut);
  if (kunci.syarat === "campuran" && (b < 1 || p >= d)) return SALAH;
  return hasil((b * d + p) * kunci.penyebut === (kunci.bulat * kunci.penyebut + kunci.pembilang) * d);
}

function nilaiIsianGanda(kunci, jawaban) {
  if (!punya(kunci, "kotak") || !daftar(kunci.kotak, k => punya(k, "label", "kunci") && typeof k.label === "string" && k.label.trim() && cacah(k.kunci), 1) || kunci.kotak.length > 6 || !unik(kunci.kotak.map(k => k.label))) return TIDAK_SAH;
  const nama = kunci.kotak.map((_, i) => `kotak-${i+1}`);
  const baca = bacaKotak(jawaban, nama);
  return baca.angka ? hasil(samaUrutan(baca.angka, kunci.kotak.map(k => k.kunci))) : baca;
}

function nilaiSusunanNilai(kunci, jawaban) {
  const tiga = ["ratusan","puluhan","satuan"], empat = ["ribuan", ...tiga];
  if (!punya(kunci, "nilai", "satuan", "wajib_dua_besar") || !cacah(kunci.nilai) || !Array.isArray(kunci.satuan) || !(samaUrutan(kunci.satuan,tiga) || samaUrutan(kunci.satuan,empat) || samaUrutan(kunci.satuan,["puluhan_ribu",...empat]) || samaUrutan(kunci.satuan,["ratusan_ribu","puluhan_ribu",...empat])) || typeof kunci.wajib_dua_besar !== "boolean") return TIDAK_SAH;
  const satuan = kunci.satuan;
  const nama = [1,2].flatMap(i => satuan.map(s => `${s}-${i}`));
  const baca = bacaKotak(jawaban, nama);
  if (!baca.angka) return baca;
  const n = satuan.length, a = baca.angka.slice(0,n), b = baca.angka.slice(n);
  const nilai = xs => xs.reduce((v,x,i) => v + x * 10 ** (n-1-i), 0);
  return hasil(!samaUrutan(a,b) && nilai(a) === kunci.nilai && nilai(b) === kunci.nilai &&
    (!kunci.wajib_dua_besar || [a,b].some(xs => xs.filter(x => x > 9).length >= 2)));
}

function nilaiRubrik(kunci, jawaban) {
  if (!punya(kunci, "butir") || !daftar(kunci.butir, b => typeof b === "string" && b.trim().length > 0, 2) || !unik(kunci.butir)) return TIDAK_SAH;
  if (!daftar(jawaban, v => v === null || v === "ya" || v === "belum", 2) || jawaban.length !== kunci.butir.length) return TIDAK_SAH;
  const kosong = jawaban.flatMap((v,i) => v === null ? [`butir-${i+1}`] : []);
  return kosong.length ? belum("Pilih Ya atau Belum untuk setiap butir.", kosong) : hasil(jawaban.every(v => v === "ya"));
}

// Harus sama dengan rapikanKata di data.js.
function rapikanKata(teks) {
  return teks.normalize("NFKC").toLowerCase().replace(POLA_BUKAN_KATA, " ").replace(/^ | $/g, "");
}

function nilaiKata(kunci, jawaban) {
  if (!punya(kunci, "diterima") || !daftar(kunci.diterima, v => typeof v === "string") || typeof jawaban !== "string") return TIDAK_SAH;
  const diterima = kunci.diterima.map(rapikanKata);
  if (diterima.includes("") || !unik(diterima)) return TIDAK_SAH;
  if (jawaban.length > PANJANG_KATA) return belum("Tulis jawaban yang lebih pendek.", ["kata"]);
  const rapi = rapikanKata(jawaban);
  return rapi ? hasil(diterima.includes(rapi)) : belum("Tulis dahulu jawabanmu.", ["kata"]);
}

function nilaiPasangan(kunci, jawaban) {
  const kode = kunciPeta(kunci, POLA_KIRI, v => cocok(POLA_KANAN, v));
  if (!kode || !unik(kode.map(k => kunci.kunci[k]))) return TIDAK_SAH;
  if (!petaJawabanSah(jawaban, kode, v => v === null || cocok(POLA_KANAN, v))) return TIDAK_SAH;
  if (!unik(kode.map(k => jawaban[k]).filter(v => v !== null))) return TIDAK_SAH;
  return hasil(kode.every(k => jawaban[k] === kunci.kunci[k]));
}

const NILAI_PERBAIKAN = {
  kapital: v => v === true,
  spasi: v => Number.isSafeInteger(v) && v >= 1,
  tanda: v => v === null || cocok(POLA_KODE, v),
  kata: v => cocok(POLA_KODE, v),
};

function nilaiPerbaikan(kunci, jawaban) {
  if (!punya(kunci, "cara") || typeof kunci.cara !== "string" || !milik(NILAI_PERBAIKAN, kunci.cara)) return TIDAK_SAH;
  const sahNilai = NILAI_PERBAIKAN[kunci.cara];
  const kode = kunciPeta(kunci, POLA_BAGIAN, sahNilai);
  if (!kode || !objek(jawaban)) return TIDAK_SAH;
  const diubah = Reflect.ownKeys(jawaban);
  if (!diubah.length || !diubah.every(k => cocok(POLA_BAGIAN, k) && sahNilai(jawaban[k]))) return TIDAK_SAH;
  return hasil(samaHimpunan(diubah, kode) && kode.every(k => jawaban[k] === kunci.kunci[k]));
}

export function nilaiJawaban(soal, jawaban) {
  try {
    if (!punya(soal, "jawaban") || !punya(soal.jawaban, "jenis")) return TIDAK_SAH;
    const kunci = soal.jawaban;
    switch (kunci.jenis) {
      case "pilih_satu": return nilaiPilihSatu(soal, kunci, jawaban);
      case "pilih_banyak": return nilaiPilihBanyak(soal, kunci, jawaban);
      case "rupiah": return nilaiRupiah(kunci, jawaban);
      case "petak": return nilaiPetak(kunci, jawaban);
      case "durasi": return nilaiDurasi(kunci, jawaban);
      case "pecahan_campuran": return nilaiPecahanCampuran(kunci, jawaban);
      case "persen": return nilaiPersen(kunci, jawaban);
      case "desimal": return nilaiDesimal(kunci, jawaban);
      case "pecahan": return nilaiPecahan(kunci, jawaban);
      case "isian_ganda": return nilaiIsianGanda(kunci, jawaban);
      case "susunan_nilai": return nilaiSusunanNilai(kunci, jawaban);
      case "rubrik": return nilaiRubrik(kunci, jawaban);
      case "bilangan": return nilaiBilangan(kunci, jawaban);
      case "rentang": return nilaiRentang(kunci, jawaban);
      case "lambang": return nilaiLambang(kunci, jawaban);
      case "operasi": return nilaiOperasi(kunci, jawaban);
      case "puluhan_satuan": return nilaiPuluhanSatuan(kunci, jawaban);
      case "dua_susunan": return nilaiDuaSusunan(kunci, jawaban);
      case "urutan": return nilaiUrutan(kunci, jawaban);
      case "tandai": return nilaiTandai(kunci, jawaban);
      case "susun": return nilaiSusun(kunci, jawaban);
      case "kelompok": return nilaiKelompok(kunci, jawaban);
      case "banyak": return nilaiBanyak(kunci, jawaban);
      case "kata": return nilaiKata(kunci, jawaban);
      case "pasangan": return nilaiPasangan(kunci, jawaban);
      case "perbaikan": return nilaiPerbaikan(kunci, jawaban);
      default: return TIDAK_SAH;
    }
  } catch {
    return TIDAK_SAH;
  }
}
