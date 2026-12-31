import { salin, cari, kelasDari, namaKelas, hiasiMateri } from "./bantu.js";
import { buatDeretLencana } from "./lencana.js";
import { buatBagianMapel, namaMapel, DAFTAR_MAPEL } from "./mapel.js";

export async function siapkan({ sinyal, pemuat, simpanan, percobaan }) {
  const unsur = salin("tpl-halaman-kemajuan");
  const bagian = await buatBagianMapel({ sinyal, pemuat, buatIsi: pilihan => buatIsi({ ...pilihan, sinyal, simpanan, percobaan }) });
  cari(unsur, "wadah", "mapel").replaceWith(bagian.unsur);
  return { unsur, judul: "Kemajuan", selesai: bagian.selesai };
}

// Mata pelajaran ditetapkan saat isi dibuat, jadi dialog yang terbuka tidak dapat menghapus yang lain.
function buatIsi({ mapel, indeks, sinyal, simpanan, percobaan }) {
  const unsur = salin("tpl-kemajuan-isi");
  const nama = namaMapel(mapel);
  const lain = DAFTAR_MAPEL.filter(m => m.kode !== mapel).map(m => m.nama).join(", ").replace(/, (?=[^,]*$)/, DAFTAR_MAPEL.length > 3 ? ", dan " : " dan ");
  const daftar = cari(unsur, "wadah", "kemajuan");
  const wadahKelas = cari(unsur, "wadah", "kelas-kemajuan");
  const semuaElemen = indeks.fase.flatMap(f => f.elemen).map(e => ({ nama: e.nama, kode: e.kode, soal: e.tp.flatMap(tp => tp.soal) }));
  const kelasTersedia = kelasDari(semuaElemen.flatMap(e => e.soal));
  // Kelas dipakai bersama dengan Beranda dan laporan. Setelah catatan dihapus, kelas yang sedang dilihat tetap tampil.
  let kelas = kelasTersedia.includes(simpanan.kelas()) ? simpanan.kelas() : kelasTersedia[0];
  let materi = [];

  // Hanya materi pada kelas terpilih yang dibuat, supaya halamannya pendek.
  function buatDaftar() {
    materi = [];
    const kartu = [];
    for (const elemen of semuaElemen) {
      const ids = elemen.soal.filter(s => s.kelas === kelas).map(s => s.id);
      if (!ids.length) continue;
      const baris = salin("tpl-kemajuan");
      cari(baris, "isi", "nama").textContent = elemen.nama;
      hiasiMateri(baris, elemen.kode);
      const batang = cari(baris, "isi", "batang");
      batang.setAttribute("aria-label", `Kemajuan ${elemen.nama}, ${namaKelas([kelas])}`);
      batang.max = ids.length;
      const lencana = buatDeretLencana();
      cari(baris, "wadah", "lencana").append(lencana.unsur);
      materi.push({ ids, batang, lencana, keterangan: cari(baris, "isi", "keterangan") });
      kartu.push(baris);
    }
    daftar.replaceChildren(...kartu);
    perbarui();
  }
  function perbarui() {
    for (const { ids, batang, lencana, keterangan } of materi) {
      const ringkasan = simpanan.ringkas(ids);
      const k = ringkasan.benar + ringkasan.salah;
      const teks = k === 0 ? "Belum dikerjakan" : `${k} dari ${ids.length} dikerjakan, ${ringkasan.benar} benar`;
      if (keterangan.textContent !== teks) keterangan.textContent = teks;
      if (batang.value !== k) batang.value = k;
      lencana.perbarui(ringkasan);
    }
  }
  function pilihKelas(peristiwa) {
    const pilihan = peristiwa.target;
    if (dihentikan || !pilihan.checked || pilihan.value === kelas || !kelasTersedia.includes(pilihan.value)) return;
    // Tanpa showModal, kelas dapat diganti saat dialog terbuka: tutup dahulu supaya kelas lain tidak terhapus.
    tutup(false);
    pesan.textContent = "";
    kelas = pilihan.value;
    perbaruiTeksHapus();
    buatDaftar();
    simpanan.ingatKelas(kelas);
  }
  for (const k of kelasTersedia) {
    const pilihan = salin("tpl-kemajuan-kelas");
    const input = cari(pilihan, "aksi", "pilih-kelas");
    input.value = k;
    input.checked = k === kelas;
    cari(pilihan, "isi", "kelas").textContent = namaKelas([k]);
    wadahKelas.append(pilihan);
  }

  const hapus = cari(unsur, "aksi", "hapus");
  const batal = cari(unsur, "aksi", "batal");
  const ya = cari(unsur, "aksi", "ya-hapus");
  const dialog = cari(unsur, "isi", "dialog");
  const pesan = cari(unsur, "isi", "pesan-hapus");
  const keteranganHapus = cari(unsur, "isi", "keterangan-hapus");
  const judulDialog = cari(unsur, "isi", "judul-dialog");
  dialog.hidden = true;
  let terbuka = false, menghapus = false, dihentikan = false;

  function perbaruiTeksHapus() {
    const sasaran = `${nama} ${namaKelas([kelas])}`;
    keteranganHapus.textContent = `Catatan latihan ${sasaran} di perangkat ini akan hilang, termasuk lencana dan laporan untuk orang tua. Catatan kelas lain dan catatan ${lain} tidak ikut terhapus.`;
    judulDialog.textContent = `Hapus kemajuan ${sasaran}?`;
    dialog.setAttribute("aria-label", judulDialog.textContent);
  }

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
    const sasaran = `${nama} ${namaKelas([kelas])}`;
    const ids = materi.flatMap(m => m.ids);
    const kemajuanTerhapus = simpanan.hapusSoal(ids);
    const percobaanTerhapus = percobaan.hapusSoal(ids);
    const berhasil = kemajuanTerhapus && percobaanTerhapus;
    tutup();
    pesan.textContent = berhasil
      ? `Kemajuan ${sasaran} sudah dihapus.`
      : `Kemajuan ${sasaran} belum dapat dihapus dari perangkat ini. Coba lagi.`;
  }

  perbaruiTeksHapus();
  buatDaftar();
  const berhenti = simpanan.pantau(perbarui);
  wadahKelas.addEventListener("change", pilihKelas);
  hapus.addEventListener("click", buka);
  batal.addEventListener("click", batalkan);
  ya.addEventListener("click", konfirmasi);
  dialog.addEventListener("cancel", cancel);
  dialog.addEventListener("close", ditutup);
  document.addEventListener("keydown", papanKetik);
  sinyal.addEventListener("abort", selesai, { once: true });

  function selesai() {
    if (dihentikan) return;
    dihentikan = true;
    tutup(false);
    berhenti();
    wadahKelas.removeEventListener("change", pilihKelas);
    hapus.removeEventListener("click", buka);
    batal.removeEventListener("click", batalkan);
    ya.removeEventListener("click", konfirmasi);
    dialog.removeEventListener("cancel", cancel);
    dialog.removeEventListener("close", ditutup);
    document.removeEventListener("keydown", papanKetik);
    sinyal.removeEventListener("abort", selesai);
  }
  return { unsur, selesai };
}
