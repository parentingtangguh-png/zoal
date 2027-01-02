import { auth, db, akses, sidikKode, idBerkas } from "./akses.js";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, query, where, limit, writeBatch, serverTimestamp, Bytes } from "./pustaka-firebase.js";

const u = id => document.getElementById(id);
// Tanpa huruf dan angka yang mudah tertukar: 0 O 1 I L.
const HURUF = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const POLA_BERKAS = /(?:^|\/)((?:data|aset)\/(?:[A-Z]{3}\/)?(?:tp\/)?[^/]+\.(?:json|jpg|svg|html|mp3))$/;
const SERENTAK = 8, BATAS_TULIS = 19000;
const tulis = pesan => { u("status").textContent = pesan; };
let pelanggan = null;

function kodeBaru() {
  let hasil = "";
  while (hasil.length < 16) {
    const [acak] = crypto.getRandomValues(new Uint8Array(1));
    if (acak < 248) hasil += HURUF[acak % 31];
  }
  return hasil.match(/.{4}/g).join("-");
}

async function kerjakan(form, pekerjaan) {
  const tombol = [...document.querySelectorAll("main button")];
  tombol.forEach(t => { t.disabled = true; });
  tulis("Sebentar...");
  try { tulis(await pekerjaan(form?.elements) ?? ""); }
  catch (galat) {
    console.error(galat);
    tulis(galat.code === "resource-exhausted" ? "Jatah harian Firebase habis. Lanjutkan besok; yang sudah terkirim tidak dikirim ulang." : `Gagal: ${galat.message}`);
  } finally { tombol.forEach(t => { t.disabled = false; }); }
}
function saatKirim(id, pekerjaan) {
  u(id).addEventListener("submit", peristiwa => { peristiwa.preventDefault(); kerjakan(u(id), pekerjaan); });
}

const kodeDoc = catatan => ({ hari: 365, catatan, dibuat_pada: serverTimestamp(), dipakai_oleh: null, dipakai_pada: null });

async function muatPermintaan() {
  const hasil = (await getDocs(query(collection(db, "permintaan"), where("kode", "==", null)))).docs
    .map(d => ({ uid: d.id, ...d.data() })).sort((a, b) => a.pada.toMillis() - b.pada.toMillis());
  u("kosong").hidden = hasil.length > 0;
  u("permintaan").replaceChildren(...hasil.map(x => {
    const butir = document.createElement("li"), isi = document.createElement("p"), aksi = document.createElement("div");
    isi.textContent = `${x.nama}, ${x.email}, ${x.pada.toDate().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}`;
    aksi.className = "baris-aksi";
    const tombol = (teks, kelas, pekerjaan) => {
      const t = document.createElement("button");
      Object.assign(t, { type: "button", textContent: teks, className: kelas });
      t.addEventListener("click", () => kerjakan(null, async () => { const pesan = await pekerjaan(); await muatPermintaan(); return pesan; }));
      aksi.append(t);
    };
    tombol("Setujui", "", async () => {
      const kode = kodeBaru(), kumpulan = writeBatch(db);
      kumpulan.set(doc(db, "kode", await sidikKode(kode)), kodeDoc(x.email));
      kumpulan.update(doc(db, "permintaan", x.uid), { kode });
      await kumpulan.commit();
      return `${x.email} disetujui.`;
    });
    tombol("Tolak", "tombol-sekunder", async () => { await deleteDoc(doc(db, "permintaan", x.uid)); return `Permintaan ${x.email} ditolak.`; });
    butir.append(isi, aksi);
    return butir;
  }));
}
u("segarkan").addEventListener("click", () => kerjakan(null, muatPermintaan));
const tempatBayar = doc(db, "pengaturan", "pembayaran");
saatKirim("bayar", async ({ petunjuk, wa }) => {
  // wa.me memerlukan kode negara tanpa nol di depan.
  const nomor = wa.value.replace(/\D/g, "").replace(/^0/, "62");
  await setDoc(tempatBayar, { petunjuk: petunjuk.value.trim(), wa: nomor });
  wa.value = nomor;
  return "Cara membayar tersimpan.";
});

saatKirim("buat-kode", async ({ banyak, catatan }) => {
  const kode = Array.from({ length: Number(banyak.value) }, kodeBaru), kumpulan = writeBatch(db);
  for (const k of kode)
    kumpulan.set(doc(db, "kode", await sidikKode(k)), kodeDoc(catatan.value.trim()));
  await kumpulan.commit();
  u("kode").textContent = kode.join("\n");
  u("ingat").hidden = false;
  // Satu kode untuk satu pembeli dapat langsung dikirim. Penerimanya dipilih di WhatsApp.
  u("kirim").hidden = kode.length > 1;
  u("kirim").href = `https://wa.me/?text=${encodeURIComponent(`Kode aktivasi Latihan SD Anda: ${kode[0]}\n\nBuka ${new URL("./", location.href).href}, masuk dengan Google atau email, lalu masukkan kode ini. Akses berlaku 365 hari sejak kode diaktifkan.`)}`;
  return `${kode.length} kode siap dipakai.`;
});

async function tampilkanPelanggan() {
  const isi = (await getDoc(doc(db, "langganan", pelanggan.uid))).data();
  u("ubah").hidden = !isi;
  if (!isi) { u("pelanggan").textContent = `${pelanggan.email}: belum mengaktifkan kode.`; return; }
  const akhir = new Date(isi.mulai.toMillis() + isi.hari * 86400000);
  u("pelanggan").textContent = `${pelanggan.email}: ${isi.dibatalkan ? "dihentikan" : akhir > new Date() ? "aktif" : "habis"}, berakhir ${akhir.toLocaleDateString("id-ID", { dateStyle: "long" })}.`;
  u("ubah").textContent = isi.dibatalkan ? "Buka lagi aksesnya" : "Hentikan aksesnya";
  pelanggan.dibatalkan = isi.dibatalkan;
}
saatKirim("cari", async ({ email }) => {
  pelanggan = null;
  u("ubah").hidden = true;
  u("pelanggan").textContent = "";
  const hasil = await getDocs(query(collection(db, "pengguna"), where("email", "==", email.value.trim().toLowerCase()), limit(1)));
  if (hasil.empty) return "Email itu belum terdaftar.";
  pelanggan = { uid: hasil.docs[0].id, email: hasil.docs[0].data().email };
  await tampilkanPelanggan();
});
u("ubah").addEventListener("click", () => kerjakan(null, async () => {
  await updateDoc(doc(db, "langganan", pelanggan.uid), { dibatalkan: !pelanggan.dibatalkan });
  await tampilkanPelanggan();
}));

const sidikIsi = async isi => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", isi)).slice(0, 8), x => x.toString(16).padStart(2, "0")).join("");

saatKirim("unggah", async ({ folder }) => {
  const berkas = new Map();
  for (const f of folder.files) {
    const nama = POLA_BERKAS.exec(f.webkitRelativePath)?.[1];
    if (!nama) continue;
    if (berkas.has(nama)) throw new Error(`Ada dua salinan ${nama}. Pilih folder yang lebih tepat.`);
    berkas.set(nama, f);
  }
  if (!berkas.has("data/indeks.json")) throw new Error("Folder ini tidak memuat data/indeks.json.");
  const tempat = doc(db, "catatan", "unggahan"), lama = await getDoc(tempat);
  const daftar = lama.exists() ? JSON.parse(new TextDecoder().decode(lama.data().isi.toUint8Array())) : {};
  const simpanDaftar = () => setDoc(tempat, { isi: Bytes.fromUint8Array(new TextEncoder().encode(JSON.stringify(daftar))), pada: serverTimestamp() });
  const kirim = [];
  for (const [nama, f] of berkas) {
    const isi = new Uint8Array(await f.arrayBuffer()), sidik = await sidikIsi(isi);
    if (isi.length > 1000000) throw new Error(`${nama} terlalu besar.`);
    if (daftar[nama] !== sidik) kirim.push({ nama, f, sidik });
  }
  // Indeks dikirim paling akhir, supaya tidak pernah menunjuk berkas yang belum ada.
  const tahap = n => n.endsWith("indeks.json") ? 2 : n.startsWith("data/") ? 1 : 0;
  const batang = u("batang");
  batang.hidden = false;
  batang.max = kirim.length || 1;
  let selesai = 0;
  try {
    for (const t of [0, 1, 2]) {
      const antrean = kirim.filter(x => tahap(x.nama) === t);
      await Promise.all(Array.from({ length: SERENTAK }, async () => {
        for (let x; selesai < BATAS_TULIS && (x = antrean.shift());) {
          await setDoc(doc(db, "berkas", idBerkas(x.nama)), { isi: Bytes.fromUint8Array(new Uint8Array(await x.f.arrayBuffer())) });
          daftar[x.nama] = x.sidik;
          batang.value = ++selesai;
          tulis(`Mengunggah ${selesai} dari ${kirim.length}...`);
        }
      }));
    }
    // Yang tidak ada lagi di folder dihapus setelah indeks baru terpasang.
    let dihapus = 0;
    if (selesai === kirim.length) for (const nama of Object.keys(daftar)) if (!berkas.has(nama)) {
      await deleteDoc(doc(db, "berkas", idBerkas(nama)));
      delete daftar[nama];
      dihapus++;
    }
    return `Selesai. ${selesai} berkas dikirim, ${berkas.size - kirim.length} tidak berubah, ${dihapus} dihapus.`;
  } finally { await simpanDaftar(); }
});

async function tampil() {
  await akses.siap();
  const orang = auth.currentUser;
  let boleh = false;
  if (orang?.emailVerified) {
    try { boleh = (await getDoc(doc(db, "pengelola", orang.uid))).exists(); }
    catch (galat) { console.error(galat); tulis("Tidak dapat tersambung ke Firebase. Muat ulang halaman."); return; }
  }
  u("masuk").hidden = Boolean(orang);
  u("bukan").hidden = !orang || boleh;
  u("uid").textContent = orang?.uid ?? "";
  u("alat").hidden = !boleh;
  tulis(boleh ? `Masuk sebagai ${orang.email}.` : "");
  if (boleh) try {
    const bayar = (await getDoc(tempatBayar)).data(), form = u("bayar").elements;
    form.petunjuk.value = bayar?.petunjuk ?? "";
    form.wa.value = bayar?.wa ?? "";
    await muatPermintaan();
  } catch (galat) { console.error(galat); tulis("Daftar permintaan belum dapat dimuat. Ketuk Muat ulang daftar."); }
}
u("masuk").addEventListener("click", () => kerjakan(null, akses.masukGoogle));
akses.pantau(tampil);
tampil();
