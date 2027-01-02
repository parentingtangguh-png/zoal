import { KONFIGURASI, SIMULATOR } from "./pengaturan-firebase.js";
import {
  initializeApp, initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator,
  onAuthStateChanged, GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendEmailVerification, sendPasswordResetEmail, signOut, getFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, writeBatch, serverTimestamp,
} from "./pustaka-firebase.js";

export const VERSI_SYARAT = "rancangan-1";
const HARI = 86400000;
const BATAS_LURING = 7 * HARI;
const TUNGGU_INDEKS = 4000;
const KUNCI = "zoal.akses";
const SIMPANAN = "zoal-soal";
const TIPE = { json: "application/json", jpg: "image/jpeg", svg: "image/svg+xml", html: "text/html", mp3: "audio/mpeg" };
const AKAR = new URL("../", import.meta.url);

const aplikasi = initializeApp(KONFIGURASI);
export const auth = initializeAuth(aplikasi, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver,
});
auth.languageCode = "id";
export const db = getFirestore(aplikasi);
if (SIMULATOR) {
  connectAuthEmulator(auth, SIMULATOR.auth, { disableWarnings: true });
  connectFirestoreEmulator(db, ...SIMULATOR.firestore);
}

// Tahap: masuk, verifikasi, syarat, aktivasi, aktif, luring.
let keadaan = { tahap: "masuk", email: null, berakhir: null, sebab: null };
let janji = null, giliran = 0, diperiksaPada = 0;
const pendengar = new Set();

const ditolak = galat => galat?.code === "permission-denied";
const luring = galat => ["unavailable", "auth/network-request-failed", "deadline-exceeded"].includes(galat?.code) || !navigator.onLine;
const akhirMasa = l => l.mulai.toMillis() + l.hari * HARI;

function bacaCatatan() {
  try { return JSON.parse(localStorage.getItem(KUNCI)); } catch { return null; }
}
function tulisCatatan(isi) {
  try { isi ? localStorage.setItem(KUNCI, JSON.stringify(isi)) : localStorage.removeItem(KUNCI); } catch { /* Penyimpanan diblokir. */ }
}
async function hapusSimpanan() {
  tulisCatatan(null);
  try { await caches.delete(SIMPANAN); } catch { /* Tidak ada simpanan. */ }
}

async function tentukan(orang) {
  if (!orang) return { tahap: "masuk" };
  const dasar = { email: orang.email };
  if (!orang.emailVerified) return { ...dasar, tahap: "verifikasi" };
  try {
    const [pengguna, langganan] = await Promise.all(["pengguna", "langganan"].map(k => getDoc(doc(db, k, orang.uid))));
    diperiksaPada = Date.now();
    if (!pengguna.exists()) return { ...dasar, tahap: "syarat" };
    if (!langganan.exists()) return { ...dasar, tahap: "aktivasi", sebab: "baru" };
    const isi = langganan.data(), berakhir = akhirMasa(isi);
    if (isi.dibatalkan || Date.now() >= berakhir) {
      await hapusSimpanan();
      return { ...dasar, tahap: "aktivasi", sebab: isi.dibatalkan ? "dibatalkan" : "habis", berakhir };
    }
    tulisCatatan({ uid: orang.uid, berakhir, diperiksa: Date.now() });
    return { ...dasar, tahap: "aktif", berakhir };
  } catch (galat) {
    const c = bacaCatatan(), kini = Date.now();
    // Tanpa internet, pemeriksaan terakhir berlaku 7 hari dan tidak pernah melewati masa akses.
    if (c?.uid === orang.uid && kini < c.berakhir && kini >= c.diperiksa && kini - c.diperiksa < BATAS_LURING)
      return { ...dasar, tahap: "aktif", berakhir: c.berakhir };
    if (!luring(galat)) console.error(galat);
    return { ...dasar, tahap: "luring" };
  }
}

function perbarui() {
  const nomor = ++giliran;
  const baru = (async () => {
    const hasil = { email: null, berakhir: null, sebab: null, ...await tentukan(auth.currentUser) };
    if (nomor !== giliran) return janji;
    const lama = keadaan;
    keadaan = hasil;
    if (lama.tahap !== hasil.tahap || lama.email !== hasil.email || lama.sebab !== hasil.sebab || lama.berakhir !== hasil.berakhir)
      for (const f of pendengar) f();
    return keadaan;
  })();
  janji = baru;
  return baru;
}

const awal = new Promise(selesai => {
  let pertama = true, uid;
  onAuthStateChanged(auth, orang => {
    if (!pertama && uid === orang?.uid) return;
    uid = orang?.uid;
    const hasil = perbarui();
    if (pertama) { pertama = false; selesai(hasil); }
  });
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && auth.currentUser && Date.now() - diperiksaPada > 3600000) perbarui();
});

export function rapikanKode(kode) { return kode.toUpperCase().replace(/[^A-Z0-9]/g, ""); }
export async function sidikKode(kode) {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(rapikanKode(kode)));
  return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, "0")).join("");
}

async function aktifkan(kode) {
  const sidik = await sidikKode(kode), { uid } = auth.currentUser, tempat = doc(db, "langganan", uid);
  const lama = (await getDoc(tempat)).data();
  // Peladen yang memutuskan. Jam perangkat bisa salah, jadi kedua cara hitung dicoba.
  const baru = { mulai: serverTimestamp(), hari: 365 };
  const sambung = lama && { mulai: lama.mulai, hari: lama.hari + 365 };
  const calon = !lama ? [baru] : Date.now() < akhirMasa(lama) ? [sambung, baru] : [baru, sambung];
  for (const [i, isi] of calon.entries()) {
    const kumpulan = writeBatch(db);
    kumpulan.update(doc(db, "kode", sidik), { dipakai_oleh: uid, dipakai_pada: serverTimestamp() });
    kumpulan.set(tempat, { ...isi, kode: sidik, dibatalkan: false });
    try { await kumpulan.commit(); break; }
    catch (galat) {
      if (galat.code === "not-found" || (ditolak(galat) && i === calon.length - 1)) throw Object.assign(new Error("Kode ditolak."), { code: "kode-ditolak" });
      if (!ditolak(galat)) throw galat;
    }
  }
  return perbarui();
}

// Permintaan akses milik akun ini: belum ada, menunggu, atau disetujui dengan kode yang belum dipakai.
async function bacaPermintaan() {
  const { uid } = auth.currentUser;
  const [minta, langganan, bayar] = (await Promise.all([["permintaan", uid], ["langganan", uid], ["pengaturan", "pembayaran"]]
    .map(jalur => getDoc(doc(db, ...jalur))))).map(x => x.data());
  const terpakai = minta?.kode && langganan?.kode === await sidikKode(minta.kode);
  return { tahap: !minta || terpakai ? "baru" : minta.kode ? "disetujui" : "menunggu", kode: minta?.kode, pada: minta?.pada.toMillis(), petunjuk: bayar?.petunjuk ?? "", wa: bayar?.wa ?? "" };
}

export const akses = {
  siap: () => awal.then(() => janji),
  keadaan: () => keadaan,
  pantau(f) { pendengar.add(f); return () => pendengar.delete(f); },
  periksa: perbarui,
  async masukGoogle() {
    const penyedia = new GoogleAuthProvider();
    penyedia.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, penyedia);
  },
  masukEmail: (email, sandi) => signInWithEmailAndPassword(auth, email, sandi),
  async daftarEmail(email, sandi) {
    const { user } = await createUserWithEmailAndPassword(auth, email, sandi);
    await sendEmailVerification(user);
  },
  kirimVerifikasi: () => sendEmailVerification(auth.currentUser),
  async periksaVerifikasi() {
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) await auth.currentUser.getIdToken(true);
    return perbarui();
  },
  lupaSandi: email => sendPasswordResetEmail(auth, email),
  async setujuSyarat() {
    const { uid, email } = auth.currentUser;
    await setDoc(doc(db, "pengguna", uid), { email, versi_syarat: VERSI_SYARAT, setuju_pada: serverTimestamp() });
    return perbarui();
  },
  aktifkan,
  bacaPermintaan,
  async mintaAkses(nama) {
    const { uid, email } = auth.currentUser;
    await setDoc(doc(db, "permintaan", uid), { email, nama, pada: serverTimestamp(), kode: null });
  },
  async pengelola() {
    try { return (await getDoc(doc(db, "pengelola", auth.currentUser.uid))).exists(); } catch { return false; }
  },
  async keluar() {
    await hapusSimpanan();
    await signOut(auth);
  },
};

export const idBerkas = nama => nama.replaceAll("/", "~");
const jawab = (isi, tipe, status = 200) => new Response(isi, { status, headers: tipe ? { "Content-Type": tipe } : {} });
const berjalan = new Map();

async function unduh(nama) {
  let hasil;
  try {
    hasil = await getDoc(doc(db, "berkas", idBerkas(nama)));
  } catch (galat) {
    if (ditolak(galat)) { perbarui(); return jawab(null, null, 403); }
    if (galat.code === "resource-exhausted") return jawab(null, null, 503);
    throw new TypeError("Sambungan terputus.", { cause: galat });
  }
  if (!hasil.exists()) return jawab(null, null, 404);
  return jawab(hasil.data().isi.toUint8Array(), TIPE[nama.split(".").pop()]);
}

// Berkas lama dari mata pelajaran yang sama dihapus setelah versi barunya tersimpan.
async function simpan(alamat, respons) {
  try {
    const cache = await caches.open(SIMPANAN);
    await cache.put(alamat, respons.clone());
    if (!alamat.endsWith("indeks.json")) return;
    const versi = (await respons.json()).versi_data, folder = new URL(alamat).pathname.slice(AKAR.pathname.length + 5, -11);
    for (const { url } of await cache.keys()) {
      const u = new URL(url), nama = u.pathname.slice(AKAR.pathname.length);
      const milik = [`data/${folder}tp/`, `aset/${folder}`].some(p => nama.startsWith(p) && !nama.slice(p.length).includes("/"));
      if (milik && u.searchParams.get("v") !== versi) await cache.delete(url);
    }
  } catch { /* Penyimpanan penuh atau diblokir: latihan tetap berjalan. */ }
}

async function tersimpan(alamat) {
  try { return await (await caches.open(SIMPANAN)).match(alamat); } catch { return undefined; }
}

async function ambil(alamat, segar) {
  await akses.siap();
  if (keadaan.tahap !== "aktif" || Date.now() >= keadaan.berakhir) {
    if (keadaan.tahap === "aktif") perbarui();
    return jawab(null, null, 403);
  }
  const nama = decodeURIComponent(new URL(alamat).pathname.slice(AKAR.pathname.length));
  const indeks = nama.endsWith("indeks.json");
  if (!indeks && !segar) {
    const lama = await tersimpan(alamat);
    if (lama) return lama;
  }
  const jaringan = unduh(nama).then(async respons => {
    if (respons.ok) await simpan(alamat, respons.clone());
    return respons;
  });
  if (!indeks) return jaringan;
  jaringan.catch(() => {});
  const hasil = await Promise.race([jaringan.catch(() => null), new Promise(s => setTimeout(s, TUNGGU_INDEKS, null))]);
  return hasil?.ok ? hasil : hasil?.status === 403 ? hasil : await tersimpan(alamat) ?? jaringan;
}

// Pengganti fetch untuk data, gambar, alat, dan audio. Permintaan yang sama pada saat bersamaan hanya dihitung sekali.
export async function ambilIsi(alamat, opsi = {}) {
  opsi.signal?.throwIfAborted?.();
  let janjiIsi = berjalan.get(alamat);
  if (!janjiIsi) {
    janjiIsi = ambil(alamat, opsi.cache === "reload").finally(() => berjalan.delete(alamat));
    berjalan.set(alamat, janjiIsi);
  }
  const respons = (await janjiIsi).clone();
  opsi.signal?.throwIfAborted?.();
  return respons;
}
