import { salin, cari, isiTeks } from "./bantu.js";
import { urutkanSoal } from "./data.js";

const KELAS = ["I", "II", "III", "IV", "V", "VI"];
const PESAN_TIDAK_TERSEDIA = "Laporan belum tersedia. Muat ulang halaman ini saat terhubung ke internet.";
const STATUS = {
  "menguasai": "Sudah menguasai",
  "sedang-belajar": "Sedang belajar",
  "perlu-dibantu": "Perlu dibantu",
  "baru-dimulai": "Baru dimulai",
  "belum-dimulai": "Belum dimulai"
};

// Hanya untuk sesi halaman, bukan penyimpanan perangkat. Setiap mata pelajaran punya ingatan sendiri.
const ingatan = new Map();

// Matematika memakai templat yang sudah ada; mata pelajaran lain diberi kode di belakangnya.
function salinKodePendampingan(mapel) {
  return salin("tpl-kode-pendampingan" + (mapel === "MTK" ? "" : "-" + mapel));
}

export function nilaiKemampuan({ jumlah, dikerjakan, benar }) {
  if (!dikerjakan) return "belum-dimulai";
  // Kemampuan yang soalnya kurang dari tiga dinilai setelah semua soalnya dikerjakan.
  if (dikerjakan < Math.min(3, jumlah)) return "baru-dimulai";
  if (benar === jumlah) return "menguasai";
  if (2 * benar < dikerjakan) return "perlu-dibantu";
  return "sedang-belajar";
}

export function laporanTidakTersedia(mapel = "MTK") {
  // Tetap dapat ditampilkan apabila templat laporan bermasalah.
  const unsur = document.createElement("section");
  unsur.className = "laporan";
  const judul = document.createElement("h2");
  judul.textContent = "Kemampuan anak";
  const pengantar = document.createElement("p");
  pengantar.textContent = "Laporan ini dibuat dari latihan di situs ini, bukan nilai rapor atau hasil tes resmi.";
  const pesan = document.createElement("p");
  pesan.textContent = PESAN_TIDAK_TERSEDIA;
  unsur.append(judul, pengantar);
  // Penjelasan kode tetap berguna walaupun laporannya tidak ada.
  try { unsur.append(salinKodePendampingan(mapel)); } catch { /* Pesan tetap tampil. */ }
  unsur.append(pesan);
  return unsur;
}

// Yang tampil dahulu: semua yang sudah dikerjakan tetapi belum dikuasai.
// Kemampuan yang punya jawaban salah tidak pernah berstatus menguasai, jadi selalu terlihat.
function perluPerhatian({ status }) {
  return status !== "menguasai" && status !== "belum-dimulai";
}

const idKemampuan = id => id.replace(/^SOAL-/, "IND-").slice(0, -3);

function kelompokTp(tp, kelas) {
  const soalPerKemampuan = new Map();
  // Nomor sama dengan nomor pada daftar soal dan halaman soal.
  for (const { soal, nomor } of urutkanSoal(tp.soal)) {
    if (soal.kelas !== kelas) continue;
    const id = idKemampuan(soal.id);
    if (!soalPerKemampuan.has(id)) soalPerKemampuan.set(id, []);
    soalPerKemampuan.get(id).push({ id: soal.id, nomor });
  }
  const kemampuan = tp.indikator.filter(ind => soalPerKemampuan.has(ind.id)).map(ind => ({
    id: ind.id, rumusan: ind.rumusan, soal: soalPerKemampuan.get(ind.id), rincian: null
  }));
  return { rumusan: tp.rumusan, kemampuan };
}

function bacaKemampuan(soal, percobaan) {
  const belum = [], salah = [], menunggu = [];
  let benar = 0;
  for (const butir of soal) {
    const hasil = percobaan.hasil(butir.id);
    if (hasil === "benar") benar++;
    else if (hasil === "salah") {
      salah.push(butir);
      // Sudah dua kali salah hari ini: baru dapat mengubah laporan besok.
      if (percobaan.habisHariIni(butir.id)) menunggu.push(butir);
    }
    else belum.push(butir);
  }
  const jumlah = soal.length, dikerjakan = jumlah - belum.length;
  return { jumlah, dikerjakan, benar, status: nilaiKemampuan({ jumlah, dikerjakan, benar }),
    berikutnya: (belum[0] ?? salah.find(butir => !menunggu.includes(butir)))?.id,
    belum, salah, menunggu };
}

// "soal 3", "soal 3 dan 5", atau "soal 1, 3, dan 5".
function sebutSoal(butir) {
  const n = butir.map(b => b.nomor);
  if (n.length < 3) return "soal " + n.join(" dan ");
  return "soal " + n.slice(0, -1).join(", ") + ", dan " + n[n.length - 1];
}

function tampilkan(unsur, nilai) {
  teks(unsur, nilai);
  unsur.hidden = nilai === "";
}

function teks(unsur, nilai) {
  if (unsur.textContent !== nilai) unsur.textContent = nilai;
}

export function buatLaporan({ mapel = "MTK", indeks, simpanan, percobaan, sinyal }) {
  const fase = indeks.fase;
  const semuaTp = fase.flatMap(f => f.elemen.flatMap(e => e.tp));
  if (semuaTp.some(tp => !Array.isArray(tp.indikator))) {
    return { unsur: laporanTidakTersedia(mapel), selesai() {} };
  }
  const semuaKelas = new Set(semuaTp.flatMap(tp => tp.soal.map(soal => soal.kelas)));
  const kelasTersedia = KELAS.filter(k => semuaKelas.has(k));
  const disimpan = simpanan.kelas();
  let kelas = kelasTersedia.includes(disimpan) ? disimpan : kelasTersedia[0];
  const unsur = salin("tpl-laporan");
  cari(unsur, "wadah", "kode-pendampingan").replaceWith(salinKodePendampingan(mapel));
  const peringatan = cari(unsur, "isi", "peringatan-laporan");
  const sisa = cari(unsur, "isi", "sisa-laporan");
  const wadahKelas = cari(unsur, "wadah", "kelas-laporan");
  const wadahElemen = cari(unsur, "wadah", "elemen-laporan");
  const radio = [];
  let materi = [], berhenti, dihentikan = false;

  function lepasElemen() {
    for (const m of materi) {
      m.bagian.removeEventListener("toggle", m.toggle);
      m.saklar.removeEventListener("change", m.ubahSaklar);
    }
  }

  function ingatElemen() {
    ingatan.set(mapel, {
      kelas, terbuka: new Set(materi.filter(m => m.bagian.open).map(m => m.kode)),
      semua: new Set(materi.filter(m => m.saklar.checked).map(m => m.kode))
    });
  }

  function selesai() {
    if (dihentikan) return;
    dihentikan = true;
    ingatElemen();
    lepasElemen();
    wadahKelas.removeEventListener("change", pilih);
    document.removeEventListener("visibilitychange", terlihat);
    sinyal.removeEventListener("abort", selesai);
    berhenti?.();
  }

  function gagal(galat) {
    selesai();
    console.error(galat);
    unsur.replaceChildren(...laporanTidakTersedia(mapel).childNodes);
  }

  function buatRincian(m) {
    if (m.dibuat) return;
    for (const tp of m.tp) {
      const bagian = salin("tpl-laporan-tp");
      isiTeks(cari(bagian, "isi", "rumusan-tp"), tp.rumusan);
      const daftar = cari(bagian, "wadah", "kemampuan");
      for (const kemampuan of tp.kemampuan) {
        const baris = salin("tpl-laporan-kemampuan");
        const rumusan = cari(baris, "isi", "rumusan-kemampuan");
        const status = cari(baris, "isi", "status-kemampuan");
        const hitungan = cari(baris, "isi", "hitungan");
        const tautan = cari(baris, "aksi", "berikutnya");
        const besok = cari(baris, "isi", "coba-besok");
        isiTeks(rumusan, kemampuan.rumusan);
        rumusan.id = "laporan-" + kemampuan.id;
        tautan.id = "lanjut-" + kemampuan.id;
        tautan.setAttribute("aria-labelledby", tautan.id + " " + rumusan.id);
        kemampuan.rincian = { baris, bagian, status, hitungan, tautan, besok,
          salah: cari(baris, "isi", "soal-salah"), belum: cari(baris, "isi", "soal-belum") };
        daftar.append(baris);
      }
      m.rincian.append(bagian);
    }
    m.dibuat = true;
  }

  function perbaruiRincian(rincian, nilai) {
    const { status, hitungan, tautan, besok, salah, belum } = rincian;
    if (status.dataset.status !== nilai.status) status.dataset.status = nilai.status;
    teks(status, STATUS[nilai.status]);
    teks(hitungan, nilai.benar + " dari " + nilai.jumlah + " soal benar" +
      (nilai.salah.length ? ", " + nilai.salah.length + " salah" : "") +
      (nilai.belum.length ? ", " + nilai.belum.length + " belum dikerjakan" : ""));
    tampilkan(salah, nilai.salah.length ? "Jawabannya salah: " + sebutSoal(nilai.salah) + "." : "");
    tampilkan(belum, nilai.belum.length ? "Belum dikerjakan: " + sebutSoal(nilai.belum) + "." : "");
    tampilkan(besok, nilai.menunggu.length ? "Saran: " + sebutSoal(nilai.menunggu) +
      " sudah dua kali salah hari ini. Bahas bersama anak, lalu coba lagi besok." : "");
    if (nilai.berikutnya) {
      const alamat = "#/soal/" + nilai.berikutnya;
      if (tautan.getAttribute("href") !== alamat) tautan.setAttribute("href", alamat);
      tautan.hidden = false;
    } else {
      if (document.activeElement === tautan) status.focus({ preventScroll: true });
      tautan.hidden = true;
      tautan.removeAttribute("href");
    }
  }

  function perbaruiElemen(m) {
    const ringkas = Object.fromEntries(Object.keys(STATUS).map(k => [k, 0]));
    const semua = [];
    for (const kemampuan of m.kemampuan) {
      const nilai = bacaKemampuan(kemampuan.soal, percobaan);
      semua.push(nilai);
      ringkas[nilai.status]++;
      if (kemampuan.rincian) perbaruiRincian(kemampuan.rincian, nilai);
    }
    const bagian = Object.keys(ringkas).filter(k => ringkas[k]).map(k =>
      ringkas[k] + " " + STATUS[k].toLowerCase());
    const jumlah = { salah: 0, belum: 0 };
    for (const nilai of semua) {
      jumlah.salah += nilai.salah.length;
      jumlah.belum += nilai.belum.length;
    }
    m.jumlah = jumlah;
    m.bagian.toggleAttribute("data-selesai", ringkas.menguasai === m.kemampuan.length);
    saring(m, semua);
    teks(m.ringkasan, m.kemampuan.length + " kemampuan: " + bagian.join(", "));
  }

  function saring(m, semua) {
    const lain = {};
    let banyakLain = 0;
    const tampilTp = new Map();
    for (const [i, kemampuan] of m.kemampuan.entries()) {
      const penting = perluPerhatian(semua[i]);
      if (!penting) {
        banyakLain++;
        lain[semua[i].status] = (lain[semua[i].status] ?? 0) + 1;
      }
      if (!kemampuan.rincian) continue;
      const { baris, bagian } = kemampuan.rincian;
      const tampil = penting || m.saklar.checked;
      if (!tampil && baris.contains(document.activeElement)) m.judul.focus({ preventScroll: true });
      baris.hidden = !tampil;
      tampilTp.set(bagian, tampilTp.get(bagian) || tampil);
    }
    for (const [bagian, tampil] of tampilTp) bagian.hidden = !tampil;
    m.saklar.parentElement.hidden = banyakLain === 0;
    const rinci = Object.keys(STATUS).filter(k => lain[k]).map(k => lain[k] + " " + STATUS[k].toLowerCase());
    const semuaLain = banyakLain === m.kemampuan.length;
    teks(m.labelSaklar, semuaLain ? "Tampilkan semua kemampuan (" + rinci.join(", ") + ")"
      : "Tampilkan juga " + banyakLain + " kemampuan lain (" + rinci.join(", ") + ")");
    tampilkan(m.pesanSaringan, semuaLain && !m.saklar.checked
      ? (lain["menguasai"] === banyakLain ? "Semua kemampuan pada materi ini sudah dikuasai."
        : lain["belum-dimulai"] === banyakLain ? "Belum ada soal yang dikerjakan pada materi ini."
        : "Semua kemampuan yang sudah dimulai pada materi ini sudah dikuasai.") : "");
  }

  function perbarui() {
    peringatan.hidden = percobaan.keadaan() !== "tidak-tersimpan";
    for (const m of materi) perbaruiElemen(m);
    const salah = materi.reduce((n, m) => n + m.jumlah.salah, 0);
    const belum = materi.reduce((n, m) => n + m.jumlah.belum, 0);
    const bagian = [];
    if (salah) bagian.push(salah + " soal jawabannya salah");
    if (belum) bagian.push(belum + " soal belum dikerjakan");
    teks(sisa, bagian.length ? "Kelas " + kelas + ": " + bagian.join(" dan ") +
      ". Buka materi di bawah untuk melihat nomor soalnya." : "Kelas " + kelas + ": semua soal sudah dijawab benar.");
  }

  function buatElemen(pulihkan, pulihkanSemua) {
    lepasElemen();
    materi = [];
    wadahElemen.replaceChildren();
    for (const f of fase) {
      if (!f.elemen.some(e => e.tp.some(tp => tp.soal.some(soal => soal.kelas === kelas)))) continue;
      for (const elemen of f.elemen) {
        const tp = elemen.tp.map(t => kelompokTp(t, kelas)).filter(t => t.kemampuan.length);
        const kemampuan = tp.flatMap(t => t.kemampuan);
        if (!kemampuan.length) {
          const bagian = salin("tpl-laporan-kosong");
          teks(cari(bagian, "isi", "nama"), elemen.nama);
          teks(cari(bagian, "isi", "pesan"), "Belum ada soal Kelas " + kelas + " untuk materi ini.");
          wadahElemen.append(bagian);
          continue;
        }
        const bagian = salin("tpl-laporan-elemen");
        teks(cari(bagian, "isi", "nama"), elemen.nama);
        const m = {
          kode: f.kode + "-" + elemen.kode, bagian, tp, kemampuan,
          ringkasan: cari(bagian, "isi", "ringkasan"),
          rincian: cari(bagian, "wadah", "rincian"), dibuat: false,
          judul: bagian.querySelector("summary"),
          saklar: cari(bagian, "aksi", "tampilkan-semua"),
          labelSaklar: cari(bagian, "isi", "label-saklar"),
          pesanSaringan: cari(bagian, "isi", "pesan-saringan"),
          ubahSaklar() {
            if (dihentikan || sinyal.aborted) return;
            try { perbaruiElemen(m); ingatElemen(); } catch (galat) { gagal(galat); }
          },
          toggle() {
            if (dihentikan || sinyal.aborted) return;
            try {
              if (bagian.open) { buatRincian(m); perbaruiElemen(m); }
              ingatElemen();
            } catch (galat) { gagal(galat); }
          }
        };
        materi.push(m);
        m.saklar.checked = pulihkanSemua.has(m.kode);
        m.saklar.addEventListener("change", m.ubahSaklar);
        bagian.addEventListener("toggle", m.toggle);
        if (pulihkan.has(m.kode)) {
          bagian.open = true;
          // Siapkan sebelum dipasang agar pemulihan gulir pengatur halaman tepat.
          buatRincian(m);
        }
        wadahElemen.append(bagian);
      }
    }
    ingatElemen();
    perbarui();
  }

  function pilih(peristiwa) {
    const pilihan = peristiwa.target;
    if (dihentikan || sinyal.aborted || !radio.includes(pilihan) || !pilihan.checked || pilihan.value === kelas) return;
    try {
      kelas = pilihan.value;
      simpanan.ingatKelas(kelas);
      buatElemen(new Set(), new Set());
    } catch (galat) { gagal(galat); }
  }

  function pantau() {
    if (dihentikan || sinyal.aborted) return;
    try { perbarui(); } catch (galat) { gagal(galat); }
  }

  // Hari dapat berganti selama halaman ini terbuka di latar belakang.
  function terlihat() {
    if (document.visibilityState === "visible") pantau();
  }

  try {
    for (const k of kelasTersedia) {
      const pilihan = salin("tpl-laporan-kelas");
      const input = cari(pilihan, "aksi", "pilih-kelas");
      input.value = k;
      input.checked = k === kelas;
      teks(cari(pilihan, "isi", "kelas"), "Kelas " + k);
      radio.push(input);
      wadahKelas.append(pilihan);
    }
    const lama = ingatan.get(mapel);
    const samaKelas = lama?.kelas === kelas;
    buatElemen(new Set(samaKelas ? lama.terbuka : []), new Set(samaKelas ? lama.semua : []));
    wadahKelas.addEventListener("change", pilih);
    berhenti = percobaan.pantau(pantau);
    document.addEventListener("visibilitychange", terlihat);
    sinyal.addEventListener("abort", selesai, { once: true });
    if (sinyal.aborted) selesai();
  } catch (galat) {
    selesai();
    throw galat;
  }
  return { unsur, selesai };
}
