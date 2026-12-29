import { salin, cari, isiTeks, namaKelas } from "./bantu.js";
import { tingkatLencana, buatPerayaan } from "./lencana.js";
import { buatGambar } from "./gambar.js";
import { buatJawaban } from "./jawaban.js";
import { buatHasil, buatCobaLagi } from "./hasil.js";
import { buatAlat } from "./alat.js";
import { nilaiJawaban } from "./nilai.js";
import { simpanUntukLuring } from "./luring.js";
import { duaCaraSah, buatCeklis } from "./ceklis.js";

function isiPendampingan(wadah, kode) {
  const panduan = salin("tpl-kode-pendampingan");
  const penjelasan = new Map([...panduan.querySelectorAll("dt")].map(dt =>
    [dt.textContent.trim(), dt.nextElementSibling.textContent.trim()]));
  for (const k of kode) {
    const li = document.createElement("li");
    li.textContent = `${k}: ${penjelasan.get(k)}`;
    wadah.append(li);
  }
}

export async function siapkan({ parameter, sinyal, pemuat, simpanan, percobaan }) {
  const { soal, tp, fase, elemen, nomor, jumlah, sebelumnya, berikutnya, sekelas } = await pemuat.ambilSoal(parameter.id);
  const indeks = await pemuat.ambilIndeks();
  if (sinyal.aborted) throw new DOMException("Halaman ditinggalkan.", "AbortError");
  simpanan.ingatTerakhir(soal.id);
  const unsur = salin("tpl-soal");
  const judul = `Soal ${nomor}, ${elemen.nama}`;
  cari(unsur, "isi", "posisi").textContent = `Soal ${nomor} dari ${jumlah}`;
  const batang = cari(unsur, "isi", "batang-posisi");
  batang.max = jumlah;
  batang.value = nomor;
  cari(unsur, "isi", "keterangan").textContent = `Kelas ${soal.kelas}, ${soal.kesulitan}`;
  for (const nama of ["konteks", "pertanyaan", "petunjuk"]) isiTeks(cari(unsur, "isi", nama), soal[nama]);
  isiTeks(cari(unsur, "isi", "panduan"), soal.panduan_orang_tua);
  isiTeks(cari(unsur, "isi", "tujuan"), soal.tujuan);
  // Tidak semua soal memerlukan penjelasan, dan data tersimpan yang lama belum memuatnya.
  if (soal.penjelasan_materi) isiTeks(cari(unsur, "isi", "penjelasan-materi"), soal.penjelasan_materi);
  else cari(unsur, "wadah", "penjelasan-materi").remove();
  isiPendampingan(cari(unsur, "wadah", "pendampingan"), soal.pendampingan);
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
  const gambar = [];
  if (soal.gambar) {
    const media = buatGambar(soal.gambar, { pemuat, sinyal });
    gambar.push(media);
    tempatMedia.append(media.unsur);
  }
  const dataGambar = [soal.gambar, ...soal.pilihan.map(p => p.gambar)].filter(Boolean);
  if (soal.gambar && soal.pilihan.some(p => p.gambar) && dataGambar.every(g => g.lebar === soal.gambar.lebar)) {
    unsur.dataset.gambarSetara = "";
    unsur.style.setProperty("--rasio-gambar-setara", String(Math.min(...dataGambar.map(g => g.lebar / g.tinggi))));
  }
  const mengirim = soal.alat?.mengirim_jawaban === true;
  const jawaban = mengirim ? null : buatJawaban(cari(unsur, "wadah", "jawaban"), soal, { pemuat, sinyal, idPertanyaan: pertanyaan.id });
  if (jawaban) gambar.push(...jawaban.gambar);
  const pesan = cari(unsur, "isi", "pesan");
  const tombol = cari(unsur, "aksi", "periksa");
  const wadahHasil = cari(unsur, "wadah", "hasil");
  const wadahCeklis = cari(unsur, "wadah", "ceklis");
  // Lencana dihitung per materi dan kelas, sama seperti di halaman Kemajuan.
  const idSekelas = indeks.fase.find(f => f.kode === fase).elemen.find(e => e.kode === elemen.kode)
    .tp.flatMap(t => t.soal).filter(s => s.kelas === soal.kelas).map(s => s.id);
  let sudahDinilai = false, ditinggalkan = false, banyakSalah = 0, hasil, pengatur, alat, ceklis;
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

  function ulang() {
    if (!sudahDinilai || ditinggalkan || sinyal.aborted) return;
    hasil?.selesai();
    hasil = undefined;
    ceklis?.selesai();
    ceklis = undefined;
    wadahCeklis.replaceChildren();
    wadahHasil.replaceChildren();
    hapusPesan();
    jawaban?.kosongkan();
    jawaban?.bukaKunci();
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

  function terimaJawaban(isi) {
    if (sudahDinilai || ditinggalkan || sinyal.aborted || !mengirim) return;
    if (soal.jawaban.jenis === "rubrik") {
      if (!duaCaraSah(isi)) {
        alat.gagalkan();
        console.error(soal.id);
      } else if (!ceklis) {
        ceklis = buatCeklis(soal, { nilai: daftar => {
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
    if (sudahDinilai || ditinggalkan || sinyal.aborted || !jawaban) return;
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
    soal.gambar, ...soal.pilihan.map(p => p.gambar), soal.alat, soal.gambar_pembahasan
  ].filter(Boolean).map(media => pemuat.alamatAset(media.berkas))];
  simpanUntukLuring([...new Set(alamatLuring)]);
  return { unsur, judul, selesai() {
    ditinggalkan = true;
    clearTimeout(pengatur);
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
