import { salin, cari, isiTeks } from "./bantu.js";
import { buatGambar } from "./gambar.js";

const AWAL_KESALAHAN = "Kesalahan yang mungkin terjadi: ";
const rapikan = teks => teks.replace(/[\s*]+/g, " ").trim().toLowerCase();

// Bagian akhir pembahasan, hanya jika tidak menyebut kuncinya. Selain itu null.
export function kesalahanUmum(soal) {
  const letak = soal.pembahasan.indexOf(AWAL_KESALAHAN);
  if (letak < 0) return null;
  const teks = soal.pembahasan.slice(letak + AWAL_KESALAHAN.length);
  const isi = rapikan(teks);
  const kunci = rapikan(soal.kunci_tampil).replace(/^[a-e]\. /, "").replace(/\.$/, "");
  // Menyebut kedua tanda sekaligus tidak menunjukkan tanda yang benar.
  if ((kunci === "<" || kunci === ">") && isi.includes("<") && isi.includes(">")) return teks;
  if (!kunci || kunci === "=") return null;
  for (let i = isi.indexOf(kunci); i >= 0; i = isi.indexOf(kunci, i + 1)) {
    const utuh = !/[\p{L}\p{N}.,/]$/u.test(isi.slice(0, i)) &&
      !/^(?:[\p{L}\p{N}/]|[.,]\p{N})/u.test(isi.slice(i + kunci.length));
    if (utuh) return null;
  }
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
  isiTeks(cari(unsur, "isi", "pembahasan"), soal.pembahasan);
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
