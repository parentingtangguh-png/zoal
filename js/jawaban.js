import { salin, cari, isiTeks } from "./bantu.js";
import { buatGambar } from "./gambar.js";

const TEMPLAT = {
  rupiah: "tpl-isian-rupiah", petak: "tpl-isian-petak", durasi: "tpl-isian-durasi", pecahan_campuran: "tpl-isian-pecahan-campuran",
  bilangan: "tpl-isian-bilangan", rentang: "tpl-isian-bilangan", lambang: "tpl-isian-lambang",
  operasi: "tpl-isian-operasi", puluhan_satuan: "tpl-isian-puluhan-satuan", dua_susunan: "tpl-isian-dua-susunan",
  persen: "tpl-isian-persen", desimal: "tpl-isian-desimal", pecahan: "tpl-isian-pecahan",
  isian_ganda: "tpl-isian-ganda", susunan_nilai: "tpl-isian-susunan-nilai", kata: "tpl-isian-kata"
};

function pasangLambang(unsur, isian, jenis) {
  if (jenis !== "lambang" && jenis !== "operasi") return;
  let awal = 0, akhir = 0;
  function ingat(peristiwa) {
    if (peristiwa && peristiwa.type !== "blur" && document.activeElement !== isian) return;
    awal = isian.selectionStart ?? isian.value.length;
    akhir = isian.selectionEnd ?? awal;
  }
  for (const nama of ["input", "select", "keyup", "click", "focus", "blur"]) {
    isian.addEventListener(nama, ingat);
  }
  for (const tombol of unsur.querySelectorAll("button[data-lambang]")) {
    tombol.addEventListener("pointerdown", peristiwa => {
      if (document.activeElement === isian) {
        ingat();
        peristiwa.preventDefault();
      }
    });
    tombol.addEventListener("click", () => {
      if (isian.readOnly || isian.disabled) return;
      if (document.activeElement === isian) ingat();
      const simbol = tombol.dataset.lambang;
      if (jenis === "lambang") {
        isian.value = simbol;
        awal = akhir = simbol.length;
      } else {
        const a = Math.min(awal, isian.value.length), b = Math.min(akhir, isian.value.length);
        const baru = isian.value.slice(0, a) + simbol + isian.value.slice(b);
        if (baru.length > isian.maxLength) return;
        isian.value = baru;
        awal = akhir = a + simbol.length;
      }
      if (document.activeElement === isian) isian.setSelectionRange(awal, akhir);
      isian.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  return () => { awal = akhir = 0; };
}

export function buatJawaban(wadah, soal, pilihan) {
  const jenis = soal.jawaban.jenis;
  const satu = jenis === "pilih_satu", banyak = jenis === "pilih_banyak";
  const gambar = [];
  let aturKursor = () => {};
  if (satu || banyak) {
    wadah.setAttribute("role", satu ? "radiogroup" : "group");
    wadah.setAttribute("aria-labelledby", pilihan.idPertanyaan);
    if (soal.pilihan.some(p => p.gambar)) wadah.classList.add("pilihan-bergambar");
    for (const p of soal.pilihan) {
      const unsur = salin("tpl-pilihan");
      const input = cari(unsur, "aksi", "pilih");
      input.type = satu ? "radio" : "checkbox";
      input.name = "pilih";
      input.value = p.kode;
      cari(unsur, "isi", "kode").textContent = p.kode;
      isiTeks(cari(unsur, "isi", "teks"), p.teks);
      if (p.gambar) {
        const media = buatGambar(p.gambar, pilihan);
        gambar.push(media);
        cari(unsur, "wadah", "gambar").append(media.unsur);
      }
      wadah.append(unsur);
    }
  } else {
    const templat = TEMPLAT[jenis];
    if (!templat) throw new Error("Jenis jawaban belum tersedia.");
    const unsur = salin(templat);
    function tambahKotak(wadahKotak, label, aksi) {
      const kotak = salin("tpl-kotak-isian");
      cari(kotak, "isi", "label").textContent = label;
      cari(kotak, "aksi", "kotak").dataset.aksi = aksi;
      wadahKotak.append(kotak);
    }
    if (jenis === "isian_ganda") {
      soal.jawaban.kotak.forEach((k, i) => tambahKotak(unsur, k.label, `kotak-${i + 1}`));
    }
    if (jenis === "susunan_nilai") {
      for (const i of [1, 2]) {
        const tempat = cari(unsur, "wadah", `susunan-${i}`);
        for (const nama of soal.jawaban.satuan) tambahKotak(tempat, nama[0].toUpperCase() + nama.slice(1).replaceAll("_", " "), `${nama}-${i}`);
      }
    }
    if (jenis === "lambang" && soal.jawaban.pilihan) {
      const tempat = cari(unsur, "wadah", "tombol");
      const tombol = [...tempat.querySelectorAll("button[data-lambang]")];
      for (const t of tombol) t.remove();
      for (const tanda of soal.jawaban.pilihan) {
        const t = tombol.find(b => b.dataset.lambang === tanda);
        if (t) tempat.append(t);
      }
    }
    const [, , fase, elemen] = soal.id.split("-");
    if (["bilangan", "rentang", "isian_ganda", "susunan_nilai"].includes(jenis)) {
      for (const input of unsur.querySelectorAll("input")) input.maxLength = fase === "A" || (fase === "B" && elemen === "ALJ") ? 4 : 11;
    }
    wadah.append(unsur);
    for (const input of wadah.querySelectorAll("input")) input.name = input.dataset.aksi;
    aturKursor = pasangLambang(unsur, wadah.querySelector("input"), jenis) ?? aturKursor;
  }

  const masukan = [...wadah.querySelectorAll("input")];
  const lambang = [...wadah.querySelectorAll("button[data-lambang]")];

  function baca() {
    if (satu) return masukan.find(input => input.checked)?.value ?? null;
    if (banyak) return masukan.filter(input => input.checked).map(input => input.value);
    if (masukan.length === 1) return masukan[0].value;
    return Object.fromEntries(masukan.map(input => [input.name, input.value]));
  }

  function hapusTanda() { for (const input of masukan) input.removeAttribute("aria-invalid"); }

  function tandai(bagian) {
    hapusTanda();
    const keliru = bagian.map(nama => masukan.find(input => input.name === nama)).filter(Boolean);
    for (const input of keliru) input.setAttribute("aria-invalid", "true");
    (keliru[0] ?? masukan[0])?.focus();
  }

  function kosongkan() {
    for (const input of masukan) {
      if (satu || banyak) input.checked = false;
      else input.value = "";
    }
    aturKursor();
    hapusTanda();
  }

  function ubahKunci(terkunci) {
    for (const input of masukan) {
      if (satu || banyak) input.disabled = terkunci;
      else input.readOnly = terkunci;
    }
    for (const tombol of lambang) tombol.disabled = terkunci;
  }

  return { baca, gambar, kosongkan, kunci: () => ubahKunci(true), bukaKunci: () => ubahKunci(false),
    tandai, hapusTanda, selesai: () => gambar.forEach(media => media.selesai()) };
}
