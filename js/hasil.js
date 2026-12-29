import { salin, cari, isiTeks } from "./bantu.js";
import { buatGambar } from "./gambar.js";

const AWAL_KESALAHAN = "Kesalahan yang mungkin terjadi: ";
// Kalimat penutup untuk anak yang belum benar. Pembahasan utuh hanya tampil sesudah jawaban benar.
const PENUTUP_BELUM_BENAR = /\s+(?:Tidak apa-apa jika belum tepat, coba lagi satu per satu|Coba lagi dengan tenang, kamu pasti bisa|Periksa sekali lagi pelan-pelan, kamu pasti bisa|Perhatikan sekali lagi dengan teliti, kamu pasti menemukannya)\.\s*$/;
// Anak kalimat yang menyebutkan sebagian jawaban atau aturannya, misalnya "padahal banyak puluhannya 8".
const PENJELAS_JAWABAN = /, padahal (?:banyak \p{L}+nya [0-9]+|seharusnya [^,.]+)(?=[,.])/gu;
const rapikan = teks => teks.replace(/[\s*]+/g, " ").trim().toLowerCase();

function menyebut(isi, kunci) {
  for (let i = isi.indexOf(kunci); i >= 0; i = isi.indexOf(kunci, i + 1)) {
    if (!/[\p{L}\p{N}.,/]$/u.test(isi.slice(0, i)) &&
      !/^(?:[\p{L}\p{N}/]|[.,]\p{N})/u.test(isi.slice(i + kunci.length))) return true;
  }
  return false;
}

// Bagian akhir pembahasan, hanya jika tidak menyebut kuncinya. Selain itu null.
export function kesalahanUmum(soal) {
  const letak = soal.pembahasan.indexOf(AWAL_KESALAHAN);
  if (letak < 0) return null;
  const teks = soal.pembahasan.slice(letak + AWAL_KESALAHAN.length).replace(PENJELAS_JAWABAN, "");
  const isi = rapikan(teks);
  const kunci = rapikan(soal.kunci_tampil).replace(/^[a-e]\. /, "").replace(/\.$/, "");
  // Menyebut kedua tanda sekaligus tidak menunjukkan tanda yang benar.
  if ((kunci === "<" || kunci === ">") && isi.includes("<") && isi.includes(">")) return teks;
  if (!kunci || kunci === "=") return null;
  if (menyebut(isi, kunci)) return null;
  // Pada pilihan ganda kompleks, satu bilangan yang benar pun sudah bagian dari kunci.
  if (soal.jawaban.jenis === "pilih_banyak" && soal.pilihan.some(p =>
    soal.jawaban.kunci.includes(p.kode) && /^[0-9.,/]+$/.test(p.teks ?? "") && menyebut(isi, p.teks))) return null;
  return teks;
}

function pasangTombol(unsur, ulang) {
  const tombol = cari(unsur, "aksi", "lagi");
  tombol.addEventListener("click", ulang);
  return () => tombol.removeEventListener("click", ulang);
}

export function buatHasil(soal, { pemuat, sinyal, ulang, habis }) {
  const unsur = salin("tpl-hasil");
  isiTeks(cari(unsur, "isi", "kunci"), soal.kunci_tampil);
  isiTeks(cari(unsur, "isi", "pembahasan"), soal.pembahasan.replace(PENUTUP_BELUM_BENAR, ""));
  isiTeks(cari(unsur, "isi", "refleksi"), soal.refleksi);
  cari(unsur, "isi", "catatan-laporan").hidden = !habis;
  let gambar;
  if (soal.gambar_pembahasan) {
    gambar = buatGambar(soal.gambar_pembahasan, { pemuat, sinyal });
    cari(unsur, "wadah", "gambar").append(gambar.unsur);
  }
  const lepas = pasangTombol(unsur, ulang);
  return { unsur, selesai() {
    lepas();
    gambar?.selesai();
  } };
}

// Kunci dan pembahasan utuh tidak pernah masuk ke halaman saat jawaban salah.
export function buatCobaLagi(soal, { ulang, habis, bantuan }) {
  const unsur = salin("tpl-coba-lagi");
  const wadah = cari(unsur, "wadah", "bantuan");
  if (bantuan) {
    const teks = kesalahanUmum(soal);
    if (teks !== null) isiTeks(cari(unsur, "isi", "kesalahan"), teks[0].toUpperCase() + teks.slice(1));
    else isiTeks(cari(unsur, "isi", "kesalahan"), "Baca lagi soalnya pelan-pelan, lalu periksa jawabanmu satu per satu.");
    cari(unsur, "isi", "judul-bantuan").textContent = teks !== null ? "Kesalahan yang mungkin terjadi" : "Petunjuk";
  } else wadah.remove();
  cari(unsur, "isi", "catatan-laporan").hidden = !habis;
  return { unsur, selesai: pasangTombol(unsur, ulang) };
}
