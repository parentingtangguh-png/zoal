const BENAR = Object.freeze({ hasil: "benar" });
const SALAH = Object.freeze({ hasil: "salah" });
const TIDAK_SAH = Object.freeze({ hasil: "tidak-sah" });
const LAMBANG = ["=", "<", ">", "+", "−"];
const POLA_ANGKA = /^[0-9]{1,4}(?![\s\S])/;
const POLA_OPERASI = /^([0-9]{1,4})([+−])([0-9]{1,4})(?![\s\S])/;
const POLA_KODE = /^[A-Z]+[0-9]+(?![\s\S])/;
const POLA_PILIHAN = /^[A-D](?![\s\S])/;
const POLA_KELOMPOK = /^K[0-9]+(?![\s\S])/;
const POLA_GAMBAR = /^D[0-9]+(?![\s\S])/;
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

function bacaKotak(jawaban, nama) {
  const isi = nama.length === 1 ? [jawaban] : punya(jawaban, ...nama) ? nama.map(k => jawaban[k]) : null;
  if (isi === null || !isi.every(v => typeof v === "string")) return TIDAK_SAH;
  const rapi = isi.map(v => v.replace(POLA_TEPI, ""));
  const kosong = nama.filter((_, i) => rapi[i] === "");
  if (kosong.length) return belum(nama.length === 1 ? "Isi dahulu jawabanmu." : "Isi dahulu semua kotak jawaban.", kosong);
  const keliru = nama.filter((_, i) => !cocok(POLA_ANGKA, rapi[i]));
  if (keliru.length) return belum("Tulis jawabanmu dengan angka saja.", keliru);
  return { angka: rapi.map(Number) };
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
  const kode = kunciPeta(kunci, POLA_KELOMPOK, cacah);
  if (!kode || !petaJawabanSah(jawaban, kode, v => v === null || cacah(v))) return TIDAK_SAH;
  return hasil(kode.every(k => (jawaban[k] === null ? 0 : jawaban[k]) === kunci.kunci[k]));
}

export function nilaiJawaban(soal, jawaban) {
  try {
    if (!punya(soal, "jawaban") || !punya(soal.jawaban, "jenis")) return TIDAK_SAH;
    const kunci = soal.jawaban;
    switch (kunci.jenis) {
      case "pilih_satu": return nilaiPilihSatu(soal, kunci, jawaban);
      case "pilih_banyak": return nilaiPilihBanyak(soal, kunci, jawaban);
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
      default: return TIDAK_SAH;
    }
  } catch {
    return TIDAK_SAH;
  }
}
