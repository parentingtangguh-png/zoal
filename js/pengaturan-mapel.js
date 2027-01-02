// Semua yang berbeda antar-mata pelajaran ada di berkas ini. Berkas lain tidak boleh menyebut kode mata pelajaran.
// Menambah mata pelajaran: satu isian di sini, satu isian pada MAPEL di sw.js, serta templat kode pendampingan
// dan paragraf pembuka di index.html. Kunci penyimpanan yang sudah terbit tidak boleh diubah: isinya kemajuan anak.
const RUBRIK = ["rubrik", "Rubrik ceklis"];

export const PENGATURAN_MAPEL = [
  {
    kode: "MTK", nama: "Matematika",
    elemen: { BIL: "Bilangan", ALJ: "Aljabar", PGK: "Pengukuran", GEO: "Geometri", ADP: "Analisis Data dan Peluang" },
    folder: "",
    kunciKemajuan: "zoal.kemajuan", kunciPercobaan: "zoal.percobaan",
    // Kelas berlaku untuk semua mata pelajaran, jadi hanya disimpan bersama kemajuan satu mata pelajaran ini.
    menyimpanKelas: true,
    data: {
      skema: "hitung",
      bentuk: ["PG", "PGK", "IS", "UR", "TD", "SU", "TM", "BU"],
      pendampingan: ["P0", "P1", "P2", "P3", "P4"],
      banyakPilihan: [2, 5],
      aset: { jenis: "STATIS|PILIHAN-[A-D]|PEMBAHASAN", akhiran: "svg", versi: "[0-9]+" },
      // Data yang sudah terbit tidak memuat hal berikut, jadi tidak dituntut.
      wajibIdentitas: false, wajibIndikator: false, wajibUkuranGambar: false, kelasMenurutFase: false
    },
    tampilan: {
      templatPendampingan: "tpl-kode-pendampingan",
      konteks: true, penjelasanSesudahMenjawab: false
    },
    hasil: {
      // Kalimat penutup untuk anak yang belum benar. Pembahasan utuh hanya tampil sesudah jawaban benar.
      penutupBelumBenar: /\s+(?:Tidak apa-apa jika belum tepat, coba lagi satu per satu|Coba lagi dengan tenang, kamu pasti bisa|Periksa sekali lagi pelan-pelan, kamu pasti bisa|Perhatikan sekali lagi dengan teliti, kamu pasti menemukannya)\.\s*$/,
      saringan: "hitung", rubrikPerButir: false,
      petunjukUmum: "Baca lagi soalnya pelan-pelan, lalu periksa jawabanmu satu per satu."
    }
  },
  {
    kode: "BIN", nama: "Bahasa Indonesia",
    elemen: { SIM: "Menyimak", BAC: "Membaca dan Memirsa", BIC: "Berbicara dan Mempresentasikan", TUL: "Menulis" },
    folder: "BIN/",
    kunciKemajuan: "zoal.kemajuan.BIN", kunciPercobaan: "zoal.percobaan.BIN",
    menyimpanKelas: false,
    data: {
      skema: "bacaan",
      bentuk: ["PG", "IS", "UR", "TD", "TM", "PS", "PB", "LI", "TL", "BN", "TT"],
      pendampingan: ["P0", "P5", "P6", "P7", "P8", "P9"],
      // Kode pendampingan yang selalu disertai naskah untuk dibacakan orang tua.
      kodeNaskah: "P5",
      atributDaftar: ["dimensi", "komponen_bahasa"],
      // Jenis jawaban dan aturan penilaian yang sah untuk setiap bentuk soal.
      jawaban: {
        PG: [["pilih_satu", "N1"]], IS: [["kata", "N7"]], UR: [["urutan", "N3"]], TD: [["tandai", "N3"]],
        TM: [["kelompok", "N3"]], PS: [["pasangan", "N3"]], PB: [["perbaikan", "N3"], RUBRIK],
        LI: [RUBRIK], TL: [RUBRIK], BN: [RUBRIK], TT: [RUBRIK]
      },
      banyakPilihan: [3, 4],
      aset: { jenis: "STATIS(?:-G[1-9])?|PILIHAN-[A-D]", akhiran: "(?:jpg|svg)", versi: "[1-9][0-9]*" },
      wajibIdentitas: true, wajibIndikator: true, wajibUkuranGambar: true, kelasMenurutFase: true
    },
    tampilan: {
      templatPendampingan: "tpl-kode-pendampingan-BIN",
      // Konteks dan penjelasan materi dapat mengarah ke jawaban.
      konteks: false, penjelasanSesudahMenjawab: true
    },
    hasil: {
      penutupBelumBenar: /\s+Tidak apa-apa jika belum[^.!?]*[.!?]\s*$/,
      saringan: "bacaan", rubrikPerButir: true,
      petunjukUmum: "Baca lagi soalnya pelan-pelan, lalu periksa jawabanmu."
    }
  },
  {
    kode: "PAI", nama: "Pendidikan Agama Islam",
    elemen: { QHD: "Al-Qur’an Hadis", AKD: "Akidah", AKH: "Akhlak", FIK: "Fikih", SPI: "Sejarah Peradaban Islam" },
    folder: "PAI/",
    kunciKemajuan: "zoal.kemajuan.PAI", kunciPercobaan: "zoal.percobaan.PAI",
    menyimpanKelas: false,
    data: {
      skema: "bacaan",
      bentuk: ["PG", "UR", "TM", "PS", "LI", "TL", "BN", "TT", "PR"],
      pendampingan: ["P0", "P7", "P8", "P9", "P10", "P11", "P12", "P13", "P14"],
      // Naskah Arab untuk orang tua. Anak melafalkan dari ingatan, jadi naskahnya tidak dibacakan.
      kodeNaskah: "P12",
      atributDaftar: ["dimensi", "ranah_kompetensi"],
      jawaban: {
        PG: [["pilih_satu", "N1"]], UR: [["urutan", "N3"]], TM: [["kelompok", "N3"]], PS: [["pasangan", "N3"]],
        LI: [RUBRIK], TL: [RUBRIK], BN: [RUBRIK], TT: [RUBRIK], PR: [RUBRIK]
      },
      banyakPilihan: [3, 4],
      aset: { jenis: "STATIS(?:-G[1-9])?|PILIHAN-[A-D]", akhiran: "(?:jpg|svg)", versi: "[1-9][0-9]*" },
      wajibIdentitas: true, wajibIndikator: true, wajibUkuranGambar: true, kelasMenurutFase: true,
      // Alat Mengelompokkan dan Memasangkan hanya memuat teks; gambarnya tampil bernomor di atas alat (kisi-kisi PAI, bagian gambar 11).
      gambarDiAtasAlat: true
    },
    tampilan: {
      templatPendampingan: "tpl-kode-pendampingan-PAI",
      templatNaskah: "tpl-naskah-orang-tua",
      petunjukRubrik: { PR: "tpl-petunjuk-praktik" },
      konteks: false, penjelasanSesudahMenjawab: true
    },
    hasil: {
      penutupBelumBenar: /\s+Tidak apa-apa jika belum[^.!?]*[.!?]\s*$/,
      saringan: "bacaan", rubrikPerButir: true,
      petunjukUmum: "Baca lagi soalnya pelan-pelan, lalu periksa jawabanmu."
    }
  },
  {
    kode: "IAS", nama: "IPAS",
    elemen: { SNS: "Sains", SOS: "Sosial" },
    folder: "IAS/",
    kunciKemajuan: "zoal.kemajuan.IAS", kunciPercobaan: "zoal.percobaan.IAS",
    menyimpanKelas: true,
    data: {
      skema: "bacaan",
      bentuk: ["PG", "UR", "TM", "PS", "LI", "TL", "PR"],
      pendampingan: ["P0", "P8", "P10", "P11"],
      atributDaftar: ["dimensi", "ranah_kompetensi"],
      jawaban: {
        PG: [["pilih_satu", "N1"]], UR: [["urutan", "N3"]], TM: [["kelompok", "N3"]], PS: [["pasangan", "N3"]],
        LI: [RUBRIK], TL: [RUBRIK], PR: [RUBRIK]
      },
      banyakPilihan: [4, 4],
      aset: { jenis: "STATIS(?:-G[1-9])?", akhiran: "(?:jpg|svg)", versi: "[1-9][0-9]*" },
      wajibIdentitas: true, wajibIndikator: true, wajibUkuranGambar: true, kelasMenurutFase: true,
      gambarDiAtasAlat: true
    },
    tampilan: {
      templatPendampingan: "tpl-kode-pendampingan-IAS",
      petunjukRubrik: { PR: "tpl-petunjuk-praktik" },
      konteks: false, penjelasanSesudahMenjawab: true
    },
    hasil: {
      penutupBelumBenar: /\s+Tidak apa-apa jika belum[^.!?]*[.!?]\s*$/,
      saringan: "bacaan", rubrikPerButir: true,
      petunjukUmum: "Baca lagi soalnya pelan-pelan, lalu periksa jawabanmu."
    }
  },
  {
    kode: "ING", nama: "Bahasa Inggris",
    elemen: { LSP: "Menyimak dan Berbicara", RVW: "Membaca dan Memirsa", WPR: "Menulis dan Mempresentasikan" },
    folder: "ING/",
    kunciKemajuan: "zoal.kemajuan.ING", kunciPercobaan: "zoal.percobaan.ING",
    menyimpanKelas: true,
    data: {
      skema: "bacaan",
      bentuk: ["PG", "IS", "UR", "TD", "TM", "PS", "LI", "TL", "PR"],
      pendampingan: ["P0", "P5", "P6", "P8", "P9", "P10"],
      kodeNaskah: "P5",
      // Setiap naskah mempunyai audio dengan versi ini. Data soal tidak menyebutkannya.
      versiSuara: "v1",
      atributDaftar: ["dimensi", "keterampilan_berbahasa"],
      jawaban: {
        PG: [["pilih_satu", "N1"]], IS: [["kata", "N7"]], TD: [["tandai", "N3"]], UR: [["urutan", "N3"]], TM: [["kelompok", "N3"]], PS: [["pasangan", "N3"]],
        LI: [RUBRIK], TL: [RUBRIK], PR: [RUBRIK]
      },
      banyakPilihan: [4, 4],
      aset: { jenis: "STATIS(?:-G[1-9])?|PILIHAN-[A-D]", akhiran: "(?:jpg|svg)", versi: "[1-9][0-9]*" },
      wajibIdentitas: true, wajibIndikator: true, wajibUkuranGambar: true, kelasMenurutFase: true,
      gambarDiAtasAlat: true
    },
    tampilan: {
      templatPendampingan: "tpl-kode-pendampingan-ING",
      petunjukRubrik: { PR: "tpl-petunjuk-praktik" },
      // Konteks memuat tokoh yang diperankan anak dan keadaannya, jadi harus tampil.
      konteks: true, penjelasanSesudahMenjawab: true
    },
    hasil: {
      penutupBelumBenar: /\s+Tidak apa-apa jika belum[^.!?]*[.!?]\s*$/,
      saringan: "bacaan", rubrikPerButir: true,
      petunjukUmum: "Baca lagi soalnya pelan-pelan, lalu periksa jawabanmu."
    }
  },
  {
    kode: "PPA", nama: "Pendidikan Pancasila",
    elemen: { PAN: "Pancasila", UUD: "Undang-Undang Dasar Negara Republik Indonesia Tahun 1945", BTI: "Bhinneka Tunggal Ika", NKR: "Negara Kesatuan Republik Indonesia" },
    folder: "PPA/",
    kunciKemajuan: "zoal.kemajuan.PPA", kunciPercobaan: "zoal.percobaan.PPA",
    menyimpanKelas: false,
    data: {
      skema: "bacaan",
      bentuk: ["PG", "UR", "TD", "TM", "PS", "LI", "TL", "PR"],
      pendampingan: ["P0", "P5", "P8", "P10", "P11"],
      kodeNaskah: "P5",
      atributDaftar: ["dimensi", "ranah_kompetensi"],
      jawaban: {
        PG: [["pilih_satu", "N1"]], UR: [["urutan", "N3"]], TD: [["tandai", "N3"]],
        TM: [["kelompok", "N3"]], PS: [["pasangan", "N3"]], LI: [RUBRIK], TL: [RUBRIK], PR: [RUBRIK]
      },
      banyakPilihan: [3, 4],
      aset: { jenis: "STATIS(?:-G[1-9])?|PILIHAN-[A-D]", akhiran: "(?:jpg|svg)", versi: "[1-9][0-9]*" },
      wajibIdentitas: true, wajibIndikator: true, wajibUkuranGambar: true, kelasMenurutFase: true,
      gambarDiAtasAlat: true
    },
    tampilan: {
      templatPendampingan: "tpl-kode-pendampingan-PPA",
      // Kalimat di atas tombol untuk bentuk soal yang tidak dikerjakan dengan suara atau di kertas.
      petunjukRubrik: { PR: "tpl-petunjuk-praktik" },
      konteks: false, penjelasanSesudahMenjawab: true
    },
    hasil: {
      penutupBelumBenar: /\s+Tidak apa-apa jika belum[^.!?]*[.!?]\s*$/,
      saringan: "bacaan", rubrikPerButir: true,
      petunjukUmum: "Baca lagi soalnya pelan-pelan, lalu periksa jawabanmu."
    }
  }
];

export const MAPEL_UTAMA = PENGATURAN_MAPEL[0].kode;

// Menerima ID soal yang utuh saja. Data, kemajuan, dan percobaan memakai pola yang sama.
const POLA_SOAL = new Map(PENGATURAN_MAPEL.map(({ kode, elemen }) =>
  [kode, new RegExp(`^SOAL-${kode}-[ABC]-(?:${Object.keys(elemen).join("|")})(?:-[0-9]{2}){4}(?![\\s\\S])`)]));

export function pengaturanMapel(kode) {
  const hasil = PENGATURAN_MAPEL.find(m => m.kode === kode);
  if (!hasil) throw new Error(`Mata pelajaran tidak dikenal: ${kode}.`);
  return hasil;
}

export function polaSoal(kode) { return POLA_SOAL.get(kode); }

// Kode mata pelajaran dari ID soal, atau null jika ID-nya tidak sah.
export function mapelDariSoal(id) {
  if (typeof id !== "string") return null;
  for (const [kode, pola] of POLA_SOAL) if (pola.test(id)) return kode;
  return null;
}
