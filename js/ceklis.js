import { salin, cari, isiTeks } from "./bantu.js";

export function duaCaraSah(isi) {
  if (!isi || typeof isi !== "object" || Array.isArray(isi)) return false;
  const proto = Object.getPrototypeOf(isi);
  const biasa = proto === null || (Object.getPrototypeOf(proto) === null &&
    Object.prototype.hasOwnProperty.call(proto, "constructor") && proto.constructor.name === "Object");
  return biasa &&
    Reflect.ownKeys(isi).length === 2 &&
    Object.prototype.hasOwnProperty.call(isi, "cara_1") &&
    Object.prototype.hasOwnProperty.call(isi, "cara_2") &&
    Array.isArray(isi.cara_1) && isi.cara_1.length > 0 &&
    Array.isArray(isi.cara_2) && isi.cara_2.length > 0;
}

// batal hanya diberikan untuk soal lisan dan tulis di kertas, yang ceklisnya dapat ditutup tanpa menilai.
export function buatCeklis(soal, { nilai, batal }) {
  const unsur = salin(batal ? "tpl-ceklis-lisan" : "tpl-ceklis");
  const form = cari(unsur, "aksi", "nilai");
  const wadah = cari(unsur, "wadah", "butir");
  const pesan = cari(unsur, "isi", "pesan-ceklis");
  const contoh = unsur.querySelector(".contoh-jawaban");
  const simpan = cari(unsur, "aksi", "simpan-penilaian");
  const tutup = batal ? cari(unsur, "aksi", "belum-selesai") : null;
  const butir = [];
  let pengatur, selesai = false, terkunci = false;
  for (const [i, teks] of soal.jawaban.butir.entries()) {
    const baris = salin("tpl-ceklis-butir");
    const nama = `butir-${i + 1}`;
    isiTeks(cari(baris, "isi", "butir"), teks);
    for (const radio of baris.querySelectorAll("input")) radio.name = nama;
    butir.push({ nama, baris });
    wadah.append(baris);
  }
  isiTeks(cari(unsur, "isi", "contoh"), soal.kunci_tampil);
  function bersihkan() {
    clearTimeout(pengatur);
    pesan.textContent = "";
    for (const { baris } of butir) {
      baris.removeAttribute("aria-invalid");
      for (const radio of baris.querySelectorAll("input")) radio.removeAttribute("aria-invalid");
    }
  }
  function beriPesan(teks, bagian = []) {
    if (selesai) return;
    const ulang = pesan.textContent === teks;
    bersihkan();
    if (ulang) pengatur = setTimeout(() => { if (!selesai) pesan.textContent = teks; }, 60);
    else pesan.textContent = teks;
    let fokus;
    for (const { nama, baris } of butir) {
      if (!bagian.includes(nama)) continue;
      baris.setAttribute("aria-invalid", "true");
      for (const radio of baris.querySelectorAll("input")) radio.setAttribute("aria-invalid", "true");
      fokus ??= baris.querySelector("input");
    }
    fokus?.focus();
  }
  function kirim(peristiwa) {
    peristiwa.preventDefault();
    if (selesai || terkunci) return;
    nilai(butir.map(({ baris }) => baris.querySelector("input:checked")?.value ?? null));
  }
  function tutupi() { if (!selesai && !terkunci) batal(); }
  function ubah() { if (!terkunci) bersihkan(); }
  form.addEventListener("submit", kirim);
  form.addEventListener("change", ubah);
  tutup?.addEventListener("click", tutupi);
  function kunci() {
    terkunci = true;
    bersihkan();
    for (const radio of wadah.querySelectorAll("input")) radio.disabled = true;
    simpan.hidden = true;
    if (tutup) tutup.hidden = true;
    contoh.hidden = true;
  }
  return { unsur, beriPesan, kunci, selesai() {
    selesai = true;
    clearTimeout(pengatur);
    form.removeEventListener("submit", kirim);
    form.removeEventListener("change", ubah);
    tutup?.removeEventListener("click", tutupi);
  } };
}
