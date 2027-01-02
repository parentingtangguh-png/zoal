import { cari } from "./bantu.js";

// Jumlah soal per kelas I sampai VI, dihitung dari data/*/indeks.json pada 2 Januari 2027.
const MAPEL = [
  ["Matematika", [213, 313, 330, 426, 414, 360], "#1769D2"],
  ["Pendidikan Agama Islam", [186, 180, 186, 186, 198, 186], "#7A45C6"],
  ["Bahasa Indonesia", [129, 117, 174, 168, 270, 138], "#C2347A"],
  ["Pendidikan Pancasila", [117, 159, 114, 162, 126, 162], "#A83F00"],
  ["IPAS", [0, 0, 168, 198, 210, 168], "#100E33"],
  ["Bahasa Inggris", [0, 0, 180, 180, 180, 180], "#3A2FA0"],
];
const KELAS = ["I", "II", "III", "IV", "V", "VI"];

// Dari bank soal. Pembahasannya disingkat.
const CONTOH = [
  {
    mapel: "Matematika", kelas: "III", gambar: ["jual/stiker.svg", 368, 120, "Empat kotak dari kiri ke kanan. Setiap kotak berisi stiker, dan banyaknya berubah menurut pola."],
    tanya: "Perhatikan banyak stiker dari kotak paling kiri ke kotak paling kanan. Keterangan mana yang sesuai dengan polanya?",
    pilihan: ["Selalu berkurang 4", "Selalu bertambah 2", "Selalu bertambah 3", "Selalu bertambah 4"], kunci: 2,
    bahas: "Banyak stiker dari kiri ke kanan adalah 2, 5, 8, dan 11. Dari 2 ke 5 bertambah 3, dari 5 ke 8 bertambah 3, dari 8 ke 11 bertambah 3. Jadi, polanya selalu bertambah 3.",
  },
  {
    mapel: "Bahasa Inggris", kelas: "III", gambar: ["jual/sepeda.jpg", 900, 600, "Gambar satu sepeda merah."],
    bacaan: "Rani: What color is your bicycle?\nBudi: ...",
    tanya: "Pilih balasan yang tepat untuk melengkapi percakapan. Lihat gambarnya.",
    pilihan: ["It is blue.", "It is new.", "It is green.", "It is red."], kunci: 3,
    bahas: "What color menanyakan warna, dan sepeda pada gambar berwarna merah.",
  },
  {
    mapel: "Pancasila", kelas: "II", gambar: ["jual/kue.jpg", 900, 600, "Rian dan adiknya duduk berhadapan. Di tengah meja ada piring berisi empat kue yang sama besar."],
    bacaan: "Sila kelima berisi nilai keadilan. Di rumah, keadilan tampak saat berbagi dengan adil. Semua kue pada gambar untuk Rian dan adiknya berdua.",
    tanya: "Perilaku Rian yang mana sesuai dengan sila kelima?",
    pilihan: ["Mengambil tiga dan memberi satu kue", "Menyimpan keempat kue untuk besok", "Mengambil dua dan memberi dua kue"], kunci: 2,
    bahas: "Pada gambar ada empat kue. Empat kue untuk berdua menjadi dua kue untuk setiap anak.",
  },
];

const angka = n => n.toLocaleString("id-ID");
function buat(nama, isi = {}, ...anak) {
  const unsur = Object.assign(document.createElement(nama), isi);
  unsur.append(...anak);
  return unsur;
}
function pilihan(nama, daftar, awal, saatPilih) {
  return daftar.map((teks, i) => {
    const isian = buat("input", { type: "radio", name: nama, checked: i === awal });
    isian.addEventListener("change", () => saatPilih(i));
    return buat("label", {}, isian, ` ${teks}`);
  });
}

// Harga berupa teks dari halaman pengelola, misalnya "Rp129.000 untuk satu tahun". Angka per hari dibulatkan ke atas ke ratusan rupiah.
export function pasangHarga(unsur, harga) {
  const isi = { harga: harga ?? "", "harga-atas": "", "harga-harian": "" }, cocok = /^(?:Rp\s*)?(\d{1,3}(?:\.\d{3})+|\d{4,})(?![\d.])/i.exec(isi.harga.trim());
  if (cocok) {
    const rupiah = Number(cocok[1].replaceAll(".", "")), batas = (Math.floor(rupiah / 365 / 100) + 1) * 100;
    isi.harga = `Rp${angka(rupiah)}`;
    isi["harga-harian"] = `Kurang dari Rp${angka(batas)} sehari, untuk semua anak di rumah.`;
  }
  if (isi.harga) isi["harga-atas"] = cocok ? `${isi.harga} untuk 1 tahun, sekali bayar` : isi.harga;
  for (const [nama, teks] of Object.entries(isi)) {
    const tempat = cari(unsur, "isi", nama);
    tempat.textContent = teks;
    tempat.hidden = !teks;
  }
}

// Menghidupkan halaman penjualan. Harga dan alamat WhatsApp dipasang oleh gerbang.js.
export function pasangJual(unsur) {
  const wa = [...unsur.querySelectorAll('[data-isi="wa"]')], contoh = cari(unsur, "wadah", "contoh");

  function tampilkanContoh(i) {
    const soal = CONTOH[i], [src, width, height, alt] = soal.gambar, hasil = buat("div");
    const jawaban = soal.pilihan.map((teks, n) => {
      const isian = buat("input", { type: "radio", name: "jawaban-contoh" });
      isian.addEventListener("change", () => {
        const benar = n === soal.kunci;
        const kotak = buat("section", { className: "hasil" }, buat("h3", { textContent: benar ? "Benar" : "Belum tepat, coba lagi" }),
          buat("p", { textContent: benar ? soal.bahas : "Pembahasannya muncul setelah jawaban anak benar." }));
        kotak.dataset.status = benar ? "benar" : "salah";
        if (benar) {
          const beli = wa[0].cloneNode(true);
          beli.textContent = "Buka 6.477 soal lainnya";
          kotak.append(beli);
        }
        hasil.replaceChildren(kotak);
      });
      return buat("label", { className: "pilihan" }, isian, buat("span", { className: "kode-pilihan", textContent: "ABCD"[n] }), buat("span", { className: "teks-pilihan", textContent: teks }));
    });
    contoh.replaceChildren(buat("p", { className: "posisi", textContent: `${soal.mapel}, kelas ${soal.kelas}` }), buat("img", { src, width, height, alt }),
      ...(soal.bacaan ? [buat("p", { className: "teks-panjang", textContent: soal.bacaan })] : []),
      buat("h3", { className: "pertanyaan", textContent: soal.tanya }), buat("div", { className: "jawaban" }, ...jawaban), hasil);
  }
  cari(unsur, "wadah", "contoh-pilihan").append(...pilihan("contoh", CONTOH.map(s => s.mapel), 0, tampilkanContoh));
  tampilkanContoh(0);

  function tampilkanKelas(k) {
    const jumlah = MAPEL.reduce((n, [, per]) => n + per[k], 0), hari = Math.floor(jumlah / 3);
    cari(unsur, "isi", "kelas-jumlah").textContent = `${angka(jumlah)} soal`;
    cari(unsur, "isi", "kelas-hari").textContent = `untuk kelas ${KELAS[k]}. Dengan 3 soal sehari, cukup untuk ${angka(hari)} hari.`;
    cari(unsur, "wadah", "kelas-mapel").replaceChildren(...MAPEL.filter(([, per]) => per[k]).map(([nama, per, warna]) => {
      const batang = buat("progress", { max: 426, value: per[k] }), butir = buat("li", {}, buat("span", { textContent: nama }), buat("strong", { textContent: per[k] }), batang);
      batang.setAttribute("aria-hidden", "true");
      batang.style.setProperty("--materi", warna);
      return butir;
    }));
  }
  cari(unsur, "wadah", "kelas-pilihan").append(...pilihan("kelas-anak", KELAS, 3, k => {
    tampilkanKelas(k);
    // Kelas yang dipilih ikut tertulis di pesan WhatsApp.
    for (const a of wa) if (a.href) {
      const alamat = new URL(a.href), pesan = alamat.searchParams.get("text").replace(/\nKelas anak saya: .*$/, "");
      a.href = `${alamat.origin}${alamat.pathname}?text=${encodeURIComponent(`${pesan}\nKelas anak saya: ${KELAS[k]}`)}`;
    }
  }));
  tampilkanKelas(3);

  const bagian = cari(unsur, "bagian", "coba");
  cari(unsur, "aksi", "ke-coba").addEventListener("click", () => { bagian.scrollIntoView(); bagian.focus({ preventScroll: true }); });

  // Di ponsel, tombol beli menempel di bawah layar selama tombol beli lain dan bagian masuk tidak terlihat.
  const lekat = cari(unsur, "bagian", "lekat"), terlihat = new Set();
  const pengamat = new IntersectionObserver(daftar => {
    for (const { target, isIntersecting } of daftar) terlihat[isIntersecting ? "add" : "delete"](target);
    lekat.hidden = terlihat.size > 0;
  });
  for (const a of unsur.querySelectorAll(".tombol-beli, .jual-masuk")) pengamat.observe(a);
  return () => pengamat.disconnect();
}
