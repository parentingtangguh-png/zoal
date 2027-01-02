import { salin, cari } from "./bantu.js";
import { auth, db, akses, sidikKode, idBerkas } from "./akses.js";
import { doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, collection, serverTimestamp, Bytes } from "./pustaka-firebase.js";

const u = id => document.getElementById(id);
// Tanpa huruf dan angka yang mudah tertukar: 0 O 1 I L.
const HURUF = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const POLA_BERKAS = /(?:^|\/)((?:data|aset)\/(?:[A-Z]{3}\/)?(?:tp\/)?[^/]+\.(?:json|jpg|svg|html|mp3))$/;
const SERENTAK = 8, BATAS_TULIS = 19000, BARIS = 20, HARI = 86400000;
const tanggal = ms => new Date(ms).toLocaleDateString("id-ID", { dateStyle: "long" });
// wa.me memerlukan kode negara tanpa nol di depan.
const nomorWa = teks => teks.replace(/\D/g, "").replace(/^0/, "62");

function kodeBaru() {
  let hasil = "";
  while (hasil.length < 16) {
    const [acak] = crypto.getRandomValues(new Uint8Array(1));
    if (acak < 248) hasil += HURUF[acak % 31];
  }
  return hasil.match(/.{4}/g).join("-");
}

// Pesan muncul di dekat tombol yang ditekan. "tulis" diberikan ke pekerjaan untuk kabar kemajuan.
async function kerjakan(tempat, pekerjaan) {
  const tombol = [...document.querySelectorAll("main button")], tulis = pesan => { tempat.textContent = pesan; };
  tombol.forEach(t => { t.disabled = true; });
  tulis("Sebentar...");
  try { tulis(await pekerjaan(tulis) ?? ""); }
  catch (galat) {
    console.error(galat);
    tulis(galat.code === "resource-exhausted" ? "Jatah harian Firebase habis. Lanjutkan besok; yang sudah terkirim tidak dikirim ulang." : `Gagal: ${galat.message}`);
  } finally { tombol.forEach(t => { t.disabled = false; }); }
}
function saatKirim(id, pekerjaan) {
  const form = u(id);
  form.addEventListener("submit", peristiwa => { peristiwa.preventDefault(); kerjakan(form.querySelector("[role=status]"), tulis => pekerjaan(form.elements, tulis)); });
}

const tempatJual = doc(db, "pengaturan", "penjualan");
saatKirim("jual", async ({ harga, wa }) => {
  const nomor = nomorWa(wa.value);
  await setDoc(tempatJual, { harga: harga.value.trim(), wa: nomor });
  wa.value = nomor;
  return nomor ? "Halaman depan sudah diperbarui." : "Tersimpan. Tombol WhatsApp disembunyikan karena nomornya kosong.";
});

const pesanKode = kode => `Kode aktivasi Latihan SD Anda: ${kode}\n\nBuka ${new URL("./", location.href).href}, masuk dengan Google atau email, lalu masukkan kode ini. Akses berlaku 365 hari sejak kode diaktifkan.`;
// Tanpa nomor, WhatsApp meminta penerimanya dipilih.
const tautanKode = (kode, nomor = "") => `https://wa.me/${nomor}?text=${encodeURIComponent(pesanKode(kode))}`;
async function salinPesan(tombol, kode) {
  const semula = "Salin pesan";
  try { await navigator.clipboard.writeText(pesanKode(kode)); tombol.textContent = "Sudah disalin"; }
  catch { tombol.textContent = "Gagal menyalin"; }
  setTimeout(() => { tombol.textContent = semula; }, 2500);
}

let kodeSiap = "";
u("salin").addEventListener("click", () => salinPesan(u("salin"), kodeSiap));
saatKirim("buat-kode", async ({ catatan, nomor }) => {
  const nama = catatan.value.trim(), kode = kodeBaru();
  if (!nama) return "Isi nama pembeli dahulu.";
  // Kodenya ikut disimpan supaya dapat dikirim ulang. Hanya pengelola yang dapat membacanya.
  await setDoc(doc(db, "kode", await sidikKode(kode)), { kode, hari: 365, catatan: nama, dibuat_pada: serverTimestamp(), dipakai_oleh: null, dipakai_pada: null });
  kodeSiap = kode;
  u("untuk").textContent = nama;
  u("kode").textContent = kode;
  u("kirim").href = tautanKode(kode, nomorWa(nomor.value));
  catatan.value = nomor.value = "";
  u("siap").hidden = false;
  u("siap").focus();
  pembeli.unshift({ nama, kode, waktu: Date.now() });
  tampilkanDaftar();
});

let pembeli = [], semua = false;
// Membaca semua kode, akun, dan langganan: tiga pembacaan per pembeli setiap kali dimuat. Cukup untuk ratusan pembeli.
async function muatDaftar() {
  const [kode, pengguna, langganan] = await Promise.all(["kode", "pengguna", "langganan"].map(async nama => (await getDocs(collection(db, nama))).docs.map(d => ({ id: d.id, ...d.data() }))));
  const email = new Map(pengguna.map(p => [p.id, p.email])), akses = new Map(langganan.map(l => [l.id, l])), orang = new Map();
  pembeli = [];
  for (const k of kode.sort((a, b) => b.dibuat_pada - a.dibuat_pada)) {
    const baris = { nama: k.catatan, kode: k.kode, waktu: k.dibuat_pada.toMillis() };
    if (k.dipakai_oleh === null) { pembeli.push(baris); continue; }
    // Kode perpanjangan tidak menambah baris, karena orangnya sama.
    const lama = orang.get(k.dipakai_oleh);
    if (lama) { lama.nama ||= k.catatan; continue; }
    Object.assign(baris, { uid: k.dipakai_oleh, email: email.get(k.dipakai_oleh), akses: akses.get(k.dipakai_oleh) });
    orang.set(k.dipakai_oleh, baris);
    pembeli.push(baris);
  }
  for (const p of pengguna) if (!akses.has(p.id)) pembeli.push({ uid: p.id, email: p.email, waktu: p.setuju_pada.toMillis() });
  pembeli.sort((a, b) => b.waktu - a.waktu);
  tampilkanDaftar();
}
function keadaan(p) {
  if (!p.uid) return ["tunggu", `Kode belum dipakai, dibuat ${tanggal(p.waktu)}${p.kode ? "" : ". Kode lama, tidak bisa dikirim ulang. Buat kode baru jika pembeli masih perlu"}`];
  if (!p.akses) return ["tunggu", "Sudah punya akun, belum memakai kode"];
  const akhir = p.akses.mulai.toMillis() + p.akses.hari * HARI;
  if (p.akses.dibatalkan) return ["henti", "Aksesnya dihentikan"];
  return akhir > Date.now() ? ["aktif", `Aktif sampai ${tanggal(akhir)}`] : ["henti", `Habis ${tanggal(akhir)}`];
}
function barisPembeli(p) {
  const unsur = salin("tpl-pembeli"), [jenis, teks] = keadaan(p);
  unsur.dataset.status = jenis;
  cari(unsur, "isi", "nama").textContent = p.nama || p.email || "Tanpa nama";
  cari(unsur, "isi", "status").textContent = teks;
  cari(unsur, "isi", "email").textContent = p.nama && p.email || "";
  if (!p.uid && p.kode) {
    const kirim = cari(unsur, "isi", "kirim"), tombol = cari(unsur, "aksi", "salin");
    kirim.hidden = tombol.hidden = false;
    kirim.href = tautanKode(p.kode);
    tombol.addEventListener("click", () => salinPesan(tombol, p.kode));
  }
  if (p.akses) {
    const ubah = cari(unsur, "aksi", "ubah"), henti = p.akses.dibatalkan;
    let yakin = henti;
    ubah.hidden = false;
    ubah.textContent = henti ? "Buka lagi aksesnya" : "Hentikan akses";
    ubah.addEventListener("click", () => {
      if (!yakin) { yakin = true; ubah.textContent = "Ketuk lagi untuk menghentikan"; return; }
      kerjakan(u("pesan-daftar"), async () => {
        await updateDoc(doc(db, "langganan", p.uid), { dibatalkan: !henti });
        p.akses.dibatalkan = !henti;
        tampilkanDaftar();
        return `Akses ${p.nama || p.email} ${henti ? "dibuka lagi" : "dihentikan"}.`;
      });
    });
  }
  return unsur;
}
function tampilkanDaftar() {
  const kata = u("cari").value.trim().toLowerCase(), cocok = pembeli.filter(p => `${p.nama ?? ""} ${p.email ?? ""}`.toLowerCase().includes(kata));
  const hitung = jenis => pembeli.filter(p => keadaan(p)[0] === jenis).length;
  u("ringkas").textContent = `${hitung("aktif")} pembeli aktif, ${pembeli.filter(p => !p.uid).length} kode belum dipakai.`;
  u("daftar").replaceChildren(...(semua ? cocok : cocok.slice(0, BARIS)).map(barisPembeli));
  u("kosong").hidden = cocok.length > 0;
  u("kosong").textContent = kata ? "Tidak ada nama atau email yang cocok." : "Belum ada pembeli.";
  u("semua").hidden = semua || cocok.length <= BARIS;
  u("semua").textContent = `Tampilkan semua (${cocok.length})`;
}
u("cari").addEventListener("input", tampilkanDaftar);
u("semua").addEventListener("click", () => { semua = true; tampilkanDaftar(); });
u("muat").addEventListener("click", () => kerjakan(u("pesan-daftar"), muatDaftar));

const sidikIsi = async isi => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", isi)).slice(0, 8), x => x.toString(16).padStart(2, "0")).join("");

saatKirim("unggah", async ({ folder }, tulis) => {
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
    catch (galat) { console.error(galat); u("status").textContent = "Tidak dapat tersambung ke Firebase. Muat ulang halaman."; return; }
  }
  u("masuk").hidden = Boolean(orang);
  u("bukan").hidden = !orang || boleh;
  u("uid").textContent = orang?.uid ?? "";
  u("alat").hidden = !boleh;
  u("status").textContent = boleh ? `Masuk sebagai ${orang.email}.` : "";
  if (boleh) try {
    const jual = (await getDoc(tempatJual)).data(), form = u("jual").elements;
    form.harga.value = jual?.harga ?? "";
    form.wa.value = jual?.wa ?? "";
  } catch (galat) { console.error(galat); u("jual").querySelector("[role=status]").textContent = "Harga dan nomor WhatsApp belum dapat dimuat. Muat ulang halaman."; }
  if (boleh) await kerjakan(u("pesan-daftar"), muatDaftar);
}
u("masuk").addEventListener("click", () => kerjakan(u("status"), akses.masukGoogle));
akses.pantau(tampil);
tampil();
