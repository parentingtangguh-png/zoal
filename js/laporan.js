import { salin, cari, isiTeks } from "./bantu.js";

const KELAS = ["I", "II", "III", "IV", "V", "VI"];
const PESAN_TIDAK_TERSEDIA = "Laporan belum tersedia. Muat ulang halaman ini saat terhubung ke internet.";
const STATUS = {
  "menguasai": "Sudah menguasai",
  "sedang-belajar": "Sedang belajar",
  "perlu-dibantu": "Perlu dibantu",
  "belum-cukup": "Belum cukup data"
};

// Hanya untuk sesi halaman, bukan penyimpanan perangkat.
let ingatan = { kelas: "", terbuka: new Set() };

export function nilaiKemampuan({ jumlah, dikerjakan, benar }) {
  if (dikerjakan < 3) return "belum-cukup";
  if (benar === jumlah) return "menguasai";
  if (2 * benar < dikerjakan) return "perlu-dibantu";
  return "sedang-belajar";
}

export function laporanTidakTersedia() {
  // Tetap dapat ditampilkan apabila templat laporan bermasalah.
  const unsur = document.createElement("section");
  unsur.className = "laporan";
  const judul = document.createElement("h2");
  judul.textContent = "Kemampuan anak";
  const pengantar = document.createElement("p");
  pengantar.textContent = "Laporan ini dibuat dari latihan di situs ini, bukan nilai rapor atau hasil tes resmi.";
  const pesan = document.createElement("p");
  pesan.textContent = PESAN_TIDAK_TERSEDIA;
  unsur.append(judul, pengantar, pesan);
  return unsur;
}

const idKemampuan = id => id.replace(/^SOAL-/, "IND-").slice(0, -3);

function kelompokTp(tp, kelas) {
  const soalPerKemampuan = new Map();
  for (const soal of tp.soal) {
    if (soal.kelas !== kelas) continue;
    const id = idKemampuan(soal.id);
    if (!soalPerKemampuan.has(id)) soalPerKemampuan.set(id, []);
    soalPerKemampuan.get(id).push(soal.id);
  }
  const kemampuan = tp.indikator.filter(ind => soalPerKemampuan.has(ind.id)).map(ind => ({
    id: ind.id, rumusan: ind.rumusan, soal: soalPerKemampuan.get(ind.id), rincian: null
  }));
  return { rumusan: tp.rumusan, kemampuan };
}

function bacaKemampuan(soal, percobaan) {
  let benar = 0, dikerjakan = 0, belum, salah, menunggu = false;
  for (const id of soal) {
    const hasil = percobaan.hasil(id);
    if (hasil === "benar") { benar++; dikerjakan++; }
    else if (hasil === "salah") {
      dikerjakan++;
      // Soal yang sudah dicoba hari ini baru dapat mengubah laporan besok.
      if (percobaan.sudahHariIni(id)) menunggu = true;
      else salah ??= id;
    }
    else belum ??= id;
  }
  const jumlah = soal.length;
  return { jumlah, dikerjakan, benar, status: nilaiKemampuan({ jumlah, dikerjakan, benar }),
    berikutnya: belum ?? salah, menunggu };
}

function teks(unsur, nilai) {
  if (unsur.textContent !== nilai) unsur.textContent = nilai;
}

export function buatLaporan({ indeks, simpanan, percobaan, sinyal }) {
  const fase = indeks.fase;
  const semuaTp = fase.flatMap(f => f.elemen.flatMap(e => e.tp));
  if (semuaTp.some(tp => !Array.isArray(tp.indikator))) {
    return { unsur: laporanTidakTersedia(), selesai() {} };
  }
  const semuaKelas = new Set(semuaTp.flatMap(tp => tp.soal.map(soal => soal.kelas)));
  const kelasTersedia = KELAS.filter(k => semuaKelas.has(k));
  const disimpan = simpanan.kelas();
  let kelas = kelasTersedia.includes(disimpan) ? disimpan : kelasTersedia[0];
  const unsur = salin("tpl-laporan");
  const peringatan = cari(unsur, "isi", "peringatan-laporan");
  const wadahKelas = cari(unsur, "wadah", "kelas-laporan");
  const wadahElemen = cari(unsur, "wadah", "elemen-laporan");
  const radio = [];
  let materi = [], berhenti, dihentikan = false;

  function lepasElemen() {
    for (const m of materi) m.bagian.removeEventListener("toggle", m.toggle);
  }

  function ingatElemen() {
    ingatan = { kelas, terbuka: new Set(materi.filter(m => m.bagian.open).map(m => m.kode)) };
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
    unsur.replaceChildren(...laporanTidakTersedia().childNodes);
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
        kemampuan.rincian = { status, hitungan, tautan, besok };
        daftar.append(baris);
      }
      m.rincian.append(bagian);
    }
    m.dibuat = true;
  }

  function perbaruiRincian(rincian, nilai) {
    const { status, hitungan, tautan, besok } = rincian;
    if (status.dataset.status !== nilai.status) status.dataset.status = nilai.status;
    teks(status, STATUS[nilai.status]);
    const belum = nilai.jumlah - nilai.dikerjakan;
    teks(hitungan, nilai.benar + " dari " + nilai.jumlah + " soal benar" +
      (belum ? ", " + belum + " belum dikerjakan" : ""));
    besok.hidden = Boolean(nilai.berikutnya) || !nilai.menunggu;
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
    const ringkas = { "menguasai": 0, "sedang-belajar": 0, "perlu-dibantu": 0, "belum-cukup": 0 };
    for (const kemampuan of m.kemampuan) {
      const nilai = bacaKemampuan(kemampuan.soal, percobaan);
      ringkas[nilai.status]++;
      if (kemampuan.rincian) perbaruiRincian(kemampuan.rincian, nilai);
    }
    const bagian = Object.keys(ringkas).filter(k => ringkas[k]).map(k =>
      ringkas[k] + " " + STATUS[k].toLowerCase());
    teks(m.ringkasan, m.kemampuan.length + " kemampuan: " + bagian.join(", "));
  }

  function perbarui() {
    peringatan.hidden = percobaan.keadaan() !== "tidak-tersimpan";
    for (const m of materi) perbaruiElemen(m);
  }

  function buatElemen(pulihkan) {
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
          toggle() {
            if (dihentikan || sinyal.aborted) return;
            try {
              if (bagian.open) { buatRincian(m); perbaruiElemen(m); }
              ingatElemen();
            } catch (galat) { gagal(galat); }
          }
        };
        materi.push(m);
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
      ingatan = { kelas, terbuka: new Set() };
      buatElemen(ingatan.terbuka);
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
    buatElemen(ingatan.kelas === kelas ? new Set(ingatan.terbuka) : new Set());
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
