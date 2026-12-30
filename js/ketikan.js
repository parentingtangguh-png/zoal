import { salin, cari } from "./bantu.js";

// Tulisan hanya ada di memori halaman: tidak disimpan di perangkat dan tidak dikirim.
// Tetap ada saat anak membuka soal lain lalu kembali, dan hilang saat halaman ditutup atau dimuat ulang.
const tulisan = new Map();

export function buatKetikan(id) {
  const unsur = salin("tpl-ketikan");
  const kotak = cari(unsur, "aksi", "ketikan");
  kotak.value = tulisan.get(id) ?? "";
  function sesuaikan() {
    // Tinggi mengikuti isi supaya orang tua membaca seluruh tulisan tanpa menggulir di dalam kotak.
    kotak.style.height = "auto";
    if (kotak.scrollHeight) kotak.style.height = `${kotak.scrollHeight + kotak.offsetHeight - kotak.clientHeight}px`;
  }
  function ubah() {
    if (kotak.value) tulisan.set(id, kotak.value);
    else tulisan.delete(id);
    sesuaikan();
  }
  const pengatur = requestAnimationFrame(sesuaikan);
  kotak.addEventListener("input", ubah);
  window.addEventListener("resize", sesuaikan);
  return { unsur, kunci(terkunci) { kotak.readOnly = terkunci; }, selesai() {
    cancelAnimationFrame(pengatur);
    kotak.removeEventListener("input", ubah);
    window.removeEventListener("resize", sesuaikan);
  } };
}
