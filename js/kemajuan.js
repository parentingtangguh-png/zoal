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
  const lain = DAFTAR_MAPEL.filter(m => m.kode !== mapel).map(m => m.nama).join(" dan ");
  const daftar = cari(unsur, "wadah", "kemajuan");
  const materi = [];
  for (const fase of indeks.fase) {
    for (const elemen of fase.elemen) {
      const baris = salin("tpl-kemajuan");
      const soal = elemen.tp.flatMap(tp => tp.soal);
      const ids = soal.map(s => s.id);
      const kelas = kelasDari(soal);
      const materiKelas = `${elemen.nama}, ${namaKelas(kelas)}`;
      cari(baris, "isi", "nama").textContent = materiKelas;
      hiasiMateri(baris, elemen.kode);
      const batang = cari(baris, "isi", "batang");
      batang.setAttribute("aria-label", `Kemajuan ${materiKelas}`);
      batang.max = ids.length;
      const lencana = kelas.map(k => ({ ids: soal.filter(s => s.kelas === k).map(s => s.id), deret: buatDeretLencana(namaKelas([k])) }));
      cari(baris, "wadah", "lencana").append(...lencana.map(l => l.deret.unsur));
      materi.push({ ids, batang, lencana, keterangan: cari(baris, "isi", "keterangan") });
      daftar.append(baris);
    }
  }
  function perbarui() {
    for (const { ids, batang, lencana, keterangan } of materi) {
      const { benar, salah } = simpanan.ringkas(ids);
      const k = benar + salah;
      const teks = k === 0 ? "Belum dikerjakan" : `${k} dari ${ids.length} sudah dikerjakan, ${benar} benar`;
      if (keterangan.textContent !== teks) keterangan.textContent = teks;
      if (batang.value !== k) batang.value = k;
      for (const l of lencana) l.deret.perbarui(simpanan.ringkas(l.ids));
    }
  }

  const hapus = cari(unsur, "aksi", "hapus");
  const batal = cari(unsur, "aksi", "batal");
  const ya = cari(unsur, "aksi", "ya-hapus");
  const dialog = cari(unsur, "isi", "dialog");
  const pesan = cari(unsur, "isi", "pesan-hapus");
  cari(unsur, "isi", "keterangan-hapus").textContent = `Semua catatan latihan ${nama} di perangkat ini akan hilang, termasuk lencana dan laporan untuk orang tua. Catatan ${lain} tidak ikut terhapus.`;
  hapus.textContent = `Hapus kemajuan ${nama}`;
  dialog.setAttribute("aria-label", `Hapus kemajuan ${nama}?`);
  cari(unsur, "isi", "judul-dialog").textContent = `Hapus kemajuan ${nama}?`;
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
    const kemajuanTerhapus = simpanan.hapusSemua(mapel);
    const percobaanTerhapus = percobaan.hapusSemua(mapel);
    const berhasil = kemajuanTerhapus && percobaanTerhapus;
    tutup();
    pesan.textContent = berhasil
      ? `Kemajuan ${nama} sudah dihapus.`
      : `Kemajuan ${nama} belum dapat dihapus dari perangkat ini. Coba lagi.`;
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

  function selesai() {
    if (dihentikan) return;
    dihentikan = true;
    tutup(false);
    berhenti();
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
