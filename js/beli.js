// Dua isian ini ditentukan Romo. Nomor memakai kode negara tanpa tanda tambah, misalnya 6281234567890.
const NOMOR = "";
const HARGA = "";
const PESAN = "Halo, saya ingin membeli akses bank soal Latihan SD selama 1 tahun.\n\nNama saya: \nKelas anak saya: ";

// Jumlah dihitung dari data/*/indeks.json pada 2 Januari 2027.
const MAPEL = [
  ["Matematika", 2056, "I sampai VI", "Bilangan, aljabar, pengukuran, geometri, analisis data dan peluang", "#7DB6FF"],
  ["Pendidikan Agama Islam", 1122, "I sampai VI", "Al-Qur’an Hadis, akidah, akhlak, fikih, sejarah peradaban Islam", "#4DE0C0"],
  ["Bahasa Indonesia", 996, "I sampai VI", "Menyimak, membaca, berbicara, menulis", "#FF9AC6"],
  ["Pendidikan Pancasila", 840, "I sampai VI", "Pancasila, UUD 1945, Bhinneka Tunggal Ika, NKRI", "#FFB35C"],
  ["IPAS", 744, "III sampai VI", "Sains dan sosial", "#C6A4FF"],
  ["Bahasa Inggris", 720, "III sampai VI", "Menyimak, membaca, menulis, dengan audio", "#7CF2A0"],
];

// Dari bank soal. Pembahasannya disingkat.
const CONTOH = [
  {
    mapel: "Matematika", kelas: "III", gambar: ["beli/stiker.svg", 368, 120, "Empat kotak dari kiri ke kanan. Setiap kotak berisi stiker, dan banyaknya berubah menurut pola."],
    tanya: "Perhatikan banyak stiker dari kotak paling kiri ke kotak paling kanan. Keterangan mana yang sesuai dengan polanya?",
    pilihan: ["Selalu berkurang 4", "Selalu bertambah 2", "Selalu bertambah 3", "Selalu bertambah 4"], kunci: 2,
    bahas: "Banyak stiker dari kiri ke kanan adalah 2, 5, 8, dan 11. Dari 2 ke 5 bertambah 3, dari 5 ke 8 bertambah 3, dari 8 ke 11 bertambah 3. Jadi, polanya selalu bertambah 3.",
  },
  {
    mapel: "Bahasa Inggris", kelas: "III", gambar: ["beli/sepeda.jpg", 900, 600, "Gambar satu sepeda merah."],
    bacaan: "Rani: What color is your bicycle?\nBudi: ...",
    tanya: "Pilih balasan yang tepat untuk melengkapi percakapan. Lihat gambarnya.",
    pilihan: ["It is blue.", "It is new.", "It is green.", "It is red."], kunci: 3,
    bahas: "What color menanyakan warna, dan sepeda pada gambar berwarna merah.",
  },
  {
    mapel: "Pancasila", kelas: "II", gambar: ["beli/kue.jpg", 900, 600, "Rian dan adiknya duduk berhadapan. Di tengah meja ada piring berisi empat kue yang sama besar."],
    bacaan: "Sila kelima berisi nilai keadilan. Di rumah, keadilan tampak saat berbagi dengan adil. Semua kue pada gambar untuk Rian dan adiknya berdua.",
    tanya: "Perilaku Rian yang mana sesuai dengan sila kelima?",
    pilihan: ["Mengambil tiga dan memberi satu kue", "Menyimpan keempat kue untuk besok", "Mengambil dua dan memberi dua kue"], kunci: 2,
    bahas: "Pada gambar ada empat kue. Empat kue untuk berdua menjadi dua kue untuk setiap anak.",
  },
];

const u = id => document.getElementById(id);
function buat(nama, isi = {}, ...anak) {
  const unsur = Object.assign(document.createElement(nama), isi);
  unsur.append(...anak);
  return unsur;
}

for (const a of document.querySelectorAll("[data-wa]")) a.href = `https://wa.me/${NOMOR}?text=${encodeURIComponent(PESAN)}`;
if (HARGA) u("harga").textContent = HARGA;

u("daftar-mapel").append(...MAPEL.map(([nama, jumlah, kelas, materi, warna]) => {
  const batang = buat("progress", { max: MAPEL[0][1], value: jumlah });
  batang.setAttribute("aria-hidden", "true");
  const butir = buat("li", {},
    buat("h3", { textContent: nama }),
    buat("p", { className: "jumlah" }, buat("strong", { textContent: jumlah.toLocaleString("id-ID") }), " soal"),
    batang,
    buat("p", { className: "materi", textContent: `Kelas ${kelas}. ${materi}.` }));
  butir.style.setProperty("--materi", warna);
  return butir;
}));

function tampilkan(soal) {
  const [src, width, height, alt] = soal.gambar;
  const hasil = buat("div", { className: "hasil-contoh" });
  const pilihan = buat("div", { className: "jawaban" }, ...soal.pilihan.map((teks, i) => {
    const isian = buat("input", { type: "radio", name: "jawaban-contoh" });
    isian.addEventListener("change", () => {
      const benar = i === soal.kunci;
      hasil.replaceChildren(buat("section", { className: "hasil" },
        buat("h3", { textContent: benar ? "Benar" : "Belum tepat, coba lagi" }),
        buat("p", { textContent: benar ? soal.bahas : "Pembahasannya muncul setelah jawaban anak benar." })));
      hasil.firstChild.dataset.status = benar ? "benar" : "salah";
    });
    return buat("label", { className: "pilihan" }, isian,
      buat("span", { className: "kode-pilihan", textContent: "ABCD"[i] }), buat("span", { className: "teks-pilihan", textContent: teks }));
  }));
  u("contoh").replaceChildren(
    buat("p", { className: "posisi", textContent: `${soal.mapel}, kelas ${soal.kelas}` }),
    buat("img", { src, width, height, alt }),
    ...(soal.bacaan ? [buat("p", { className: "teks-panjang", textContent: soal.bacaan })] : []),
    buat("h2", { className: "pertanyaan", textContent: soal.tanya }), pilihan, hasil);
}
u("daftar-contoh").append(...CONTOH.map((soal, i) => {
  const isian = buat("input", { type: "radio", name: "contoh", checked: i === 0 });
  isian.addEventListener("change", () => tampilkan(soal));
  return buat("label", {}, isian, ` ${soal.mapel}`);
}));
tampilkan(CONTOH[0]);

// Di ponsel, tombol beli menempel di bawah layar selama tombol lain tidak terlihat.
const terlihat = new Set();
const pengamat = new IntersectionObserver(daftar => {
  for (const { target, isIntersecting } of daftar) terlihat[isIntersecting ? "add" : "delete"](target);
  u("lekat").hidden = terlihat.size > 0;
});
for (const a of document.querySelectorAll("main [data-wa]")) pengamat.observe(a);
