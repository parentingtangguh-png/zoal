import { salin, cari } from "./bantu.js";
import { ambilIsi } from "./akses.js";

// Audio diambil utuh lebih dahulu, supaya dapat diputar tanpa internet dan langsung berbunyi saat diketuk.
export function buatSuara(alamat) {
  const unsur = salin("tpl-suara");
  const tombol = cari(unsur, "aksi", "dengarkan");
  const pesan = cari(unsur, "isi", "pesan-suara");
  const pemutar = new Audio();
  let sumber = null, permintaan = null, selesai = false;

  function ambil() {
    permintaan ??= (async () => {
      const respons = await ambilIsi(alamat);
      if (!respons.ok) throw new Error("Suara tidak dapat dimuat.");
      const isi = await respons.blob();
      if (selesai) return;
      sumber = URL.createObjectURL(isi);
      pemutar.src = sumber;
    })().catch(galat => { permintaan = null; throw galat; });
    return permintaan;
  }
  function berhenti() {
    pemutar.pause();
    if (sumber) pemutar.currentTime = 0;
    tombol.textContent = "Dengarkan";
  }
  async function ketuk() {
    if (!pemutar.paused) return berhenti();
    pesan.textContent = "";
    try {
      if (!sumber) await ambil();
      if (selesai) return;
      tombol.textContent = "Berhenti";
      await pemutar.play();
    } catch (galat) {
      // Mengetuk Berhenti sebelum suara mulai bukan kegagalan.
      if (selesai || galat.name === "AbortError") return;
      berhenti();
      pesan.textContent = "Suara belum dapat diputar. Ketuk Dengarkan sekali lagi, atau bacakan naskahnya.";
    }
  }
  tombol.addEventListener("click", ketuk);
  pemutar.addEventListener("ended", berhenti);
  ambil().catch(() => {});
  return { unsur, berhenti, selesai() {
    selesai = true;
    berhenti();
    tombol.removeEventListener("click", ketuk);
    pemutar.removeEventListener("ended", berhenti);
    pemutar.removeAttribute("src");
    if (sumber) URL.revokeObjectURL(sumber);
  } };
}
