import { salin, cari, kelasDari, namaKelas, hiasiMateri } from "./bantu.js";
import { buatBagianMapel } from "./mapel.js";

export async function siapkan({ sinyal, pemuat, simpanan }) {
  const unsur = salin("tpl-beranda");
  const bagian = await buatBagianMapel({ sinyal, pemuat, buatIsi: pilihan => buatIsi({ ...pilihan, simpanan }) });
  cari(unsur, "wadah", "mapel").replaceWith(bagian.unsur);
  return { unsur, judul: "Pilih latihan", selesai: bagian.selesai };
}

function buatIsi({ mapel, indeks, simpanan }) {
  const unsur = salin("tpl-beranda-isi");
  const wadahKelas = cari(unsur, "wadah", "kelas");
  const radio = [...wadahKelas.querySelectorAll('input[type="radio"][name="kelas"]')];
  const wadah = cari(unsur, "wadah", "fase");
  const lanjut = cari(unsur, "aksi", "lanjut");
  const semuaId = new Set();
  const materi = [];
  const kelompok = [];
  const kelasAda = new Set(kelasDari(indeks.fase.flatMap(f => f.elemen.flatMap(e => e.tp.flatMap(t => t.soal)))));
  for (const r of radio) if (r.value && !kelasAda.has(r.value)) { r.parentElement.hidden = true; r.disabled = true; }

  for (const fase of indeks.fase) {
    const bagian = salin("tpl-fase");
    const judul = cari(bagian, "isi", "kelas");
    const daftar = cari(bagian, "wadah", "elemen");
    const kelas = kelasDari(fase.elemen.flatMap(e => e.tp.flatMap(t => t.soal)));
    kelompok.push({ bagian, judul, kelas });
    wadah.append(bagian);
    for (const elemen of fase.elemen) {
      const kartu = salin("tpl-elemen");
      const soal = elemen.tp.flatMap(tp => tp.soal);
      for (const butir of soal) semuaId.add(butir.id);
      cari(kartu, "isi", "nama").textContent = elemen.nama;
      hiasiMateri(cari(kartu, "aksi", "buka"), elemen.kode);
      const batang = cari(kartu, "isi", "batang");
      batang.setAttribute("aria-label", `Kemajuan ${elemen.nama}, ${namaKelas(kelasDari(soal))}`);
      materi.push({
        kartu, soal, batang, alamat: `#/materi/${fase.kode}/${elemen.kode}`,
        jumlah: cari(kartu, "isi", "jumlah"), kemajuan: cari(kartu, "isi", "kemajuan"),
        tautan: cari(kartu, "aksi", "buka")
      });
      daftar.append(kartu);
    }
  }

  function teks(unsur, nilai) {
    if (unsur.textContent !== nilai) unsur.textContent = nilai;
  }

  function perbarui() {
    const ingatan = simpanan.kelas();
    const kelas = radio.some(pilihan => !pilihan.disabled && pilihan.value === ingatan) ? ingatan : "";
    for (const g of kelompok) {
      g.bagian.hidden = !!kelas && !g.kelas.includes(kelas);
      // Kelas yang dipilih sudah terlihat pada tombolnya.
      g.judul.hidden = !!kelas;
      teks(g.judul, namaKelas(g.kelas));
    }
    for (const pilihan of radio) {
      const terpilih = pilihan.value === kelas;
      if (pilihan.checked !== terpilih) pilihan.checked = terpilih;
    }
    for (const m of materi) {
      const ids = m.soal.filter(soal => !kelas || soal.kelas === kelas).map(soal => soal.id);
      const n = ids.length;
      if (m.kartu.hidden !== (n === 0)) m.kartu.hidden = n === 0;
      if (!n) continue;
      const { benar, salah } = simpanan.ringkas(ids);
      const k = benar + salah;
      teks(m.jumlah, `${n} soal`);
      teks(m.kemajuan, k === 0 ? "Belum dikerjakan" : `${k} dari ${n} sudah dikerjakan, ${benar} benar`);
      if (m.batang.max !== n) m.batang.max = n;
      if (m.batang.value !== k) m.batang.value = k;
      const alamat = m.alamat + (kelas ? `?kelas=${encodeURIComponent(kelas)}` : "");
      if (m.tautan.getAttribute("href") !== alamat) m.tautan.setAttribute("href", alamat);
    }
    const id = simpanan.soalTerakhir(mapel);
    const ada = semuaId.has(id);
    if (lanjut.hidden === ada) lanjut.hidden = !ada;
    if (ada) {
      const alamat = `#/soal/${id}`;
      if (lanjut.getAttribute("href") !== alamat) lanjut.setAttribute("href", alamat);
    } else if (lanjut.hasAttribute("href")) lanjut.removeAttribute("href");
  }

  function pilih(peristiwa) {
    const pilihan = peristiwa.target;
    if (!radio.includes(pilihan) || !pilihan.checked) return;
    simpanan.ingatKelas(pilihan.value);
    perbarui();
  }

  perbarui();
  const berhenti = simpanan.pantau(perbarui);
  wadahKelas.addEventListener("change", pilih);
  return { unsur, selesai() {
    berhenti();
    wadahKelas.removeEventListener("change", pilih);
  } };
}
