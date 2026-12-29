import { salin, cari, isiTeks } from "./bantu.js";
import { buatGambar } from "./gambar.js";

export function buatHasil(soal, status, { pemuat, sinyal, ulang, belumDihitung = false }) {
  const unsur = salin("tpl-hasil");
  unsur.dataset.status = status;
  cari(unsur, "isi", "judul").textContent = status === "benar" ? "Benar" : "Belum tepat";
  isiTeks(cari(unsur, "isi", "kunci"), soal.kunci_tampil);
  isiTeks(cari(unsur, "isi", "pembahasan"), soal.pembahasan);
  isiTeks(cari(unsur, "isi", "refleksi"), soal.refleksi);
  cari(unsur, "isi", "catatan-laporan").hidden = !belumDihitung;
  let gambar;
  if (soal.gambar_pembahasan) {
    gambar = buatGambar(soal.gambar_pembahasan, { pemuat, sinyal });
    cari(unsur, "wadah", "gambar").append(gambar.unsur);
  }
  const tombol = cari(unsur, "aksi", "lagi");
  tombol.addEventListener("click", ulang);
  return { unsur, selesai() {
    tombol.removeEventListener("click", ulang);
    gambar?.selesai();
  } };
}
