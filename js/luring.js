import { ambilIsi } from "./akses.js";

let pendaftaran;
let terakhir = 0;

export function mulaiPendaftaran() {
  if (pendaftaran) return;
  pendaftaran = (async () => {
    try {
      if (!globalThis.isSecureContext || !navigator.serviceWorker) return null;
      if (document.readyState !== "complete") await new Promise(selesai => window.addEventListener("load", selesai, { once: true }));
      const reg = await navigator.serviceWorker.register(new URL("../sw.js", import.meta.url), { updateViaCache: "none" });
      terakhir = Date.now();
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState !== "visible" || Date.now() - terakhir < 3600000) return;
        terakhir = Date.now();
        try { reg.update().catch(() => {}); } catch {}
      });
      return reg;
    } catch { return null; }
  })();
}

// Setiap isi yang diambil otomatis tersimpan di perangkat; yang gagal dicoba lagi saat soalnya dibuka.
export async function simpanUntukLuring(alamat) {
  await Promise.allSettled(alamat.map(satu => ambilIsi(satu)));
}
