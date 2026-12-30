import { GalatData } from "./data.js";
import { salin, cari } from "./bantu.js";

const KUNCI = "zoal.mapel";
const TUNDA_MEMUAT = 300;

export const DAFTAR_MAPEL = [
  { kode: "MTK", nama: "Matematika", elemen: ["BIL", "ALJ", "PGK", "GEO", "ADP"] },
  { kode: "BIN", nama: "Bahasa Indonesia", elemen: ["SIM", "BAC", "BIC", "TUL"] }
];

const JUDUL_GALAT = {
  luring: "Internet terputus", waktu: "Waktu memuat habis", peladen: "Situs sedang sibuk",
  "tidak-ada": "Tidak ditemukan", rusak: "Data tidak dapat dibaca"
};

export function mapelDariElemen(kode) {
  return DAFTAR_MAPEL.find(m => m.elemen.includes(kode))?.kode ?? null;
}

export function namaMapel(kode) {
  return DAFTAR_MAPEL.find(m => m.kode === kode)?.nama ?? "";
}

function dikenal(kode) { return DAFTAR_MAPEL.some(m => m.kode === kode); }

// Ingatan halaman didahulukan, supaya pilihan tetap berlaku saat penyimpanan diblokir atau penuh.
let dipilih = null;

export function mapelTerpilih() {
  if (dipilih) return dipilih;
  let tersimpan = null;
  try { tersimpan = globalThis.localStorage.getItem(KUNCI); } catch { /* Penyimpanan diblokir. */ }
  dipilih = dikenal(tersimpan) ? tersimpan : DAFTAR_MAPEL[0].kode;
  return dipilih;
}

export function ingatMapel(kode) {
  if (!dikenal(kode)) return;
  dipilih = kode;
  try {
    // Menulis hanya jika berubah: membuka daftar soal terjadi jauh lebih sering daripada mengganti pilihan.
    if (globalThis.localStorage.getItem(KUNCI) !== kode) globalThis.localStorage.setItem(KUNCI, kode);
  } catch { /* Pilihan tetap diingat selama halaman terbuka. */ }
}

// Judul dan pesan galat yang sama untuk seluruh halaman dan untuk isi satu mata pelajaran.
export function uraikanGalat(galat) {
  if (galat instanceof GalatData) {
    return { kode: galat.kode, judul: JUDUL_GALAT[galat.kode] ?? "Terjadi kesalahan", pesan: galat.message };
  }
  console.error(galat);
  return { kode: null, judul: "Terjadi kesalahan", pesan: "Halaman tidak dapat ditampilkan. Coba lagi." };
}

// Pilihan mata pelajaran dan isinya. buatIsi({ mapel, indeks }) mengembalikan { unsur, selesai }.
// Galat pada satu mata pelajaran tampil di tempat isinya, jadi mata pelajaran lain tetap dapat dibuka.
export async function buatBagianMapel({ sinyal, pemuat, buatIsi }) {
  const unsur = salin("tpl-bagian-mapel");
  const wadahPilihan = cari(unsur, "wadah", "pilihan-mapel");
  const wadah = cari(unsur, "wadah", "isi-mapel");
  const radio = [];
  // Setiap pemuatan bernomor. Hasil dengan nomor lama tidak pernah dipasang.
  let nomor = 0, isi = null, pengatur, lepasGalat = null, dihentikan = false;

  function bersihkanIsi() {
    clearTimeout(pengatur);
    lepasGalat?.();
    lepasGalat = null;
    const lama = isi;
    isi = null;
    if (!lama) return;
    try { lama.selesai(); } catch (galat) { console.error(galat); }
  }

  // Isi yang dibekukan atau diganti melepas fokusnya; pindahkan ke wadahnya, bukan ke awal halaman.
  function jagaFokus() {
    if (wadah.contains(document.activeElement)) wadah.focus({ preventScroll: true });
  }

  function ganti(baru) {
    jagaFokus();
    wadah.replaceChildren(baru);
  }

  function buatGalat(galat, mapel, sudahOtomatis) {
    const { kode, judul, pesan } = uraikanGalat(galat);
    const bagian = salin("tpl-galat-mapel");
    cari(bagian, "isi", "judul").textContent = judul;
    cari(bagian, "isi", "pesan").textContent = pesan;
    const ulang = cari(bagian, "aksi", "ulang");
    function coba(otomatis) {
      if (kode === "rusak") pemuat.muatUlang();
      muat(mapel, { sudahOtomatis: otomatis });
    }
    const diketuk = () => coba(false);
    const daring = () => coba(true);
    const otomatis = (kode === "luring" || kode === "waktu") && !sudahOtomatis;
    ulang.addEventListener("click", diketuk);
    if (otomatis) window.addEventListener("online", daring);
    lepasGalat = () => {
      ulang.removeEventListener("click", diketuk);
      if (otomatis) window.removeEventListener("online", daring);
    };
    return bagian;
  }

  async function muat(mapel, { pertama = false, sudahOtomatis = false } = {}) {
    const giliran = ++nomor;
    bersihkanIsi();
    if (!pertama) {
      wadah.setAttribute("aria-busy", "true");
      jagaFokus();
      // Isi lama sudah tidak menanggapi, jadi dibekukan sampai diganti.
      for (const anak of wadah.children) anak.inert = true;
      pengatur = setTimeout(() => ganti(salin("tpl-memuat")), TUNDA_MEMUAT);
    }
    let baru;
    try {
      const indeks = await pemuat.ambilIndeks(mapel);
      if (giliran !== nomor) return;
      isi = buatIsi({ mapel, indeks });
      baru = isi.unsur;
    } catch (galat) {
      if (giliran !== nomor) return;
      baru = buatGalat(galat, mapel, sudahOtomatis);
    }
    clearTimeout(pengatur);
    ganti(baru);
    wadah.removeAttribute("aria-busy");
  }

  function pilih(peristiwa) {
    const pilihan = peristiwa.target;
    if (dihentikan || !radio.includes(pilihan) || !pilihan.checked) return;
    ingatMapel(pilihan.value);
    muat(pilihan.value);
  }

  function selesai() {
    if (dihentikan) return;
    dihentikan = true;
    nomor++;
    bersihkanIsi();
    wadahPilihan.removeEventListener("change", pilih);
    sinyal.removeEventListener("abort", selesai);
  }

  const awal = mapelTerpilih();
  for (const { kode, nama } of DAFTAR_MAPEL) {
    const tombol = salin("tpl-tombol-mapel");
    const input = cari(tombol, "aksi", "pilih-mapel");
    input.value = kode;
    input.checked = kode === awal;
    cari(tombol, "isi", "nama").textContent = nama;
    radio.push(input);
    wadahPilihan.append(tombol);
  }
  wadahPilihan.addEventListener("change", pilih);
  sinyal.addEventListener("abort", selesai, { once: true });
  if (sinyal.aborted) selesai();
  else await muat(awal, { pertama: true });
  if (dihentikan) throw new DOMException("Halaman ditinggalkan.", "AbortError");
  return { unsur, selesai };
}
