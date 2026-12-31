export function salin(idTemplat) {
  const sumber = document.getElementById(idTemplat);
  if (!sumber || sumber.tagName !== "TEMPLATE" || sumber.content.children.length !== 1) {
    throw new Error(`Templat ${idTemplat} tidak ditemukan atau tidak sah.`);
  }
  return document.importNode(sumber.content.firstElementChild, true);
}

const URUTAN_KELAS = ["I", "II", "III", "IV", "V", "VI"];
export function kelasDari(soal) {
  const ada = new Set(soal.map(s => s.kelas));
  return URUTAN_KELAS.filter(k => ada.has(k));
}
export function namaKelas(kelas) {
  if (!kelas.length) return "";
  return "Kelas " + (kelas.length === 1 ? kelas[0] : kelas.slice(0, -1).join(", ") + " dan " + kelas[kelas.length - 1]);
}

export function cari(akar, atribut, nama) {
  const penanda = `data-${atribut}`;
  if (akar.getAttribute?.(penanda) === nama) return akar;
  for (const unsur of akar.querySelectorAll(`[${penanda}]`)) {
    if (unsur.getAttribute(penanda) === nama) return unsur;
  }
  throw new Error(`Penanda ${atribut}:${nama} tidak ditemukan.`);
}

// Warna dan ikon hanya hiasan: nama materi selalu tertulis, jadi kode baru tetap tampil tanpa ikon.
export function hiasiMateri(unsur, kode) {
  if (!document.getElementById(`tpl-ikon-${kode}`)) return;
  unsur.dataset.materi = kode;
  unsur.prepend(salin(`tpl-ikon-${kode}`));
}

// Huruf Arab memerlukan arah dan jarak baris sendiri.
export function tandaiArab(unsur, teks) {
  if (/[\u0600-\u06ff]/.test(teks)) unsur.dataset.arab = "";
}

// Bacaan atau naskah yang memuat huruf Arab: satu unsur untuk setiap baris, karena baris Arab dan baris Latin berbeda jaraknya.
export function isiBaris(unsur, teks) {
  if (!/[\u0600-\u06ff]/.test(teks)) { unsur.textContent = teks; return; }
  unsur.replaceChildren(...teks.split("\n").map(isi => {
    const baris = document.createElement("span");
    baris.className = "baris-teks";
    baris.textContent = isi;
    tandaiArab(baris, isi);
    return baris;
  }));
}

export function isiTeks(unsur, teks) {
  const tulisan = String(teks ?? "");
  tandaiArab(unsur, tulisan);
  const hasil = document.createDocumentFragment();
  function tulis(wadah, bagian) {
    let awal = 0;
    // Lookbehind tidak dikenal Safari sebelum 16.4 dan menggagalkan seluruh berkas, jadi batas kirinya ditangkap sebagai kelompok 1.
    const pola = /(^|[^\p{L}\p{N}/.,])(?:([0-9]{1,3})[ \u00a0])?([0-9]{1,3}|\.\.\.)\/([0-9]{1,3}|\.\.\.)(?![\p{L}\p{N}/]|[.,][0-9])/gu;
    for (const m of bagian.matchAll(pola)) {
      const [, batas, bulat, pembilang, penyebut] = m;
      wadah.append(bagian.slice(awal, m.index + batas.length));
      const f = salin(bulat ? "tpl-pecahan-campuran" : "tpl-pecahan");
      if (bulat) cari(f, "isi", "bulat").textContent = bulat;
      cari(f, "isi", "pembilang").textContent = pembilang;
      cari(f, "isi", "penyebut").textContent = penyebut;
      const baca = s => s === "..." ? "titik-titik" : s;
      cari(f, "isi", "baca").textContent = (bulat ? bulat + " bulat " : "") + baca(pembilang) + " per " + baca(penyebut);
      const akhir = m.index + m[0].length;
      const tanda = /^[.,?;:!)](?=\s|$)/.exec(bagian.slice(akhir));
      if (tanda) {
        const span = document.createElement("span");
        span.className = "hitungan";
        span.append(f, tanda[0]);
        wadah.append(span);
      } else wadah.append(f);
      awal = akhir + (tanda ? 1 : 0);
    }
    wadah.append(bagian.slice(awal));
  }
  const tanda = /^[+\-\u2212\u00D7:=<>]$/;
  const nilai = /^(?:[0-9]+(?:\.[0-9]{3})*(?:,[0-9]+)?%?|(?:[0-9]{1,3}|\.\.\.)\/(?:[0-9]{1,3}|\.\.\.)|\u2610|\.\.\.)$/;
  function jenis(token) {
    const akhir = token.endsWith("...") ? token : token.includes("/") ? token.replace(/[.,?;:!)]$/, "") : token.replace(/[.,]$/, "");
    const t = akhir.replace(/^\(/, "").replace(/\)$/, "");
    if (tanda.test(t)) return 1;
    if (t === "..." || t === "\u2610") return 2;
    return nilai.test(t) ? 3 : 0;
  }
  function rangkaian(wadah, bagian) {
    const token = [...bagian.matchAll(/\S+/g)];
    let posisi = 0, i = 0;
    while (i < token.length) {
      let j = i, ada = false;
      while (j < token.length && jenis(token[j][0]) &&
        (j === i || bagian.slice(token[j-1].index + token[j-1][0].length, token[j].index) === " ")) {
        ada ||= jenis(token[j][0]) !== 3;
        j++;
      }
      if (j-i >= 3 && ada) {
        const mulai = token[i].index, akhir = token[j-1].index + token[j-1][0].length;
        tulis(wadah, bagian.slice(posisi, mulai));
        const pendek = [...bagian.slice(mulai, akhir)].length <= 24;
        let potong = token[i][0];
        function keluarkan() {
          if (potong.includes("/")) {
            const span = document.createElement("span");
            span.className = "hitungan";
            tulis(span, potong);
            wadah.append(span);
          } else tulis(wadah, potong);
        }
        for (let k=i+1; k<j; k++) {
          if (!pendek && jenis(token[k][0]) === 1) {
            keluarkan(); wadah.append(" "); potong = token[k][0];
          } else potong += "\u00a0" + token[k][0];
        }
        keluarkan(); posisi = akhir; i = j;
      } else i = j > i ? j : i + 1;
    }
    tulis(wadah, bagian.slice(posisi));
  }
  let awal = 0;
  for (const m of tulisan.matchAll(/\*(?![\s*])([^*]*?[^\s*])\*/g)) {
    rangkaian(hasil, tulisan.slice(awal, m.index));
    const em = document.createElement("em");
    rangkaian(em, m[1]); hasil.append(em);
    awal = m.index + m[0].length;
  }
  rangkaian(hasil, tulisan.slice(awal));
  unsur.replaceChildren(hasil);
}
