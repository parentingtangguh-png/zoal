import { salin, cari, isiTeks, isiBaris, namaKelas } from "./bantu.js";
import { tingkatLencana, buatPerayaan } from "./lencana.js";
import { buatGambar } from "./gambar.js";
import { buatJawaban } from "./jawaban.js";
import { buatHasil, buatCobaLagi, menyebutKunci } from "./hasil.js";
import { buatAlat } from "./alat.js";
import { nilaiJawaban } from "./nilai.js";
import { simpanUntukLuring } from "./luring.js";
import { buatSuara } from "./suara.js";
import { duaCaraSah, buatCeklis } from "./ceklis.js";
import { ingatMapel } from "./mapel.js";
import { pengaturanMapel } from "./pengaturan-mapel.js";
import { buatKetikan } from "./ketikan.js";

// Formulir laporan soal keliru (Google Form). Kosong berarti tombol lapor belum aktif.
// Isi dengan tautan pra-isi dari Google Form, dengan jawaban ISI_ID, ISI_VERSI, ISI_DATA,
// ISI_MAPEL, dan ISI_KELAS pada isian yang sesuai. Sesudah diubah, perbarui sidik js/soal.js di sw.js.
const FORMULIR_LAPOR = "https://docs.google.com/forms/d/e/1FAIpQLSfInz4yXXYTZwtJRWc_WrIjfoROkU1JXT9TKDWk037KXJzofg/viewform?usp=pp_url&entry.1565487831=ISI_ID";

// Hanya tautan Google Form yang dipakai. Jawaban penanda diganti data soal; nama dan jawaban anak tidak ikut.
function alamatLapor(isi) {
  let url;
  try { url = new URL(FORMULIR_LAPOR); } catch { return null; }
  if (url.protocol !== "https:" || url.hostname !== "docs.google.com" || !url.pathname.startsWith("/forms/")) return null;
  for (const [kunci, nilai] of [...url.searchParams]) {
    if (Object.hasOwn(isi, nilai)) url.searchParams.set(kunci, isi[nilai]);
  }
  return url.href;
}

function isiPendampingan(wadah, kode, templat) {
  const panduan = salin(templat);
  const penjelasan = new Map([...panduan.querySelectorAll("dt")].map(dt =>
    [dt.textContent.trim(), dt.nextElementSibling.textContent.trim()]));
  for (const k of kode) {
    const li = document.createElement("li");
    li.textContent = penjelasan.has(k) ? `${k}: ${penjelasan.get(k)}` : k;
    wadah.append(li);
  }
}

// Naskah hanya untuk orang tua: teksnya ada di halaman hanya selama panelnya terbuka.
function buatNaskah(teks, templat = "tpl-naskah") {
  const unsur = salin(templat);
  const tempat = cari(unsur, "isi", "naskah");
  function sesuaikan() { isiBaris(tempat, unsur.open ? teks : ""); }
  function tutup() {
    unsur.open = false;
    sesuaikan();
  }
  unsur.addEventListener("toggle", sesuaikan);
  return { unsur, tutup, selesai() {
    unsur.removeEventListener("toggle", sesuaikan);
    tutup();
  } };
}

function buatBacaan(teks) {
  const unsur = salin("tpl-bacaan");
  isiBaris(cari(unsur, "isi", "bacaan"), teks);
  return unsur;
}

// Satu gambar tampil langsung; beberapa gambar menjadi daftar bernomor menurut urutan data.
function susunGambar(media) {
  if (media.length < 2) return media.map(m => m.unsur);
  const daftar = salin("tpl-daftar-gambar");
  for (const [i, m] of media.entries()) {
    const butir = salin("tpl-butir-gambar");
    cari(butir, "isi", "nomor").textContent = `Gambar ${i + 1}`;
    butir.append(m.unsur);
    daftar.append(butir);
  }
  return [daftar];
}

export async function siapkan({ parameter, sinyal, pemuat, simpanan, percobaan }) {
  const { mapel, soal, tp, fase, elemen, nomor, jumlah, sebelumnya, berikutnya, sekelas } = await pemuat.ambilSoal(parameter.id);
  const indeks = await pemuat.ambilIndeks(mapel);
  if (sinyal.aborted) throw new DOMException("Halaman ditinggalkan.", "AbortError");
  // Beranda kembali ke mata pelajaran soal ini.
  ingatMapel(mapel);
  simpanan.ingatTerakhir(soal.id);
  const { tampilan } = pengaturanMapel(mapel);
  // Soal lisan dan tulis di kertas tidak punya isian: dikerjakan di luar layar, lalu dinilai orang tua.
  const lisan = soal.jawaban.jenis === "rubrik" && !soal.alat;
  const unsur = salin("tpl-soal");
  const judul = `Soal ${nomor}, ${elemen.nama}`;
  cari(unsur, "isi", "posisi").textContent = `Soal ${nomor} dari ${jumlah}`;
  const batang = cari(unsur, "isi", "batang-posisi");
  batang.max = jumlah;
  batang.value = nomor;
  cari(unsur, "isi", "keterangan").textContent = `Kelas ${soal.kelas}, ${soal.kesulitan}`;
  // Konteks yang dapat memberi petunjuk tidak dimasukkan ke halaman.
  if (!tampilan.konteks) cari(unsur, "isi", "konteks").remove();
  else isiTeks(cari(unsur, "isi", "konteks"), soal.konteks);
  for (const nama of ["pertanyaan", "petunjuk"]) isiTeks(cari(unsur, "isi", nama), soal[nama]);
  const naskah = soal.naskah ? buatNaskah(soal.naskah.teks, tampilan.templatNaskah) : null;
  if (soal.bacaan) cari(unsur, "isi", "petunjuk").after(buatBacaan(soal.bacaan.teks));
  const alamatSuara = pemuat.alamatSuara(mapel, soal);
  const suara = alamatSuara ? buatSuara(alamatSuara) : null;
  if (naskah) cari(unsur, "isi", "petunjuk").after(naskah.unsur);
  // Di luar panel naskah, supaya anak dapat mendengarkan tanpa melihat naskahnya.
  if (suara) cari(unsur, "isi", "petunjuk").after(suara.unsur);
  isiTeks(cari(unsur, "isi", "panduan"), soal.panduan_orang_tua);
  isiTeks(cari(unsur, "isi", "tujuan"), soal.tujuan);
  // Pada sebagian mata pelajaran, penjelasan dapat mengarah ke jawaban. Teksnya baru ada di halaman sesudah anak menjawab.
  let tempatPenjelasan;
  const penjelasanMenyebutKunci = tampilan.penjelasanSesudahMenjawab && Boolean(soal.penjelasan_materi) && menyebutKunci(soal, soal.penjelasan_materi);
  function tampilkanPenjelasan(boleh) {
    if (!tempatPenjelasan) return;
    if (boleh) isiTeks(tempatPenjelasan, soal.penjelasan_materi);
    else tempatPenjelasan.textContent = penjelasanMenyebutKunci
      ? "Penjelasan ini tampil sesudah anak menjawab dengan benar." : "Penjelasan ini tampil sesudah anak menjawab.";
  }
  // Tidak semua soal memerlukan penjelasan, dan data tersimpan yang lama belum memuatnya.
  if (soal.penjelasan_materi && !(tampilan.penjelasanSesudahMenjawab && /^\s*(?:Tidak ada\.?)?\s*$/.test(soal.penjelasan_materi))) {
    tempatPenjelasan = cari(unsur, "isi", "penjelasan-materi");
    tampilkanPenjelasan(!tampilan.penjelasanSesudahMenjawab);
  } else cari(unsur, "wadah", "penjelasan-materi").remove();
  isiPendampingan(cari(unsur, "wadah", "pendampingan"), soal.pendampingan, tampilan.templatPendampingan);
  // ID soal selalu tampil, supaya orang tua tetap dapat melapor lewat potret layar saat luring atau sebelum formulir tersedia.
  cari(unsur, "isi", "id-lapor").textContent = soal.id;
  const lapor = alamatLapor({ ISI_ID: soal.id, ISI_VERSI: String(soal.versi), ISI_DATA: indeks.versi_data, ISI_MAPEL: mapel, ISI_KELAS: soal.kelas });
  if (lapor) {
    cari(unsur, "aksi", "lapor").setAttribute("href", lapor);
    cari(unsur, "isi", "lapor-nonaktif").remove();
  } else cari(unsur, "isi", "lapor-aktif").remove();
  const kelas = simpanan.kelas();
  cari(unsur, "aksi", "kembali").setAttribute("href", `#/materi/${fase}/${elemen.kode}${kelas ? `?kelas=${encodeURIComponent(soal.kelas)}` : ""}`);
  // Sesudah kelas dipilih, tautan ini tidak boleh membawa anak ke soal kelas lain.
  const tetangga = kelas ? sekelas : { sebelumnya, berikutnya };
  for (const [nama, id] of [["sebelumnya", tetangga.sebelumnya], ["berikutnya", tetangga.berikutnya]]) {
    const tautan = cari(unsur, "aksi", nama);
    if (id === null) tautan.hidden = true;
    else tautan.setAttribute("href", `#/soal/${id}`);
  }

  const pertanyaan = cari(unsur, "isi", "pertanyaan");
  pertanyaan.id = "pertanyaan-soal";
  pertanyaan.tabIndex = -1;
  const form = cari(unsur, "aksi", "jawab");
  const tempatMedia = cari(unsur, "wadah", "media");
  // Menurut skema datanya, gambar berupa satu objek atau daftar.
  const gambarSoal = Array.isArray(soal.gambar) ? soal.gambar : [soal.gambar].filter(Boolean);
  const gambar = gambarSoal.map(data => buatGambar(data, { pemuat, sinyal }));
  tempatMedia.append(...susunGambar(gambar));
  const dataGambar = [...gambarSoal, ...soal.pilihan.map(p => p.gambar)].filter(Boolean);
  if (soal.gambar && !Array.isArray(soal.gambar) && soal.pilihan.some(p => p.gambar) && dataGambar.every(g => g.lebar === soal.gambar.lebar)) {
    unsur.dataset.gambarSetara = "";
    unsur.style.setProperty("--rasio-gambar-setara", String(Math.min(...dataGambar.map(g => g.lebar / g.tinggi))));
  }
  const mengirim = soal.alat?.mengirim_jawaban === true;
  const jawaban = mengirim || lisan ? null : buatJawaban(cari(unsur, "wadah", "jawaban"), soal, { pemuat, sinyal, idPertanyaan: pertanyaan.id });
  if (jawaban) gambar.push(...jawaban.gambar);
  const pesan = cari(unsur, "isi", "pesan");
  const tombol = cari(unsur, "aksi", "periksa");
  const wadahHasil = cari(unsur, "wadah", "hasil");
  const wadahCeklis = cari(unsur, "wadah", "ceklis");
  // Lencana dihitung per materi dan kelas, sama seperti di halaman Kemajuan.
  const idSekelas = indeks.fase.find(f => f.kode === fase).elemen.find(e => e.kode === elemen.kode)
    .tp.flatMap(t => t.soal).filter(s => s.kelas === soal.kelas).map(s => s.id);
  // Hanya soal tulis yang petunjuknya membolehkan mengetik. Di luar form supaya tetap terbaca saat orang tua menilai.
  const ketikan = lisan && /\bmengetiknya\b/.test(soal.petunjuk) ? buatKetikan(soal.id) : null;
  if (ketikan) form.before(ketikan.unsur);
  let sudahDinilai = false, ditinggalkan = false, banyakSalah = 0, hasil, pengatur, alat, ceklis;
  if (lisan) {
    cari(unsur, "wadah", "jawaban").append(salin(tampilan.petunjukRubrik?.[soal.bentuk] ?? "tpl-petunjuk-lisan"));
    tombol.textContent = "Sudah selesai";
  }
  if (soal.alat) {
    cari(unsur, "isi", "petunjuk").hidden = true;
    if (mengirim) form.hidden = true;
    alat = buatAlat(soal, { pemuat, sinyal, terimaJawaban });
    tempatMedia.append(alat.unsur);
  }

  function hapusPesan() {
    clearTimeout(pengatur);
    pesan.textContent = "";
    jawaban?.hapusTanda();
  }

  function beriPesan(teks) {
    clearTimeout(pengatur);
    if (pesan.textContent === teks) {
      pesan.textContent = "";
      // Perubahan terpisah memberi kawasan alert kesempatan membacakan pesan yang sama.
      pengatur = setTimeout(() => { if (!ditinggalkan && !sinyal.aborted) pesan.textContent = teks; }, 60);
    } else pesan.textContent = teks;
  }

  function lepasCeklis() {
    ceklis?.selesai();
    ceklis = undefined;
    wadahCeklis.replaceChildren();
    if (lisan) form.hidden = false;
  }

  // Menutup ceklis tanpa menilai: tidak ada percobaan yang dicatat.
  function batalMenilai() {
    if (sudahDinilai || ditinggalkan || sinyal.aborted) return;
    lepasCeklis();
    ketikan?.kunci(false);
    tombol.focus();
  }

  function ulang() {
    if (!sudahDinilai || ditinggalkan || sinyal.aborted) return;
    hasil?.selesai();
    hasil = undefined;
    lepasCeklis();
    naskah?.tutup();
    wadahHasil.replaceChildren();
    hapusPesan();
    jawaban?.kosongkan();
    if (penjelasanMenyebutKunci) tampilkanPenjelasan(false);
    jawaban?.bukaKunci();
    ketikan?.kunci(false);
    tombol.hidden = false;
    sudahDinilai = false;
    alat?.mulaiLagi();
    pertanyaan.focus();
  }

  function tampilkanHasil(penilaian) {
    if (sudahDinilai || ditinggalkan || sinyal.aborted) return;
    sudahDinilai = true;
    hapusPesan();
    const lencanaSebelum = tingkatLencana(simpanan.ringkas(idSekelas));
    simpanan.catat(soal.id, penilaian.hasil);
    const lencana = tingkatLencana(simpanan.ringkas(idSekelas));
    percobaan.catat(soal.id, penilaian.hasil);
    jawaban?.kunci();
    tombol.hidden = true;
    // Dibaca sesudah dicatat: benar berarti laporan baru dapat berubah besok.
    const habis = percobaan.habisHariIni(soal.id);
    if (penilaian.hasil === "salah") banyakSalah++;
    if (tampilan.penjelasanSesudahMenjawab && (penilaian.hasil === "benar" || !penjelasanMenyebutKunci)) tampilkanPenjelasan(true);
    hasil = penilaian.hasil === "benar"
      ? buatHasil(soal, { pemuat, sinyal, ulang, habis })
      : buatCobaLagi(soal, { ulang, habis, bantuan: habis || banyakSalah > 1 });
    if (penilaian.hasil === "benar" && lencana > lencanaSebelum) {
      hasil.unsur.querySelector("h2").after(buatPerayaan(lencana, `${elemen.nama}, ${namaKelas([soal.kelas])}`));
    }
    wadahHasil.replaceChildren(hasil.unsur);
    hasil.unsur.focus({ preventScroll: true });
    const gerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    hasil.unsur.scrollIntoView({ block: "start", behavior: gerak ? "auto" : "smooth" });
  }

  function bukaCeklis(batal) {
    if (ceklis) return;
    ceklis = buatCeklis(soal, { batal, nilai: daftar => {
      if (sudahDinilai || ditinggalkan || sinyal.aborted) return;
      const penilaian = nilaiJawaban(soal, daftar);
      if (penilaian.hasil === "belum") ceklis.beriPesan(penilaian.pesan, penilaian.bagian);
      else if (penilaian.hasil === "tidak-sah") {
        ceklis.beriPesan("Jawaban tidak dapat dinilai. Muat ulang halaman ini.");
        console.error(soal.id);
      } else {
        ceklis.kunci();
        tampilkanHasil(penilaian);
      }
    } });
    wadahCeklis.append(ceklis.unsur);
    ceklis.unsur.focus({ preventScroll: true });
    const gerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ceklis.unsur.scrollIntoView({ block: "start", behavior: gerak ? "auto" : "smooth" });
  }

  function terimaJawaban(isi) {
    if (sudahDinilai || ditinggalkan || sinyal.aborted || !mengirim) return;
    if (soal.jawaban.jenis === "rubrik") {
      if (!duaCaraSah(isi)) {
        alat.gagalkan();
        console.error(soal.id);
      } else if (!ceklis) {
        bukaCeklis();
      }
      return;
    }
    const penilaian = nilaiJawaban(soal, isi);
    if (penilaian.hasil === "benar" || penilaian.hasil === "salah") tampilkanHasil(penilaian);
    else {
      alat.gagalkan();
      console.error(soal.id);
    }
  }

  function periksa(peristiwa) {
    peristiwa.preventDefault();
    if (sudahDinilai || ditinggalkan || sinyal.aborted || (!jawaban && !lisan)) return;
    if (alat?.keadaan() === "gagal") {
      beriPesan("Muat ulang alatnya dahulu. Jawaban belum dinilai.");
      return;
    }
    if (alat?.keadaan() === "dimuat") {
      beriPesan("Tunggu sampai alatnya tampil.");
      return;
    }
    if (gambar.some(g => g.keadaan() === "gagal")) {
      beriPesan("Muat ulang gambarnya dahulu. Jawaban belum dinilai.");
      return;
    }
    if (gambar.some(g => g.keadaan() === "dimuat")) {
      beriPesan("Tunggu sampai gambarnya tampil.");
      return;
    }
    if (lisan) {
      hapusPesan();
      ketikan?.kunci(true);
      bukaCeklis(batalMenilai);
      form.hidden = true;
      return;
    }
    const penilaian = nilaiJawaban(soal, jawaban.baca());
    if (penilaian.hasil === "belum") {
      beriPesan(penilaian.pesan);
      jawaban.tandai(penilaian.bagian);
      return;
    }
    if (penilaian.hasil === "tidak-sah") {
      beriPesan("Jawaban tidak dapat dinilai. Muat ulang halaman ini.");
      console.error(soal.id);
      return;
    }
    tampilkanHasil(penilaian);
  }

  function berubah(peristiwa) {
    if (peristiwa.target.matches("input") && !sudahDinilai) hapusPesan();
  }
  form.addEventListener("submit", periksa);
  form.addEventListener("input", berubah);
  form.addEventListener("change", berubah);
  const alamatLuring = [pemuat.alamatTp(tp.id), ...[
    ...gambarSoal, ...soal.pilihan.map(p => p.gambar), soal.alat, soal.gambar_pembahasan
  ].filter(Boolean).map(media => pemuat.alamatAset(media.berkas))];
  if (alamatSuara) alamatLuring.push(alamatSuara);
  simpanUntukLuring([...new Set(alamatLuring)]);
  return { unsur, judul, selesai() {
    ditinggalkan = true;
    clearTimeout(pengatur);
    naskah?.selesai();
    suara?.selesai();
    ketikan?.selesai();
    form.removeEventListener("submit", periksa);
    form.removeEventListener("input", berubah);
    form.removeEventListener("change", berubah);
    gambar.forEach(g => g.selesai());
    jawaban?.selesai();
    alat?.selesai();
    hasil?.selesai();
    ceklis?.selesai();
  } };
}
