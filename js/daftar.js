import { GalatData } from "./data.js";
import { salin, cari, isiTeks, kelasDari, namaKelas } from "./bantu.js";

const TEKS_STATUS = { belum: "Belum dikerjakan", benar: "Benar", salah: "Belum tepat" };
const NAMA_SARINGAN = ["kelas", "kesulitan", "status"];

export async function siapkan({ parameter, saringan, sinyal, pemuat, simpanan }) {
  const indeks = await pemuat.ambilIndeks();
  if (sinyal.aborted) throw new DOMException("Halaman ditinggalkan.", "AbortError");
  const fase = indeks.fase.find(f => f.kode === parameter.fase);
  const elemen = fase?.elemen.find(e => e.kode === parameter.elemen);
  if (!elemen) throw new GalatData("tidak-ada");
  const unsur = salin("tpl-daftar");
  const kelasMateri = kelasDari(elemen.tp.flatMap(t => t.soal));
  const namaMateri = `${elemen.nama}, ${namaKelas(kelasMateri)}`;
  const labelKelas = cari(unsur, "isi", "kelas-materi");
  for (const opsi of [...cari(unsur, "aksi", "kelas").options]) {
    if (opsi.value && !kelasMateri.includes(opsi.value)) opsi.remove();
  }
  cari(unsur, "isi", "nama").textContent = elemen.nama;
  const jumlah = cari(unsur, "isi", "jumlah");
  const kosong = cari(unsur, "isi", "kosong");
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
    for (const [i, soal] of tp.soal.entries()) {
      const kartu = salin("tpl-butir");
      cari(kartu, "isi", "nomor").textContent = `Soal ${i + 1}`;
      cari(kartu, "isi", "keterangan").textContent = `Kelas ${soal.kelas}, ${soal.kesulitan}`;
      cari(kartu, "aksi", "buka").setAttribute("href", `#/soal/${soal.id}`);
      butir.push({ soal, kartu, penanda: cari(kartu, "isi", "status") });
      wadahSoal.append(kartu);
    }
    kelompok.push({ bagian, butir });
    wadah.append(bagian);
  }

  function perbarui() {
    const kelas = pilihan.get("kelas").value;
    const kesulitan = pilihan.get("kesulitan").value;
    const status = pilihan.get("status").value;
    let m = 0, n = 0;
    for (const { bagian, butir } of kelompok) {
      let tampil = 0;
      for (const { soal, kartu, penanda } of butir) {
        const keadaan = simpanan.status(soal.id);
        if (penanda.dataset.status !== keadaan) {
          penanda.dataset.status = keadaan;
          penanda.textContent = TEKS_STATUS[keadaan];
        }
        const sekelas = !kelas || soal.kelas === kelas;
        if (sekelas) n++;
        const cocok = sekelas &&
          (!kesulitan || soal.kesulitan === kesulitan) && (!status || keadaan === status);
        if (kartu.hidden === cocok) kartu.hidden = !cocok;
        if (cocok) tampil++;
      }
      if (bagian.hidden !== (tampil === 0)) bagian.hidden = tampil === 0;
      m += tampil;
    }
    const label = namaKelas(kelas ? [kelas] : kelasMateri);
    if (labelKelas.textContent !== label) labelKelas.textContent = label;
    const teks = `Menampilkan ${m} dari ${n} soal.`;
    if (jumlah.textContent !== teks) jumlah.textContent = teks;
    if (kosong.hidden !== (m !== 0)) kosong.hidden = m !== 0;
  }

  function ubah(peristiwa) {
    if (![...pilihan.values()].includes(peristiwa.target)) return;
    const baru = new URLSearchParams();
    for (const [nama, pilih] of pilihan) if (pilih.value) baru.set(nama, pilih.value);
    const kueri = baru.toString();
    const alamat = `#/materi/${fase.kode}/${elemen.kode}${kueri ? `?${kueri}` : ""}`;
    // Pertahankan penanda riwayat pengatur alamat.
    history.replaceState(history.state, "", alamat);
    if (peristiwa.target === pilihan.get("kelas")) simpanan.ingatKelas(peristiwa.target.value);
    perbarui();
  }

  function cegahKirim(peristiwa) { peristiwa.preventDefault(); }
  perbarui();
  const berhenti = simpanan.pantau(perbarui);
  form.addEventListener("change", ubah);
  form.addEventListener("submit", cegahKirim);
  return { unsur, judul: namaMateri, selesai() {
    berhenti();
    form.removeEventListener("change", ubah);
    form.removeEventListener("submit", cegahKirim);
  } };
}
