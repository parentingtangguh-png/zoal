import { salin, cari } from "./bantu.js";

const LENCANA = [
  { kode: "mulai", nama: "Mulai" },
  { kode: "setengah", nama: "Setengah jalan" },
  { kode: "tuntas", nama: "Tuntas" }
];

// 0 berarti belum ada. Lencana selalu dihitung dari kemajuan tersimpan, jadi tidak punya catatan sendiri.
export function tingkatLencana({ benar, jumlah }) {
  if (jumlah < 1 || benar < 1) return 0;
  if (benar >= jumlah) return 3;
  return benar * 2 >= jumlah ? 2 : 1;
}

export function buatDeretLencana(namaKelas) {
  const unsur = salin("tpl-lencana-kelas");
  cari(unsur, "isi", "kelas").textContent = namaKelas;
  const deret = cari(unsur, "wadah", "deret");
  const butir = LENCANA.map(({ kode, nama }) => {
    const satu = salin("tpl-lencana");
    satu.prepend(salin(`tpl-ikon-lencana-${kode}`));
    cari(satu, "isi", "nama").textContent = nama;
    deret.append(satu);
    return { satu, status: cari(satu, "isi", "status") };
  });
  let sebelumnya = -1;
  return { unsur, perbarui(ringkasan) {
    const tingkat = tingkatLencana(ringkasan);
    if (tingkat === sebelumnya) return;
    sebelumnya = tingkat;
    for (const [i, { satu, status }] of butir.entries()) {
      const diraih = i < tingkat;
      satu.dataset.diraih = diraih ? "ya" : "belum";
      status.textContent = diraih ? ", sudah diraih" : ", belum diraih";
    }
  } };
}

// Hanya lencana tertinggi yang dirayakan jika satu jawaban meraih beberapa sekaligus.
export function buatPerayaan(tingkat, materi) {
  const { kode, nama } = LENCANA[tingkat - 1];
  const unsur = salin("tpl-lencana-diraih");
  unsur.prepend(salin(`tpl-ikon-lencana-${kode}`));
  cari(unsur, "isi", "nama").textContent = nama;
  cari(unsur, "isi", "materi").textContent = materi;
  return unsur;
}
