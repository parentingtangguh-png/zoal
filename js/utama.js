import { pemuat, GalatData } from "./data.js";
import { simpanan } from "./simpan.js";
import { percobaan } from "./percobaan.js";
import { salin, cari } from "./bantu.js";
import * as beranda from "./beranda.js";
import * as daftar from "./daftar.js";
import * as soal from "./soal.js";
import * as orangtua from "./orangtua.js";
import * as kemajuan from "./kemajuan.js";
import { mulaiPendaftaran } from "./luring.js";

// Satu baris rute untuk setiap modul halaman.
const RUTE = [
  { pola: /^\/$/, nama: [], halaman: beranda, saring: false, menu: "#/" },
  { pola: /^\/materi\/([^/]+)\/([^/]+)$/, nama: ["fase", "elemen"], halaman: daftar, saring: true },
  { pola: /^\/soal\/([^/]+)$/, nama: ["id"], halaman: soal, saring: false },
  { pola: /^\/orang-tua$/, nama: [], halaman: orangtua, saring: false, menu: "#/orang-tua" },
  { pola: /^\/kemajuan$/, nama: [], halaman: kemajuan, saring: false, menu: "#/kemajuan" },
];

const JUDUL_GALAT = {
  luring: "Internet terputus", waktu: "Waktu memuat habis", peladen: "Situs sedang sibuk",
  "tidak-ada": "Tidak ditemukan", rusak: "Data tidak dapat dibaca"
};
const MAIN = document.getElementById("isi");
const PEMBERITAHUAN = document.getElementById("pemberitahuan");
const MENU = [...document.querySelectorAll("header nav a")];
const PENANDA = "zoalHalaman";
const sesi = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const posisi = new Map();
let nomorRiwayat = 0;
let aktif;
history.scrollRestoration = "manual";

function bacaAlamat(hash) {
  const alamat = hash || "#/";
  if (!alamat.startsWith("#/")) return {};
  const pisah = alamat.indexOf("?");
  const jalan = pisah < 0 ? alamat.slice(1) : alamat.slice(1, pisah);
  const kueri = pisah < 0 ? "" : alamat.slice(pisah + 1);
  let bagian;
  try {
    bagian = jalan.split("/").map(decodeURIComponent);
    decodeURIComponent(kueri); // URLSearchParams tidak menolak pengodean persen yang rusak.
  } catch { return {}; }
  if (bagian.some(potong => potong.includes("/"))) return {};
  const jalur = bagian.join("/");
  for (const rute of RUTE) {
    const cocok = rute.pola.exec(jalur);
    if (!cocok || (!rute.saring && pisah >= 0)) continue;
    const parameter = Object.fromEntries(rute.nama.map((nama, i) => [nama, cocok[i + 1]]));
    return { rute, parameter, saringan: new URLSearchParams(kueri), menu: rute.menu };
  }
  return {};
}

function idBaru() { return `${sesi}-${++nomorRiwayat}`; }

function penandaRiwayat() {
  const lama = history.state?.[PENANDA];
  if (typeof lama === "string") return lama;
  const id = idBaru();
  history.replaceState({ ...history.state, [PENANDA]: id }, "");
  return id;
}

function simpanPosisi() {
  if (aktif?.terpasang) posisi.set(aktif.id, { x: window.scrollX, y: window.scrollY });
}

function bersihkan(halaman) {
  if (!halaman || halaman.dibersihkan) return;
  halaman.dibersihkan = true;
  if (typeof halaman.hasil?.selesai === "function") {
    try { halaman.hasil.selesai(); } catch (galat) { console.error(galat); }
  }
}

function tinggalkan() {
  if (!aktif) return;
  aktif.pengendali.abort();
  clearTimeout(aktif.pengatur);
  if (aktif.hasil) bersihkan(aktif);
}

function pasang(halaman, unsur, judul) {
  if (aktif !== halaman) return;
  clearTimeout(halaman.pengatur);
  MAIN.replaceChildren(unsur);
  MAIN.inert = false;
  MAIN.removeAttribute("aria-busy");
  document.title = `${judul} | Latihan Matematika SD`;
  for (const tautan of MENU) {
    if (tautan.getAttribute("href") === halaman.alamat.menu) tautan.setAttribute("aria-current", "page");
    else tautan.removeAttribute("aria-current");
  }
  if (!halaman.pertama) MAIN.focus({ preventScroll: true });
  window.scrollTo(halaman.posisi.x, halaman.posisi.y);
  halaman.terpasang = true;
}

function tampilkanGalat(halaman, galat, alamatSalah = false) {
  if (aktif !== halaman) return;
  let judul, pesan, kode;
  if (alamatSalah) {
    judul = "Halaman tidak ditemukan";
    pesan = "Periksa alamatnya, atau kembali ke beranda.";
  } else if (galat instanceof GalatData) {
    kode = galat.kode;
    judul = JUDUL_GALAT[kode] ?? "Terjadi kesalahan";
    pesan = galat.message;
  } else {
    judul = "Terjadi kesalahan";
    pesan = "Halaman tidak dapat ditampilkan. Coba lagi.";
    console.error(galat);
  }
  const unsur = salin("tpl-galat");
  cari(unsur, "isi", "judul").textContent = judul;
  cari(unsur, "isi", "pesan").textContent = pesan;
  const ulang = cari(unsur, "aksi", "ulang");
  ulang.hidden = alamatSalah || kode === "tidak-ada";
  if (!ulang.hidden) {
    let mencoba = false;
    function coba(otomatis = false) {
      if (aktif !== halaman || mencoba || (otomatis && halaman.sudahOtomatis)) return;
      mencoba = true;
      ulang.disabled = true;
      if (kode === "rusak") pemuat.muatUlang();
      jalankan(halaman.id, { x: 0, y: 0 }, false, otomatis);
    }
    ulang.addEventListener("click", () => coba());
    if (kode === "luring" || kode === "waktu") halaman.cobaOtomatis = () => coba(true);
  }
  pasang(halaman, unsur, judul);
}

async function jalankan(id, letak, pertama = false, sudahOtomatis = false) {
  tinggalkan();
  const halaman = {
    id, posisi: letak, pertama, sudahOtomatis, alamat: bacaAlamat(location.hash),
    pengendali: new AbortController(), terpasang: false, hasil: null, dibersihkan: false
  };
  aktif = halaman;
  MAIN.setAttribute("aria-busy", "true");
  // Bekukan isi yang lama, bukan main: tautan lewati tetap dapat memfokuskan main.
  for (const anak of MAIN.children) anak.inert = true;
  halaman.pengatur = setTimeout(() => {
    if (aktif !== halaman) return;
    MAIN.replaceChildren(salin("tpl-memuat"));
  }, 300);
  const { rute, parameter, saringan } = halaman.alamat;
  if (!rute) {
    tampilkanGalat(halaman, null, true);
    return;
  }
  try {
    halaman.hasil = await rute.halaman.siapkan({
      parameter, saringan, sinyal: halaman.pengendali.signal, pemuat, simpanan, percobaan
    });
    // Hasil terlambat tetap perlu dibersihkan, tetapi tidak boleh dipasang.
    if (aktif !== halaman) { bersihkan(halaman); return; }
    pasang(halaman, halaman.hasil.unsur, halaman.hasil.judul);
  } catch (galat) {
    if (aktif === halaman) {
      if (halaman.hasil) bersihkan(halaman);
      tampilkanGalat(halaman, galat);
    }
  }
}

function pindah() {
  const id = penandaRiwayat();
  // popstate dan hashchange dapat dikirim untuk perpindahan yang sama.
  if (aktif?.id === id) return;
  simpanPosisi();
  jalankan(id, posisi.get(id) ?? { x: 0, y: 0 }, !aktif);
}

document.addEventListener("click", peristiwa => {
  if (peristiwa.defaultPrevented || peristiwa.button !== 0 || peristiwa.ctrlKey || peristiwa.metaKey || peristiwa.shiftKey || peristiwa.altKey) return;
  const tautan = peristiwa.target.closest?.("a[href]");
  if (!tautan) return;
  if (tautan.matches("a.lewati")) {
    peristiwa.preventDefault();
    MAIN.focus({ preventScroll: true });
    return;
  }
  const alamat = tautan.getAttribute("href");
  if (!alamat.startsWith("#/") || tautan.hasAttribute("download") || (tautan.target && tautan.target !== "_self")) return;
  peristiwa.preventDefault();
  if (alamat === location.hash || (alamat === "#/" && !location.hash)) return;
  history.pushState({ [PENANDA]: idBaru() }, "", alamat);
  pindah();
});

window.addEventListener("popstate", pindah);
window.addEventListener("hashchange", pindah);
window.addEventListener("online", () => aktif?.cobaOtomatis?.());

function perbaruiPemberitahuan() {
  const gagal = simpanan.keadaan() === "tidak-tersimpan";
  const pesan = "Kemajuan belum dapat disimpan di perangkat ini. Latihan tetap dapat dikerjakan.";
  if (gagal && PEMBERITAHUAN.textContent !== pesan) PEMBERITAHUAN.textContent = pesan;
  if (PEMBERITAHUAN.hidden === gagal) PEMBERITAHUAN.hidden = !gagal;
}

simpanan.pantau(perbaruiPemberitahuan);
perbaruiPemberitahuan();
mulaiPendaftaran();
pindah();
