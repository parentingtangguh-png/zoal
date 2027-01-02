// Menguji seluruh alur di simulator: node langganan/uji-alur.cjs FOLDER_TERBITAN FOLDER_BANK ALAT_BANTU [FOLDER_FOTO]
const { chromium } = require("playwright"), path = require("path"), fs = require("fs");
const [terbitan, bank, bantu, foto] = process.argv.slice(2).map(x => path.resolve(x));
const { catatan, uji, peladen, semua, ke, kerjakan } = require(bantu);
const A = "http://127.0.0.1:9099", F = "http://127.0.0.1:8085/v1/projects/demo-zoal/databases/(default)/documents";
const api = async (u, o = {}) => (await fetch(u, { ...o, headers: { Authorization: "Bearer owner", "Content-Type": "application/json" } })).json();
const ubah = (jalur, isi) => api(`${F}/${jalur}?${Object.keys(isi).map(k => "updateMask.fieldPaths=" + k).join("&")}`, { method: "PATCH", body: JSON.stringify({ fields: isi }) });
const judul = (p, teks) => p.waitForFunction(t => document.querySelector("#isi h1")?.textContent === t && !document.getElementById("isi").hasAttribute("aria-busy"), teks, { timeout: 15000 });
const potret = async (p, n) => { if (foto) await p.screenshot({ path: `${foto}/${n}.png`, fullPage: true }); };
const mundur = hari => ({ mulai: { timestampValue: new Date(Date.now() - hari * 864e5).toISOString() } });
(async () => {
  await fetch(`${A}/emulator/v1/projects/demo-zoal/accounts`, { method: "DELETE", headers: { Authorization: "Bearer owner" } });
  await fetch("http://127.0.0.1:8085/emulator/v1/projects/demo-zoal/databases/(default)/documents", { method: "DELETE" });
  const S = await peladen(terbitan), b = await chromium.launch(), galat = [];
  const buka = async () => { const c = await b.newContext({ viewport: { width: 360, height: 760 } }), p = await c.newPage(); p.setDefaultTimeout(12000); p.on("pageerror", e => galat.push(String(e))); p.on("console", m => m.type() === "error" && galat.push(m.text())); return [c, p]; };
  const [cp, p] = await buka(), [cr, r] = await buka();

  await p.goto(S.U); await judul(p, "Temukan yang belum dikuasai anak, lalu latih sampai bisa"); await potret(p, "1-masuk"); uji("tombol WhatsApp tersembunyi tanpa nomor", await p.isHidden("[data-isi=wa]"));
  uji("bank soal tidak ada di situs", (await fetch(S.U + "data/indeks.json")).status, 404);
  await p.fill("[name=email]", "ibu@contoh.id"); await p.fill("[name=sandi]", "rahasia123"); await p.click("button[value=daftar]");
  await judul(p, "Periksa email Anda");
  await p.click("[data-aksi=periksa]"); await p.waitForFunction(() => document.querySelector("[data-isi=pesan]").textContent.startsWith("Tautannya belum"));
  const { oobCodes } = await api(`${A}/emulator/v1/projects/demo-zoal/oobCodes`); await fetch(oobCodes.at(-1).oobLink);
  await p.click("[data-aksi=periksa]"); await judul(p, "Syarat dan privasi"); await potret(p, "2-syarat");
  await p.click("[data-aksi=setuju]"); await judul(p, "Masukkan kode aktivasi"); await potret(p, "3-aktivasi");
  await p.fill("[name=kode]", "SALAH-SALAH"); await p.click(".kode-aktivasi:has([name=kode]) button"); await p.waitForFunction(() => /tidak berlaku/.test(document.querySelector(".kode-aktivasi:has([name=kode]) [data-isi=pesan]").textContent));
  console.log("daftar, verifikasi, syarat: selesai");

  // Jendela Google tidak dapat diuji di simulator tanpa apis.google.com, jadi pengelola uji masuk dengan email.
  const { localId } = await api(`${A}/identitytoolkit.googleapis.com/v1/projects/demo-zoal/accounts`, { method: "POST", body: JSON.stringify({ email: "romo@contoh.id", password: "rahasia123", emailVerified: true }) });
  await r.goto(S.U); await judul(r, "Temukan yang belum dikuasai anak, lalu latih sampai bisa"); await r.fill("[name=email]", "romo@contoh.id"); await r.fill("[name=sandi]", "salah1234"); await r.click("button[value=masuk]");
  await r.waitForFunction(() => /tidak cocok/.test(document.querySelector("[data-isi=pesan]").textContent));
  await r.fill("[name=sandi]", "rahasia123"); await r.click("button[value=masuk]"); await judul(r, "Syarat dan privasi");
  await r.goto(S.U + "pengelola.html");
  await r.waitForSelector("#bukan:not([hidden])"); uji("alat pengelola tersembunyi", await r.isHidden("#alat"));
  uji("ID akun tampil", await r.textContent("#uid"), localId);
  await ubah("pengelola/" + localId, { ya: { booleanValue: true } });
  await r.reload(); await r.waitForSelector("#alat:not([hidden])");
  await r.click("#unggah >> xpath=ancestor::details/summary"); const mulai = Date.now(); await r.setInputFiles("[name=folder]", bank); await r.click("#unggah button");
  await r.waitForFunction(() => /^(Selesai|Gagal)/.test(document.querySelector("#unggah [role=status]").textContent), null, { timeout: 90000 });
  console.log("unggah:", await r.textContent("#unggah [role=status]"), Math.round((Date.now() - mulai) / 1000) + " detik");
  await r.click("#unggah button"); await r.waitForFunction(() => /^Selesai\. 0 berkas/.test(document.querySelector("#unggah [role=status]").textContent), null, { timeout: 30000 });
  const buatKode = async (nama, nomor = "") => { const lama = await r.textContent("#kode"); await r.fill("[name=catatan]", nama); await r.fill("[name=nomor]", nomor); await r.click("#buat-kode button"); await r.waitForFunction(x => document.getElementById("kode").textContent !== x, lama); await r.waitForSelector("#buat-kode button:enabled"); return r.textContent("#kode"); };
  const kode = ["", await buatKode("Ibu Kedua"), await buatKode("Ibu Ketiga")]; uji("tanpa nomor, penerima dipilih di WhatsApp", /^https:\/\/wa\.me\/\?text=/.test(await r.getAttribute("#kirim", "href"))); await potret(r, "4-pengelola");
  await r.click("#jual >> xpath=ancestor::details/summary");

  await r.fill("#jual [name=harga]", "Rp129.000 untuk satu tahun"); await r.fill("#jual [name=wa]", "0812-3456-789"); await r.click("#jual button"); await r.waitForFunction(() => /diperbarui/.test(document.querySelector("#jual [role=status]").textContent));
  const terkirim = await buatKode("Ibu Contoh", "0813 1111 2222"); await potret(r, "4b-pengelola"); uji("nomor pembeli dipakai", (await r.getAttribute("#kirim", "href")).startsWith("https://wa.me/6281311112222?")); uji("kode baru langsung di daftar", await r.textContent("#daftar li:first-child [data-isi=nama]"), "Ibu Contoh"); uji("pesan memuat kode", decodeURIComponent(await r.getAttribute("#kirim", "href")).includes(terkirim));
  const [, t] = await buka(); await t.goto(S.U); await t.waitForSelector("[data-isi=wa]:not([hidden])"); uji("nomor WhatsApp", /^https:\/\/wa\.me\/628123456789\?/.test(await t.getAttribute("[data-isi=wa]", "href")));
  uji("harga tampil", await t.textContent("[data-isi=harga]"), "Rp129.000"); uji("harga per hari", await t.textContent("[data-isi=harga-harian]"), "Kurang dari Rp400 sehari, untuk semua anak di rumah."); uji("tulisan tanya harga hilang", await t.isHidden(".jual-tanpa-harga"));
  uji("semua gambar termuat", await t.evaluate(async () => { const g = [...document.querySelectorAll("#isi img")]; g.forEach(x => { x.loading = "eager"; }); await Promise.all(g.map(x => x.decode())); return g.length > 4 && g.every(x => x.naturalWidth > 0); }));
  await t.click("[data-wadah=contoh] .pilihan:nth-child(1)"); uji("contoh salah", await t.getAttribute("#isi .hasil", "data-status"), "salah"); await t.click("[data-wadah=contoh] .pilihan:nth-child(3)"); uji("contoh benar", await t.getAttribute("#isi .hasil", "data-status"), "benar");
  await t.click("[data-wadah=kelas-pilihan] label:nth-child(6)"); uji("semua tombol WhatsApp membawa kelas", await t.evaluate(() => { const a = [...document.querySelectorAll("#isi [data-isi=wa]")]; return a.length > 3 && a.every(x => !x.hidden && x.href.startsWith("https://wa.me/628123456789?")) && a.filter(x => x.href.endsWith("VI")).length >= 4; })); await potret(t, "1b-depan");
  await t.click("[data-aksi=ke-masuk]"); uji("menuju bagian masuk", await t.evaluate(() => document.activeElement.dataset.bagian), "masuk"); uji("tidak melebar halaman depan", await t.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.reload(); await judul(p, "Masukkan kode aktivasi"); await p.waitForSelector("[data-isi=wa]:not([hidden])"); await potret(p, "3b-aktivasi");
  await p.fill("[name=kode]", terkirim.toLowerCase().replaceAll("-", " ")); await p.click(".kode-aktivasi:has([name=kode]) button"); await judul(p, "Pilih latihan"); await potret(p, "5-beranda");
  const soal = [...semua(bank, "").filter(x => x.s.id.startsWith("SOAL-MTK-A-BIL-01")), ...semua(bank, "ING/")].map(x => x.s);
  const pilih = [soal[0], soal.find(s => s.gambar && !Array.isArray(s.gambar)), ...["PG", "PGK", "UR", "IS"].map(t => soal.find(s => s.id.includes("-ING-") && s.bentuk === t)), soal.find(s => s.naskah), soal.find(s => s.pilihan.some(x => x.gambar))].filter(Boolean);
  for (const s of pilih) for (const ok of [false, true]) { await ke(p, s.id); if (await p.isVisible("#isi .hasil")) await p.click("[data-aksi=lagi]"); await kerjakan(p, s, ok); uji(`${s.id} ${ok}`, await p.getAttribute("#isi .hasil", "data-status"), ok ? "benar" : "salah"); }
  const bersuara = soal.find(s => s.naskah); await ke(p, bersuara.id); await p.click("[data-aksi=dengarkan]"); await p.waitForFunction(() => document.querySelector("[data-aksi=dengarkan]").textContent === "Berhenti");
  console.log("soal dikerjakan:", pilih.length);

  await p.waitForTimeout(800); await cp.setOffline(true); await p.reload();
  await ke(p, bersuara.id); uji("luring: soal tersimpan terbuka", await p.isVisible("#isi .soal"));
  await p.evaluate(() => { const c = JSON.parse(localStorage["zoal.akses"]); c.diperiksa -= 8 * 864e5; localStorage["zoal.akses"] = JSON.stringify(c); });
  await p.reload(); await judul(p, "Perlu internet sebentar"); await cp.setOffline(false);
  await p.evaluate(() => { location.hash = "#/orang-tua"; }); await p.reload(); await judul(p, "Untuk orang tua"); await potret(p, "6-akun");

  const uid = await p.evaluate(() => JSON.parse(localStorage["zoal.akses"]).uid);
  await ubah("langganan/" + uid, mundur(345)); await p.reload(); await judul(p, "Untuk orang tua"); uji("pengingat 20 hari", /^Sisa 20 hari/.test(await p.textContent("[data-isi=pengingat]")));
  await p.click("[data-bagian=kode-baru] summary"); await p.fill("[name=kode]", kode[1]); await p.click(".kode-aktivasi:has([name=kode]) button");
  await p.waitForFunction(() => document.querySelector("[data-isi=pengingat]")?.hidden); uji("perpanjang menyambung", (await api(`${F}/langganan/${uid}`)).fields.hari.integerValue, "730");
  await ubah("langganan/" + uid, mundur(731)); await p.reload(); await judul(p, "Masa akses sudah habis"); await potret(p, "7-habis");
  uji("simpanan soal dihapus", await p.evaluate(() => caches.has("zoal-soal")), false);
  uji("kemajuan tetap ada", await p.evaluate(() => Boolean(localStorage["zoal.kemajuan.ING"])));
  await p.fill("[name=kode]", kode[1]); await p.click(".kode-aktivasi:has([name=kode]) button"); await p.waitForFunction(() => /tidak berlaku/.test(document.querySelector(".kode-aktivasi:has([name=kode]) [data-isi=pesan]").textContent));
  await p.fill("[name=kode]", kode[2]); await p.click(".kode-aktivasi:has([name=kode]) button"); await judul(p, "Untuk orang tua");

  await r.click("#muat"); await r.waitForSelector("#daftar [data-status=aktif]"); await potret(r, "8-daftar"); uji("satu baris per pembeli", await r.locator("#daftar [data-status=aktif]").count(), 1);
  await r.fill("#cari", "tidak ada"); uji("pencarian kosong", await r.isVisible("#kosong")); await r.fill("#cari", "IBU@contoh"); uji("cari lewat email", await r.locator("#daftar li").count(), 1);
  await r.click("#daftar [data-aksi=ubah]"); uji("menghentikan perlu dua ketukan", await r.locator("#daftar [data-status=aktif]").count(), 1); await r.click("#daftar [data-aksi=ubah]"); await r.waitForSelector("#daftar [data-status=henti]");
  await p.reload(); await judul(p, "Akses dihentikan");
  await p.click("[data-aksi=keluar]"); await judul(p, "Temukan yang belum dikuasai anak, lalu latih sampai bisa");
  for (const [n, h] of [["pelanggan", p], ["pengelola", r]]) uji("tidak melebar " + n, await h.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  const wajar = /ERR_INTERNET_DISCONNECTED|status of 40[034]|Could not reach|permission|apis\.google\.com|HTTP error has no status/i;
  uji("galat konsol", galat.filter(g => !wajar.test(g)).slice(0, 5), []);
  console.log("PEMERIKSAAN", catatan.n, "GAGAL", catatan.g); process.exit(catatan.g ? 1 : 0);
})().catch(e => { console.error(String(e).slice(0, 900)); process.exit(1); });
