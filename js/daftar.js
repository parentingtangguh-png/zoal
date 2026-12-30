import { GalatData, urutkanSoal } from "./data.js";
import { salin, cari, isiTeks, kelasDari, namaKelas, hiasiMateri } from "./bantu.js";
import { mapelDariElemen, ingatMapel } from "./mapel.js";

const TEKS_STATUS = { belum: "Belum dikerjakan", benar: "Benar", salah: "Belum tepat" };
const NAMA_SARINGAN = ["kesulitan", "status"];
const PENANDA_BUKA = "zoalTpTerbuka";

export async function siapkan({ parameter, saringan, sinyal, pemuat, simpanan, percobaan }) {
  const mapel = mapelDariElemen(parameter.elemen);
  if (!mapel) throw new GalatData("tidak-ada");
  const indeks = await pemuat.ambilIndeks(mapel);
  if (sinyal.aborted) throw new DOMException("Halaman ditinggalkan.", "AbortError");
  const fase = indeks.fase.find(f => f.kode === parameter.fase);
  const elemen = fase?.elemen.find(e => e.kode === parameter.elemen);
  if (!elemen) throw new GalatData("tidak-ada");
  // "Semua materi" kembali ke mata pelajaran daftar ini.
  ingatMapel(mapel);
  const unsur = salin("tpl-daftar");
  const kelasMateri = kelasDari(elemen.tp.flatMap(t => t.soal));
  // Kelas dipilih di Beranda dan dibawa oleh alamat; nilai yang tidak dikenal diabaikan.
  const kelas = kelasMateri.includes(saringan.get("kelas")) ? saringan.get("kelas") : "";
  const labelKelas = namaKelas(kelas ? [kelas] : kelasMateri);
  const namaMateri = `${elemen.nama}, ${labelKelas}`;
  cari(unsur, "isi", "kelas-materi").textContent = labelKelas;
  cari(unsur, "isi", "nama").textContent = elemen.nama;
  hiasiMateri(cari(unsur, "wadah", "kepala-materi"), elemen.kode);
  const jumlah = cari(unsur, "isi", "jumlah");
  const kosong = cari(unsur, "isi", "kosong");
  const lompat = cari(unsur, "aksi", "lompat");
  const tuntas = cari(unsur, "isi", "tuntas");
  const wadah = cari(unsur, "wadah", "tp");
  const form = unsur.querySelector("form");
  const pilihan = new Map();
  for (const nama of NAMA_SARINGAN) {
    const pilih = cari(unsur, "aksi", nama);
    const nilai = saringan.get(nama) ?? "";
    pilih.value = [...pilih.options].some(opsi => opsi.value === nilai) ? nilai : "";
    pilihan.set(nama, pilih);
  }

  const kelompok = [];
  for (const tp of elemen.tp) {
    const bagian = salin("tpl-tp");
    isiTeks(cari(bagian, "isi", "rumusan"), tp.rumusan);
    const wadahSoal = cari(bagian, "wadah", "soal");
    const butir = [];
    for (const { soal, nomor } of urutkanSoal(tp.soal)) {
      const kartu = salin("tpl-butir");
      cari(kartu, "isi", "nomor").textContent = `Soal ${nomor}`;
      // Kelas sudah tertulis di bawah judul halaman apabila hanya satu.
      cari(kartu, "isi", "keterangan").textContent = kelas ? soal.kesulitan : `Kelas ${soal.kelas}, ${soal.kesulitan}`;
      cari(kartu, "aksi", "buka").setAttribute("href", `#/soal/${soal.id}`);
      butir.push({ soal, kartu, penanda: cari(kartu, "isi", "status") });
      wadahSoal.append(kartu);
    }
    kelompok.push({ id: tp.id, bagian, butir, ringkasan: cari(bagian, "isi", "ringkasan") });
    wadah.append(bagian);
  }

  function teks(sasaran, nilai) {
    if (sasaran.textContent !== nilai) sasaran.textContent = nilai;
  }

  const milikKelas = soal => !kelas || soal.kelas === kelas;

  // Soal pertama yang belum dikerjakan, lalu yang belum tepat dan masih dihitung hari ini.
  function cariBerikutnya() {
    const kesulitan = pilihan.get("kesulitan").value;
    const semua = kelompok.flatMap(({ butir }) => butir.map(b => b.soal))
      .filter(soal => milikKelas(soal) && (!kesulitan || soal.kesulitan === kesulitan));
    const salah = semua.filter(soal => simpanan.status(soal.id) === "salah");
    return {
      mulai: semua.every(soal => simpanan.status(soal.id) === "belum"),
      belum: semua.find(soal => simpanan.status(soal.id) === "belum"),
      ulangi: salah.find(soal => !percobaan.habisHariIni(soal.id)),
      menunggu: salah.length > 0, ada: semua.length > 0
    };
  }

  function perbaruiLompat() {
    const { mulai, belum, ulangi, menunggu, ada } = cariBerikutnya();
    const tujuan = belum ?? ulangi;
    lompat.hidden = !tujuan;
    if (tujuan) {
      teks(lompat, mulai ? "Mulai dari soal pertama" : belum ? "Buka soal yang belum dikerjakan" : "Coba lagi soal yang belum tepat");
      const alamat = `#/soal/${tujuan.id}`;
      if (lompat.getAttribute("href") !== alamat) lompat.setAttribute("href", alamat);
    }
    tuntas.hidden = !!tujuan || !ada;
    if (!tuntas.hidden) {
      tuntas.dataset.status = menunggu ? "besok" : "benar";
      teks(tuntas, menunggu ? "Semua soal sudah dikerjakan. Yang belum tepat dapat dicoba lagi besok." : "Hebat, semua soal di sini sudah benar.");
    }
  }

  function perbarui() {
    const kesulitan = pilihan.get("kesulitan").value;
    const status = pilihan.get("status").value;
    let m = 0, n = 0;
    for (const { bagian, butir, ringkasan } of kelompok) {
      let tampil = 0, banyak = 0, benar = 0, salah = 0;
      for (const { soal, kartu, penanda } of butir) {
        const keadaan = simpanan.status(soal.id);
        if (penanda.dataset.status !== keadaan) {
          penanda.dataset.status = keadaan;
          penanda.textContent = TEKS_STATUS[keadaan];
        }
        const sekelas = milikKelas(soal);
        if (sekelas) {
          banyak++;
          if (keadaan === "benar") benar++;
          else if (keadaan === "salah") salah++;
        }
        const cocok = sekelas &&
          (!kesulitan || soal.kesulitan === kesulitan) && (!status || keadaan === status);
        if (kartu.hidden === cocok) kartu.hidden = !cocok;
        if (cocok) tampil++;
      }
      if (bagian.hidden !== (tampil === 0)) bagian.hidden = tampil === 0;
      const dikerjakan = benar + salah;
      const saring = kesulitan || status ? `. ${tampil} soal sesuai saringan` : "";
      bagian.toggleAttribute("data-selesai", banyak > 0 && benar === banyak);
      teks(ringkasan, (benar === banyak ? `Selesai, ${banyak} soal benar semua`
        : dikerjakan ? `${dikerjakan} dari ${banyak} soal sudah dikerjakan, ${benar} benar`
          : `${banyak} soal, belum dikerjakan`) + saring);
      m += tampil;
      n += banyak;
    }
    perbaruiLompat();
    teks(jumlah, `Menampilkan ${m} dari ${n} soal.`);
    if (kosong.hidden !== (m !== 0)) kosong.hidden = m !== 0;
  }

  function ubah(peristiwa) {
    if (![...pilihan.values()].includes(peristiwa.target)) return;
    const baru = new URLSearchParams();
    if (kelas) baru.set("kelas", kelas);
    for (const [nama, pilih] of pilihan) if (pilih.value) baru.set(nama, pilih.value);
    const kueri = baru.toString();
    const alamat = `#/materi/${fase.kode}/${elemen.kode}${kueri ? `?${kueri}` : ""}`;
    // Pertahankan penanda riwayat pengatur alamat.
    history.replaceState(history.state, "", alamat);
    perbarui();
    bukaYangTampil();
  }

  // Hasil saringan tidak boleh tersembunyi seluruhnya di kelompok yang tertutup.
  function bukaYangTampil() {
    const tampil = kelompok.filter(k => !k.bagian.hidden);
    if (tampil.length && !tampil.some(k => k.bagian.open)) tampil[0].bagian.open = true;
  }

  function bukaAwal() {
    // Tombol kembali peramban memulihkan kelompok yang tadi terbuka.
    const ingatan = history.state?.[PENANDA_BUKA];
    if (Array.isArray(ingatan)) {
      for (const k of kelompok) k.bagian.open = ingatan.includes(k.id);
      return;
    }
    const berisi = id => kelompok.find(k => k.butir.some(b => b.soal.id === id && milikKelas(b.soal)));
    const { belum, ulangi } = cariBerikutnya();
    const terakhir = berisi(simpanan.soalTerakhir(mapel));
    const belumSelesai = terakhir && !terakhir.bagian.hasAttribute("data-selesai");
    const pilihanAwal = belumSelesai ? terakhir : berisi((belum ?? ulangi)?.id);
    if (pilihanAwal) pilihanAwal.bagian.open = true;
    if (pilihan.get("kesulitan").value || pilihan.get("status").value) bukaYangTampil();
  }

  function ingatBuka() {
    if (sinyal.aborted || !unsur.isConnected) return;
    const buka = kelompok.filter(k => k.bagian.open).map(k => k.id);
    try { history.replaceState({ ...history.state, [PENANDA_BUKA]: buka }, ""); } catch {}
  }

  function terlihatLagi() {
    if (document.visibilityState === "visible") perbarui();
  }

  function cegahKirim(peristiwa) { peristiwa.preventDefault(); }
  perbarui();
  bukaAwal();
  const berhenti = simpanan.pantau(perbarui);
  const berhentiPercobaan = percobaan.pantau(perbarui);
  // Peristiwa toggle tidak menggelembung, jadi ditangkap pada wadahnya.
  wadah.addEventListener("toggle", ingatBuka, true);
  document.addEventListener("visibilitychange", terlihatLagi);
  form.addEventListener("change", ubah);
  form.addEventListener("submit", cegahKirim);
  return { unsur, judul: namaMateri, selesai() {
    berhenti();
    berhentiPercobaan();
    wadah.removeEventListener("toggle", ingatBuka, true);
    document.removeEventListener("visibilitychange", terlihatLagi);
    form.removeEventListener("change", ubah);
    form.removeEventListener("submit", cegahKirim);
  } };
}
