export function salin(idTemplat) {
  const sumber = document.getElementById(idTemplat);
  if (!sumber || sumber.tagName !== "TEMPLATE" || sumber.content.children.length !== 1) {
    throw new Error(`Templat ${idTemplat} tidak ditemukan atau tidak sah.`);
  }
  return document.importNode(sumber.content.firstElementChild, true);
}

export function cari(akar, atribut, nama) {
  const penanda = `data-${atribut}`;
  if (akar.getAttribute?.(penanda) === nama) return akar;
  for (const unsur of akar.querySelectorAll(`[${penanda}]`)) {
    if (unsur.getAttribute(penanda) === nama) return unsur;
  }
  throw new Error(`Penanda ${atribut}:${nama} tidak ditemukan.`);
}

export function isiTeks(unsur, teks) {
  const tulisan = String(teks ?? "");
  const potongan = document.createDocumentFragment();
  function tulis(wadah, bagian) {
    // Hanya spasi di dalam rangkaian hitung yang diganti, bukan spasi di sekitarnya.
    const pola = /(^|[^\p{L}\p{N}/+\u2212=<>\u2610])((?:[0-9]{1,4}|[+\u2212=<>\u2610])(?: (?:[0-9]{1,4}|[+\u2212=<>\u2610])){2,})(?![\p{L}\p{N}/+\u2212=<>\u2610])/gu;
    const rapi = bagian.replace(pola, (cocok, tepi, hitung) =>
      /[+\u2212=<>\u2610]/.test(hitung) ? tepi + hitung.replace(/ /g, "\u00A0") : cocok);
    if (rapi) wadah.append(rapi);
  }
  // Pecahan tidak boleh merupakan bagian dari bilangan, kata, atau rangkaian garis miring.
  function pecahan(wadah, bagian) {
    let awal = 0;
    const pola = /(^|[^\p{L}\p{N}/])([0-9]{1,3})\/([0-9]{1,3})(?![\p{L}\p{N}/])/gu;
    for (const cocok of bagian.matchAll(pola)) {
      tulis(wadah, bagian.slice(awal, cocok.index + cocok[1].length));
      const salinan = salin("tpl-pecahan");
      cari(salinan, "isi", "pembilang").textContent = cocok[2];
      cari(salinan, "isi", "penyebut").textContent = cocok[3];
      cari(salinan, "isi", "baca").textContent = `${cocok[2]} per ${cocok[3]}`;
      wadah.append(salinan);
      awal = cocok.index + cocok[0].length;
    }
    tulis(wadah, bagian.slice(awal));
  }
  let awal = 0;
  for (const cocok of tulisan.matchAll(/\*(?![\s*])([^*]*?[^\s*])\*/g)) {
    pecahan(potongan, tulisan.slice(awal, cocok.index));
    const miring = document.createElement("em");
    pecahan(miring, cocok[1]);
    potongan.append(miring);
    awal = cocok.index + cocok[0].length;
  }
  pecahan(potongan, tulisan.slice(awal));
  unsur.replaceChildren(potongan);
}
