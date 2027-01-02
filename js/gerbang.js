import { salin, cari } from "./bantu.js";
import { akses } from "./akses.js";
import { pasangJual } from "./jual.js";

const HARI = 86400000;
const PESAN = {
  "auth/invalid-credential": "Email atau kata sandi tidak cocok.",
  "auth/wrong-password": "Email atau kata sandi tidak cocok.",
  "auth/user-not-found": "Email atau kata sandi tidak cocok.",
  "auth/email-already-in-use": "Email ini sudah terdaftar. Ketuk Masuk, atau pakai Lupa kata sandi.",
  "auth/invalid-email": "Tulisan email belum benar.",
  "auth/weak-password": "Kata sandi terlalu mudah. Pakai paling sedikit 8 huruf atau angka.",
  "auth/too-many-requests": "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.",
  "auth/popup-blocked": "Jendela Google diblokir peramban. Izinkan jendela baru, lalu coba lagi.",
  "auth/popup-closed-by-user": "Jendela Google ditutup sebelum selesai.",
  "auth/cancelled-popup-request": "",
  "auth/network-request-failed": "Sambungan internet terputus. Coba lagi.",
  "auth/user-disabled": "Akun ini dinonaktifkan.",
  "kode-ditolak": "Kode tidak berlaku atau sudah dipakai. Periksa lagi tulisannya.",
  unavailable: "Sambungan internet terputus. Coba lagi.",
  "resource-exhausted": "Layanan sedang penuh. Coba lagi nanti.",
};
const tanggal = waktu => new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(waktu);

// Menjalankan satu pekerjaan, mengunci tombolnya, dan menampilkan hasilnya.
async function kerjakan(unsur, pekerjaan, berhasil = "") {
  const pesan = cari(unsur, "isi", "pesan"), tombol = [...unsur.querySelectorAll("button")];
  pesan.textContent = "Sebentar...";
  for (const t of tombol) t.disabled = true;
  try {
    await pekerjaan();
    pesan.textContent = berhasil;
  } catch (galat) {
    if (!(galat.code in PESAN)) console.error(galat);
    pesan.textContent = PESAN[galat.code] ?? "Belum berhasil. Coba lagi.";
  } finally {
    for (const t of tombol) t.disabled = false;
  }
}

function pasang(unsur, aksi) {
  for (const [nama, f] of Object.entries(aksi)) cari(unsur, "aksi", nama).addEventListener("click", f);
}

function buatKode() {
  const form = salin("tpl-kode-aktivasi");
  form.addEventListener("submit", peristiwa => {
    peristiwa.preventDefault();
    kerjakan(form, () => akses.aktifkan(form.elements.kode.value));
  });
  return form;
}

// Tombol WhatsApp hanya tampil setelah penjual mengisi nomornya.
async function pasangPenjualan(unsur, pesan) {
  const { wa, harga } = await akses.bacaPenjualan();
  if (wa) {
    for (const tautan of unsur.querySelectorAll('[data-isi="wa"]')) {
      tautan.href = `https://wa.me/${wa}?text=${encodeURIComponent(pesan)}`;
      tautan.hidden = false;
    }
  }
  return harga;
}

function halamanMasuk() {
  const unsur = salin("tpl-gerbang-masuk"), form = cari(unsur, "aksi", "email"), selesai = pasangJual(unsur);
  pasangPenjualan(unsur, "Halo, saya ingin membeli akses Latihan SD selama satu tahun.").then(harga => {
    const tempat = cari(unsur, "isi", "harga");
    tempat.textContent = harga ?? "";
    tempat.hidden = !harga;
  });
  pasang(unsur, {
    "ke-masuk"() {
      const judul = cari(unsur, "bagian", "masuk");
      judul.scrollIntoView();
      judul.focus({ preventScroll: true });
    },
    google: () => kerjakan(unsur, akses.masukGoogle),
    lupa() {
      const { email } = form.elements;
      if (!email.reportValidity()) return;
      kerjakan(unsur, () => akses.lupaSandi(email.value.trim()), "Jika email itu terdaftar, tautan untuk mengganti kata sandi sudah dikirim.");
    },
  });
  form.addEventListener("submit", peristiwa => {
    peristiwa.preventDefault();
    const email = form.elements.email.value.trim(), sandi = form.elements.sandi.value;
    kerjakan(unsur, () => peristiwa.submitter?.value === "daftar" ? akses.daftarEmail(email, sandi) : akses.masukEmail(email, sandi));
  });
  return { unsur, judul: "Latihan soal SD kelas I sampai VI", selesai };
}

function halamanVerifikasi({ email }) {
  const unsur = salin("tpl-gerbang-verifikasi");
  cari(unsur, "isi", "email").textContent = email;
  pasang(unsur, {
    periksa: () => kerjakan(unsur, akses.periksaVerifikasi, "Tautannya belum dibuka. Periksa email Anda."),
    kirim: () => kerjakan(unsur, akses.kirimVerifikasi, "Tautan baru sudah dikirim."),
    keluar: akses.keluar,
  });
  return { unsur, judul: "Periksa email" };
}

function halamanSyarat() {
  const unsur = salin("tpl-gerbang-syarat");
  pasang(unsur, { setuju: () => kerjakan(unsur, akses.setujuSyarat), keluar: akses.keluar });
  return { unsur, judul: "Syarat dan privasi" };
}

function halamanAktivasi({ email, sebab, berakhir }) {
  const unsur = salin("tpl-gerbang-aktivasi");
  cari(unsur, "isi", "email").textContent = email;
  const judul = cari(unsur, "isi", "judul"), keterangan = cari(unsur, "isi", "keterangan");
  if (sebab === "dibatalkan") {
    judul.textContent = "Akses dihentikan";
    keterangan.textContent = "Akses akun ini dihentikan pengelola. Hubungi penjual kode Anda.";
    cari(unsur, "wadah", "kode").remove();
  } else {
    if (sebab === "habis") judul.textContent = "Masa akses sudah habis";
    keterangan.textContent = sebab === "habis"
      ? `Akses berakhir pada ${tanggal(berakhir)}. Masukkan kode baru untuk melanjutkan. Catatan kemajuan anak tetap tersimpan. Jika tanggal itu belum lewat, periksa tanggal di perangkat ini.`
      : "Kode diberikan penjual setelah pembayaran. Akses berlaku 365 hari sejak kode diaktifkan.";
    pasangPenjualan(unsur, `Halo, saya ingin membeli kode aktivasi Latihan SD untuk akun ${email}.`);
    cari(unsur, "wadah", "kode").replaceWith(buatKode());
  }
  pasang(unsur, { periksa: akses.periksa, keluar: akses.keluar });
  return { unsur, judul: "Aktivasi" };
}

function halamanLuring() {
  const unsur = salin("tpl-gerbang-luring");
  pasang(unsur, { periksa: () => kerjakan(unsur, akses.periksa, "Belum tersambung ke internet."), keluar: akses.keluar });
  const daring = () => akses.periksa();
  window.addEventListener("online", daring);
  return { unsur, judul: "Perlu internet", selesai: () => window.removeEventListener("online", daring) };
}

const HALAMAN = { masuk: halamanMasuk, verifikasi: halamanVerifikasi, syarat: halamanSyarat, aktivasi: halamanAktivasi, luring: halamanLuring };

export async function siapkan() {
  const keadaan = akses.keadaan();
  return { selesai() {}, ...HALAMAN[keadaan.tahap](keadaan) };
}

export function buatAkun() {
  const unsur = salin("tpl-akun"), { email, berakhir } = akses.keadaan();
  cari(unsur, "isi", "email").textContent = email;
  cari(unsur, "isi", "berakhir").textContent = tanggal(berakhir);
  const sisa = Math.ceil((berakhir - Date.now()) / HARI), pengingat = cari(unsur, "isi", "pengingat");
  if (sisa <= 30) {
    pengingat.textContent = `Sisa ${sisa} hari. Jika diperpanjang sekarang, sisa hari ini tidak hilang.`;
    pengingat.hidden = false;
  }
  pasangPenjualan(unsur, `Halo, saya ingin memperpanjang akses Latihan SD untuk akun ${email}.`);
  cari(unsur, "wadah", "kode").replaceWith(buatKode());
  pasang(unsur, { keluar: akses.keluar });
  akses.pengelola().then(ya => { cari(unsur, "isi", "pengelola").hidden = !ya; });
  return unsur;
}
