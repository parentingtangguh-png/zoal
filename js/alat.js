import { salin, cari } from "./bantu.js";
import { ambilIsi } from "./akses.js";

const alamatBingkai = new URL("../bingkai.html", import.meta.url).href;

export function buatAlat(soal, { pemuat, sinyal, terimaJawaban }) {
  const unsur = salin("tpl-alat");
  const memuat = cari(unsur, "isi", "memuat");
  const kotak = cari(unsur, "isi", "gagal");
  const tombol = cari(unsur, "aksi", "ulang");
  let bingkai = cari(unsur, "isi", "bingkai");
  const contoh = bingkai.cloneNode(false);
  const alamat = pemuat.alamatAset(soal.alat.berkas);
  const mengirim = soal.alat.mengirim_jawaban;
  const batasi = !mengirim && soal.pilihan.length > 0;
  const tampilan = window.visualViewport;
  let status = "dimuat", tinggi = 360, percobaan = 0;
  let dihentikan = false, sudahMenjawab = false;
  let batas, batasLoad, jeda, saatIni, teksBerhasil;
  const aktif = () => !dihentikan && !sinyal.aborted;

  function ukuran() {
    if (!aktif()) return;
    const layar = tampilan ? tampilan.height * tampilan.scale : window.innerHeight;
    const nilai = batasi ? Math.min(tinggi, Math.max(1, Math.floor(layar - 16))) : tinggi;
    const ukuranBaru = `${nilai}px`;
    if (bingkai.style.height !== ukuranBaru) bingkai.style.setProperty("height", ukuranBaru);
  }

  function bersihkanWaktu() {
    clearTimeout(batas);
    clearTimeout(batasLoad);
    clearTimeout(jeda);
  }

  const berlaku = p => aktif() && p === saatIni;

  function lepasPercobaan() {
    const p = saatIni;
    saatIni = null;
    if (!p) return;
    p.pengendali.abort();
    p.baru?.removeEventListener("load", p.selesaiLoad);
    p.jendela?.removeEventListener("message", p.pesan);
  }

  function gagalkan() {
    if (!aktif()) return;
    bersihkanWaktu();
    lepasPercobaan();
    teksBerhasil = undefined;
    status = "gagal";
    bingkai.inert = true;
    bingkai.hidden = true;
    memuat.hidden = true;
    kotak.hidden = false;
  }

  function percobaanGagal(p) {
    if (!berlaku(p) || status !== "dimuat") return;
    lepasPercobaan();
    clearTimeout(batasLoad);
    if (percobaan >= 3) gagalkan();
    else jeda = setTimeout(ambil, percobaan === 1 ? 1000 : 3000);
  }

  async function ambil() {
    if (!aktif()) return;
    lepasPercobaan();
    clearTimeout(batasLoad);
    percobaan++;
    const p = { pengendali: new AbortController() };
    saatIni = p;
    try {
      if (teksBerhasil !== undefined) p.teks = teksBerhasil;
      else {
        const opsi = { signal: p.pengendali.signal };
        if (percobaan > 1) opsi.cache = "reload";
        const respons = await ambilIsi(alamat, opsi);
        if (respons.status !== 200) throw new Error("Alat tidak tersedia.");
        p.teks = await respons.text();
        if (!p.teks.includes("tinggi_alat")) throw new Error("Penanda alat tidak ada.");
      }
      if (!berlaku(p)) return;
      const baru = contoh.cloneNode(false);
      p.baru = baru;
      baru.title = "Alat soal";
      baru.inert = true;
      p.selesaiLoad = () => {
        if (!berlaku(p) || status !== "dimuat") return;
        try {
          const dokumen = baru.contentDocument;
          if (!dokumen?.documentElement.hasAttribute("data-bingkai-alat") || !dokumen.body)
            throw new Error("Bingkai tidak sah.");
          const dalam = dokumen.createElement("iframe");
          p.dalam = dalam;
          dalam.setAttribute("sandbox", "allow-scripts");
          dalam.title = soal.alat.keterangan;
          dalam.srcdoc = p.teks;
          p.jendela = baru.contentWindow;
          p.pesan = peristiwa => pesan(p, peristiwa);
          p.jendela.addEventListener("message", p.pesan);
          dokumen.body.append(dalam);
          batasLoad = setTimeout(() => percobaanGagal(p), 3000);
        } catch { percobaanGagal(p); }
      };
      baru.addEventListener("load", p.selesaiLoad, { once: true });
      baru.src = alamatBingkai;
      const lama = bingkai;
      bingkai = baru;
      ukuran();
      lama.replaceWith(baru);
    } catch { percobaanGagal(p); }
  }

  function mulaiLagi() {
    if (!aktif()) return;
    bersihkanWaktu();
    lepasPercobaan();
    sudahMenjawab = false;
    percobaan = 0;
    tinggi = 360;
    status = "dimuat";
    memuat.hidden = false;
    kotak.hidden = true;
    batas = setTimeout(() => { if (status === "dimuat") gagalkan(); }, 25000);
    ambil();
  }

  function pesan(p, peristiwa) {
    if (!berlaku(p) || !p.dalam?.contentWindow ||
        peristiwa.source !== p.dalam.contentWindow || peristiwa.origin !== "null") return;
    const data = peristiwa.data;
    if (!data || typeof data !== "object" || Array.isArray(data) || data.id_soal !== soal.id) return;
    if (data.jenis === "tinggi_alat") {
      if (!Number.isFinite(data.tinggi) || data.tinggi < 100 || data.tinggi > 3000) return;
      tinggi = data.tinggi;
      ukuran();
      if (status === "dimuat") {
        bersihkanWaktu();
        teksBerhasil = p.teks;
        status = "siap";
        memuat.hidden = true;
        bingkai.inert = false;
      }
    } else if (data.jenis === "jawaban_soal" && mengirim && status === "siap" &&
        !sudahMenjawab && data.versi === soal.versi) {
      sudahMenjawab = true;
      terimaJawaban(data.jawaban);
    }
  }

  function daring() { if (status === "gagal") mulaiLagi(); }
  function selesai() {
    if (dihentikan) return;
    dihentikan = true;
    bersihkanWaktu();
    lepasPercobaan();
    teksBerhasil = undefined;
    tombol.removeEventListener("click", mulaiLagi);
    window.removeEventListener("online", daring);
    window.removeEventListener("resize", ukuran);
    tampilan?.removeEventListener("resize", ukuran);
    sinyal.removeEventListener("abort", selesai);
  }

  tombol.addEventListener("click", mulaiLagi);
  window.addEventListener("online", daring);
  if (batasi) {
    window.addEventListener("resize", ukuran);
    tampilan?.addEventListener("resize", ukuran);
  }
  sinyal.addEventListener("abort", selesai, { once: true });
  mulaiLagi();
  return { unsur, keadaan: () => status, mulaiLagi, gagalkan, selesai };
}
