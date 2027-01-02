import { salin, cari } from "./bantu.js";
import { ambilIsi } from "./akses.js";

export function buatGambar(data, { pemuat, sinyal }) {
  const unsur = salin("tpl-gambar");
  let gambar = cari(unsur, "isi", "gambar");
  const kotak = cari(unsur, "isi", "gagal");
  const tombol = cari(unsur, "aksi", "ulang");
  const alamat = pemuat.alamatAset(data.berkas);
  gambar.alt = data.keterangan;
  gambar.width = data.lebar;
  gambar.height = data.tinggi;
  gambar.style.setProperty("--lebar-maks-gambar", `${2 * data.lebar}px`);
  gambar.style.setProperty("--rasio-gambar", String(data.lebar / data.tinggi));

  let status = "dimuat", percobaan = 0, dihentikan = false;
  let jeda, batas, lepas = () => {};
  const aktif = () => !dihentikan && !sinyal.aborted;

  function bersihkanWaktu() {
    clearTimeout(jeda);
    clearTimeout(batas);
  }

  function gagal() {
    if (!aktif() || status === "tampil") return;
    bersihkanWaktu();
    status = "gagal";
    gambar.hidden = true;
    kotak.hidden = false;
    // Jangan batalkan gambar yang masih memuat: hasilnya boleh tampil terlambat.
  }

  function ambil() {
    if (!aktif()) return;
    lepas();
    // Unsur baru membedakan peristiwa percobaan lama dari percobaan saat ini.
    if (gambar.hasAttribute("src")) {
      const pengganti = gambar.cloneNode(false);
      pengganti.removeAttribute("src");
      gambar.replaceWith(pengganti);
      gambar = pengganti;
    }
    percobaan++;
    gambar.hidden = false;
    function tampil() {
      if (!aktif()) return;
      bersihkanWaktu();
      status = "tampil";
      gambar.hidden = false;
      kotak.hidden = true;
    }
    function rusak() {
      if (!aktif() || status !== "dimuat") return;
      if (percobaan >= 3) gagal();
      else jeda = setTimeout(ambil, percobaan === 1 ? 1000 : 3000);
    }
    gambar.addEventListener("load", tampil, { once: true });
    gambar.addEventListener("error", rusak, { once: true });
    const saatIni = gambar;
    lepas = () => {
      saatIni.removeEventListener("load", tampil);
      saatIni.removeEventListener("error", rusak);
    };
    // Gambar diambil dengan tanda masuk, jadi tidak dapat langsung memakai alamatnya.
    (async () => {
      const respons = await ambilIsi(alamat);
      if (!respons.ok) throw new Error("Gambar tidak tersedia.");
      const isi = URL.createObjectURL(await respons.blob());
      const lepasIsi = () => URL.revokeObjectURL(isi);
      saatIni.addEventListener("load", lepasIsi, { once: true });
      saatIni.addEventListener("error", lepasIsi, { once: true });
      saatIni.src = isi;
    })().catch(() => { if (saatIni === gambar) rusak(); });
  }

  function mulai() {
    if (!aktif()) return;
    bersihkanWaktu();
    status = "dimuat";
    percobaan = 0;
    kotak.hidden = true;
    batas = setTimeout(gagal, 20000);
    ambil();
  }

  function ulang(peristiwa) {
    // Tombol berada di dalam label pilihan pada sebagian soal.
    peristiwa.preventDefault();
    peristiwa.stopPropagation();
    mulai();
  }

  function daring() { if (status !== "tampil") mulai(); }

  function selesai() {
    if (dihentikan) return;
    dihentikan = true;
    bersihkanWaktu();
    lepas();
    tombol.removeEventListener("click", ulang);
    window.removeEventListener("online", daring);
    sinyal.removeEventListener("abort", selesai);
  }

  tombol.addEventListener("click", ulang);
  window.addEventListener("online", daring);
  sinyal.addEventListener("abort", selesai, { once: true });
  mulai();
  return { unsur, keadaan: () => status, selesai };
}
