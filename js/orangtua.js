import { salin, cari, kelasDari, namaKelas } from "./bantu.js";
import { buatLaporan, laporanTidakTersedia } from "./laporan.js";

export async function siapkan({ sinyal, pemuat, simpanan, percobaan }) {
  const indeks = await pemuat.ambilIndeks();
  if (sinyal.aborted) throw new DOMException("Halaman ditinggalkan.", "AbortError");
  const unsur = salin("tpl-orang-tua");
  const daftar = cari(unsur, "wadah", "kemajuan");
  const materi = [];
  for (const fase of indeks.fase) {
    for (const elemen of fase.elemen) {
      const baris = salin("tpl-kemajuan");
      const ids = elemen.tp.flatMap(tp => tp.soal.map(soal => soal.id));
      const nama = `${elemen.nama}, ${namaKelas(kelasDari(elemen.tp.flatMap(tp => tp.soal)))}`;
      cari(baris, "isi", "nama").textContent = nama;
      const batang = cari(baris, "isi", "batang");
      batang.setAttribute("aria-label", `Kemajuan ${nama}`);
      batang.max = ids.length;
      materi.push({ ids, batang, keterangan: cari(baris, "isi", "keterangan") });
      daftar.append(baris);
    }
  }
  function perbarui() {
    for (const { ids, batang, keterangan } of materi) {
      const { benar, salah } = simpanan.ringkas(ids);
      const k = benar + salah;
      const teks = k === 0 ? "Belum dikerjakan" : `${k} dari ${ids.length} sudah dikerjakan, ${benar} benar`;
      if (keterangan.textContent !== teks) keterangan.textContent = teks;
      if (batang.value !== k) batang.value = k;
    }
  }

  const hapus = cari(unsur, "aksi", "hapus");
  const batal = cari(unsur, "aksi", "batal");
  const ya = cari(unsur, "aksi", "ya-hapus");
  const dialog = cari(unsur, "isi", "dialog");
  const pesan = cari(unsur, "isi", "pesan-hapus");
  dialog.hidden = true;
  let terbuka = false, menghapus = false, dihentikan = false;

  function buka() {
    if (terbuka || dihentikan || sinyal.aborted) return;
    pesan.textContent = "";
    terbuka = true;
    menghapus = false;
    dialog.hidden = false;
    try {
      dialog.showModal();
    } catch {
      dialog.style.position = "static";
      dialog.setAttribute("open", "");
    }
    batal.focus();
  }

  function tutup(kembali = true) {
    if (!terbuka) return;
    terbuka = false;
    if (dialog.hasAttribute("open")) {
      try { dialog.close(); }
      catch { dialog.removeAttribute("open"); }
    }
    dialog.style.removeProperty("position");
    dialog.hidden = true;
    if (kembali && !dihentikan && !sinyal.aborted) hapus.focus();
  }
  function batalkan() { tutup(); }
  function cancel(peristiwa) {
    peristiwa.preventDefault();
    tutup();
  }
  function papanKetik(peristiwa) {
    if (terbuka && peristiwa.key === "Escape") cancel(peristiwa);
  }
  function ditutup() {
    // Peristiwa close dapat tiba setelah dialog dibuka kembali.
    if (!dialog.hasAttribute("open")) tutup();
  }
  function konfirmasi() {
    if (!terbuka || menghapus || dihentikan || sinyal.aborted) return;
    menghapus = true;
    const kemajuanTerhapus = simpanan.hapusSemua();
    const percobaanTerhapus = percobaan.hapusSemua();
    const berhasil = kemajuanTerhapus && percobaanTerhapus;
    tutup();
    pesan.textContent = berhasil
      ? "Semua kemajuan sudah dihapus."
      : "Kemajuan belum dapat dihapus dari perangkat ini. Coba lagi.";
  }

  perbarui();
  const berhenti = simpanan.pantau(perbarui);
  hapus.addEventListener("click", buka);
  batal.addEventListener("click", batalkan);
  ya.addEventListener("click", konfirmasi);
  dialog.addEventListener("cancel", cancel);
  dialog.addEventListener("close", ditutup);
  document.addEventListener("keydown", papanKetik);
  sinyal.addEventListener("abort", selesai, { once: true });

  let laporan;
  const wadahLaporan = cari(unsur, "wadah", "laporan");
  try {
    laporan = buatLaporan({ indeks, simpanan, percobaan, sinyal });
    wadahLaporan.append(laporan.unsur);
  } catch (galat) {
    laporan?.selesai();
    console.error(galat);
    wadahLaporan.replaceChildren(laporanTidakTersedia());
  }

  function selesai() {
    if (dihentikan) return;
    dihentikan = true;
    tutup(false);
    berhenti();
    laporan?.selesai();
    hapus.removeEventListener("click", buka);
    batal.removeEventListener("click", batalkan);
    ya.removeEventListener("click", konfirmasi);
    dialog.removeEventListener("cancel", cancel);
    dialog.removeEventListener("close", ditutup);
    document.removeEventListener("keydown", papanKetik);
    sinyal.removeEventListener("abort", selesai);
  }
  return { unsur, judul: "Untuk orang tua", selesai };
}
