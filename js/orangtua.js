import { salin, cari } from "./bantu.js";
import { buatLaporan, laporanTidakTersedia } from "./laporan.js";

export async function siapkan({ sinyal, pemuat, simpanan, percobaan }) {
  const indeks = await pemuat.ambilIndeks();
  if (sinyal.aborted) throw new DOMException("Halaman ditinggalkan.", "AbortError");
  const unsur = salin("tpl-orang-tua");
  const wadah = cari(unsur, "wadah", "laporan");
  let laporan;
  try {
    laporan = buatLaporan({ indeks, simpanan, percobaan, sinyal });
    wadah.append(laporan.unsur);
  } catch (galat) {
    laporan?.selesai();
    console.error(galat);
    wadah.replaceChildren(laporanTidakTersedia());
  }
  return { unsur, judul: "Untuk orang tua", selesai() { laporan?.selesai(); } };
}
