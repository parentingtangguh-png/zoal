import { salin, cari } from "./bantu.js";
import { buatLaporan, laporanTidakTersedia } from "./laporan.js";
import { buatBagianMapel } from "./mapel.js";
import { buatAkun } from "./gerbang.js";

export async function siapkan({ sinyal, pemuat, simpanan, percobaan }) {
  const unsur = salin("tpl-orang-tua");
  const bagian = await buatBagianMapel({ sinyal, pemuat, buatIsi: pilihan => buatIsi({ ...pilihan, sinyal, simpanan, percobaan }) });
  cari(unsur, "wadah", "mapel").replaceWith(bagian.unsur);
  cari(unsur, "wadah", "akun").replaceWith(buatAkun());
  return { unsur, judul: "Untuk orang tua", selesai: bagian.selesai };
}

function buatIsi({ mapel, indeks, sinyal, simpanan, percobaan }) {
  const unsur = salin("tpl-orang-tua-isi");
  // Setiap mata pelajaran punya paragraf pembuka sendiri.
  for (const pembuka of unsur.querySelectorAll("[data-pembuka]")) {
    if (pembuka.dataset.pembuka !== mapel) pembuka.remove();
  }
  const wadah = cari(unsur, "wadah", "laporan");
  let laporan;
  try {
    laporan = buatLaporan({ mapel, indeks, simpanan, percobaan, sinyal });
    wadah.append(laporan.unsur);
  } catch (galat) {
    laporan?.selesai();
    console.error(galat);
    wadah.replaceChildren(laporanTidakTersedia(mapel));
  }
  return { unsur, selesai() { laporan?.selesai(); } };
}
