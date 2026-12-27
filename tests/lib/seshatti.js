"use strict";

// Web Audio taklidi: hangi ses ne zaman, hangi düzeyde duyuluyor. Ses üretmez; duyulup duyulmadığını
// bağlantılardan ve düzeylerden hesaplar. Gerçek ses hattı CI'da üç tarayıcı motorunda denenir (tarayici/ses.js).

const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const KOD = path.resolve(__dirname, "..", "..", "sounds.js");
let hazir = null;
// Sesleri oyundakiyle aynı koddan, Worker'ın yaptığı gibi bir kez hesaplar.
function sesler() {
  if (hazir) return hazir;
  const kutu = {importScripts() {}, console};
  kutu.self = kutu;
  hazir = {};
  kutu.postMessage = ([ad, veri]) => { hazir[ad] = Float32Array.from(veri); };
  vm.runInNewContext(fs.readFileSync(KOD, "utf8"), kutu);
  kutu.onmessage({data: ["kick", "net", "whistle", "fullTime", "cheer", "groan", "murmur"]});
  return hazir;
}

const sahteWorker = w => class {
  postMessage(adlar) {
    if (!w.AudioContext) return; // ses hattı istenmeyen testler beklemesin
    w.setTimeout(() => { if (!this.bitti) for (const ad of adlar) this.onmessage({data: [ad, sesler()[ad]]}); }, 0);
  }
  terminate() { this.bitti = true; }
};

class Deger {
  constructor(saat, ilk = 1) { this.saat = saat; this.olaylar = [["ayar", ilk, -1]]; }
  get value() {
    const t = this.saat();
    let deger = 0, an = 0;
    for (const [tur, v, z] of this.olaylar) {
      if (z <= t) { deger = v; an = z; continue; }
      if (tur === "rampa") return deger + (v - deger) * (t - an) / (z - an);
      break;
    }
    return deger;
  }
  set value(v) { this.olaylar = [["ayar", v, this.saat()]]; }
  setValueAtTime(v, t) { this.olaylar.push(["ayar", v, t]); }
  linearRampToValueAtTime(v, t) { this.olaylar.push(["rampa", v, t]); }
  cancelScheduledValues(t) { this.olaylar = this.olaylar.filter(o => o[2] < t); }
}

// izinGerekli: dokunma dışında resume() açmaz. gecikme: resume() bu kadar ms sonra açılır. askiGecikmesi: suspend() aynı.
// yok: tarayıcıda Web Audio yok. bozuk: AudioContext açılırken hata verir.
function sesHatti(w, {saat, hareket, izinGerekli = false, gecikme = 0, askiGecikmesi = 0, yok = false, bozuk = false}) {
  const calanlar = [], baglamlar = [];
  if (yok) return {calanlar, baglamlar, ilerle() {}, duyulan: () => []};
  class Dugum {
    connect(d) { this.hedef = d; }
    disconnect() { this.hedef = null; }
  }
  w.AudioContext = class {
    constructor() {
      if (bozuk) throw new Error("ses aygıtı yok");
      this.state = "suspended"; this.gecen = 0; this.basi = 0;
      this.destination = new Dugum();
      baglamlar.push(this);
    }
    get currentTime() { return (this.gecen + (this.state === "running" ? saat() - this.basi : 0)) / 1000; }
    durum(yeni) {
      if (this.state === yeni) return;
      if (yeni === "running") this.basi = saat(); else this.gecen += saat() - this.basi;
      this.state = yeni;
      this.onstatechange?.();
    }
    gec(sure, yeni) {
      if (!sure) { this.durum(yeni); return Promise.resolve(); }
      return new Promise(coz => w.setTimeout(() => { this.durum(yeni); coz(); }, sure));
    }
    resume() {
      if (izinGerekli && !this.izinli && !hareket()) return new Promise(() => {});
      this.izinli = true;
      return this.gec(gecikme, "running");
    }
    suspend() { return this.gec(askiGecikmesi, "suspended"); }
    createGain() { const g = new Dugum(); g.gain = new Deger(() => this.currentTime); return g; }
    createDynamicsCompressor() { const d = new Dugum(); d.threshold = {}; d.ratio = {}; return d; }
    createBuffer(kanal, uzunluk, hiz) { const veri = new Float32Array(uzunluk); return {length: uzunluk, sampleRate: hiz, getChannelData: () => veri}; }
    createBufferSource() {
      const c = this, s = new Dugum();
      s.playbackRate = {value: 1};
      s.start = t => {
        const ad = Object.keys(sesler()).find(ad => sesler()[ad].length === s.buffer.length);
        if (!s.buffer.getChannelData(0).some(v => v)) throw new Error("boş ses: " + ad);
        calanlar.push(s.kayit = {ad, zaman: saat(), basla: Math.max(t ?? 0, c.currentTime), bitis: Infinity, hiz: s.playbackRate.value, s, c});
        if (!s.loop) s.kayit.bitis = s.kayit.basla + s.buffer.length / s.buffer.sampleRate / s.playbackRate.value;
      };
      s.stop = t => { s.kayit.bitis = Math.min(s.kayit.bitis, Math.max(t ?? 0, c.currentTime)); };
      return s;
    }
  };
  const duzey = k => {
    if (k.c.state !== "running" || k.c.currentTime < k.basla || k.c.currentTime >= k.bitis) return 0;
    let toplam = 1, d = k.s.hedef;
    for (; d && d !== k.c.destination; d = d.hedef) toplam *= d.gain?.value ?? 1;
    return d ? toplam : 0;
  };
  return {
    calanlar, baglamlar, duzey,
    // Şu anda duyulan seslerin adları, başladıkları sırayla
    duyulan: () => calanlar.filter(k => duzey(k) > 0.001).map(k => k.ad),
    ilerle() {
      for (const k of calanlar) if (!k.duyuruldu && k.c.state === "running" && k.c.currentTime >= k.bitis) { k.duyuruldu = true; k.s.onended?.(); }
    }
  };
}

module.exports = {sesHatti, sahteWorker, sesler};
