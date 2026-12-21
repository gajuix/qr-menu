// QR Menü - menü sayfası ile yönetim panelinin ortak kodu.
// Demo: menü bu cihazın tarayıcısında (localStorage) durur.
// Canlı: config.js içinde window.MENU_API = 'api.php' olur; menü sayfası menu.json dosyasını okur.

export const DEMO = !window.MENU_API;
const DEMO_ANAHTAR = 'qr-menu-demo-v2';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const yeniId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const fiyatYaz = (n) => {
  const v = Number(n) || 0;
  return new Intl.NumberFormat('tr-TR', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 }).format(v) + ' ₺';
};
// "120", "120,50", "1.250", "1.250,5" gibi yazımları sayıya çevirir.
export function fiyatOku(s) {
  let t = String(s ?? '').trim().replace(/\s|₺|tl/gi, '');
  if (!t) return null;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n < 1000000 ? Math.round(n * 100) / 100 : null;
}

const u = (kategoriId, ad, fiyatlar, aciklama = '', ek = {}) => ({
  id: yeniId(), kategoriId, ad, aciklama,
  fiyatlar: Array.isArray(fiyatlar) ? fiyatlar : [{ ad: '', fiyat: fiyatlar }],
  foto: '', tukendi: false, gizli: false, ...ek
});
// Demo fotoğrafları Unsplash'ten (Unsplash Lisansı, ücretsiz kullanım). Canlı sürümde kafe kendi fotoğrafını yükler.
const us = (id, w = 360, h = 360) => `https://images.unsplash.com/${id}?w=${w}&h=${h}&fit=crop&auto=format&q=70`;
const f = (id) => ({ foto: us(id) });
const boy = (k, b) => [{ ad: 'Küçük', fiyat: k }, { ad: 'Büyük', fiyat: b }];

export function ornekMenu() {
  const k = (ad) => ({ id: yeniId(), ad, gizli: false });
  const sk = k('Sıcak Kahveler'), sg = k('Soğuk Kahveler'), cy = k('Çay ve Sıcak İçecekler'),
    si = k('Soğuk İçecekler'), ta = k('Tatlılar'), at = k('Tost ve Atıştırmalık');
  return {
    isletme: {
      ad: 'Örnek Kafe',
      kapak: us('photo-1494346480775-936a9f0d0877', 1400, 800),
      altBaslik: 'Kahve, tatlı ve tost',
      saat: 'Her gün 08:00 - 23:00',
      adres: 'Örnek Mah. Örnek Cad. No: 1',
      telefon: '',
      instagram: '',
      wifiAd: 'OrnekKafe',
      wifiSifre: 'kahve2026',
      not: 'Alerjiniz varsa lütfen siparişten önce söyleyin.'
    },
    kategoriler: [sk, sg, cy, si, ta, at],
    urunler: [
      u(sk.id, 'Espresso', 90, 'Tek shot', f('photo-1610889556528-9a770e32642f')),
      u(sk.id, 'Americano', 110),
      u(sk.id, 'Latte', boy(120, 140), 'Çift shot espresso, buharda süt', f('photo-1541167760496-1628856ab772')),
      u(sk.id, 'Cappuccino', boy(120, 140), '', f('photo-1503240778100-fd245e17a273')),
      u(sk.id, 'Flat White', 130),
      u(sk.id, 'Mocha', boy(135, 155), 'Bitter çikolata ile'),
      u(sk.id, 'Türk Kahvesi', 80, 'Lokum ile', f('photo-1566346289644-4e9c3dce657d')),
      u(sk.id, 'Filtre Kahve', boy(100, 120)),
      u(sg.id, 'Ice Latte', 140, '', f('photo-1461023058943-07fcbe16d735')),
      u(sg.id, 'Ice Americano', 120),
      u(sg.id, 'Cold Brew', 145, '18 saat soğuk demleme', { tukendi: true }),
      u(sg.id, 'Iced Mocha', 155),
      u(cy.id, 'Çay', 25, 'İnce belli bardak', f('photo-1715017245474-5533582014a3')),
      u(cy.id, 'Fincan Çay', 40),
      u(cy.id, 'Bitki Çayı', 80, 'Ihlamur, adaçayı ya da kuşburnu'),
      u(cy.id, 'Sahlep', 110, 'Tarçın ile'),
      u(cy.id, 'Sıcak Çikolata', 120, '', f('photo-1517578239113-b03992dcdd25')),
      u(si.id, 'Ev Yapımı Limonata', 100, 'Taze nane ile', f('photo-1507281549113-040fcfef650e')),
      u(si.id, 'Taze Portakal Suyu', 120),
      u(si.id, 'Ayran', 40),
      u(si.id, 'Soda', 40),
      u(si.id, 'Su', 20),
      u(ta.id, 'San Sebastian', 190, 'Günlük, dilim', f('photo-1638519651608-412009302a02')),
      u(ta.id, 'Frambuazlı Cheesecake', 180, '', f('photo-1524351199678-941a58a3df50')),
      u(ta.id, 'Brownie', 150, 'Sıcak servis edilir, dondurma ile', f('photo-1624353365286-3f8d62daad51')),
      u(ta.id, 'Tiramisu', 170, '', f('photo-1712262582533-dcf8deba14a3')),
      u(ta.id, 'Kurabiye', 60, 'Günlük, tane fiyatı'),
      u(at.id, 'Kaşarlı Tost', 140, '', f('photo-1528736235302-52922df5c122')),
      u(at.id, 'Karışık Tost', 170, 'Kaşar, sucuk, domates'),
      u(at.id, 'Simit Tabağı', 160, 'Simit, beyaz peynir, domates, salatalık, zeytin', f('photo-1703630162269-2b77792e07a2')),
      u(at.id, 'Avokadolu Sandviç', 210, 'Ekşi maya ekmek, avokado, yumurta', f('photo-1613769049987-b31b641f25b1'))
    ],
    guncelleme: new Date().toISOString()
  };
}

// Menü sayfası için: müşterinin göreceği menü.
export async function menuOku() {
  if (DEMO) return demoMenu();
  const r = await fetch('menu.json?t=' + Date.now(), { cache: 'no-store' });
  if (!r.ok) throw new Error('Menü yüklenemedi');
  return r.json();
}

function demoMenu() {
  try {
    const m = JSON.parse(localStorage.getItem(DEMO_ANAHTAR) || 'null');
    if (m && Array.isArray(m.urunler)) return m;
  } catch { /* bozuksa yeniden kur */ }
  const m = ornekMenu();
  localStorage.setItem(DEMO_ANAHTAR, JSON.stringify(m));
  return m;
}

// ---------- Panel depoları ----------
export class YerelDepo {
  constructor() { this.demo = true; }
  async yukle() { return demoMenu(); }
  async kaydet(menu) {
    menu.guncelleme = new Date().toISOString();
    try { localStorage.setItem(DEMO_ANAHTAR, JSON.stringify(menu)); }
    catch { throw new Error('Bu cihazda yer kalmadı. Demoda birkaç fotoğrafı kaldırıp tekrar deneyin.'); }
  }
  async fotoYukle(dataUrl) { return dataUrl; }
  async sifirla() { localStorage.removeItem(DEMO_ANAHTAR); }
}

export class ApiDepo {
  constructor(url) {
    this.demo = false;
    this.url = url;
    this.token = localStorage.getItem('qr-menu-token') || '';
    this.surum = null;
  }
  async istek(action, govde) {
    let r;
    try {
      r = await fetch(`${this.url}?action=${encodeURIComponent(action)}`, {
        method: govde ? 'POST' : 'GET',
        headers: { 'Content-Type': 'application/json', 'X-Token': this.token },
        body: govde ? JSON.stringify(govde) : undefined,
        cache: 'no-store'
      });
    } catch {
      throw new Error('İnternet bağlantısı yok ya da sunucuya ulaşılamadı.');
    }
    const j = await r.json().catch(() => ({ hata: 'Sunucudan beklenmeyen cevap geldi.' }));
    if (r.status === 401) { const e = new Error(j.hata || 'Giriş gerekli'); e.giris = true; throw e; }
    if (r.status === 409 && j.cakisma) { const e = new Error(j.hata); e.cakisma = true; throw e; }
    if (!r.ok || j.hata) throw new Error(j.hata || `Sunucu hatası (${r.status})`);
    return j;
  }
  _token(t) { this.token = t; localStorage.setItem('qr-menu-token', t); }
  durum() { return this.istek('durum'); }
  async kurulum(sifre) { const j = await this.istek('kurulum', { sifre }); this._token(j.token); }
  async giris(sifre) { const j = await this.istek('giris', { sifre }); this._token(j.token); }
  async cikis() { try { await this.istek('cikis', {}); } finally { this._token(''); } }
  async sifreDegistir(eski, yeni) { await this.istek('sifre', { eski, yeni }); }
  async yukle() {
    const j = await this.istek('yukle');
    this.surum = j.surum;
    // İlk kurulumda menü boştur; kafenin menüsü panelden girilir, ilk kayıtta menu.json oluşur.
    return j.menu || { isletme: { ad: '' }, kategoriler: [], urunler: [] };
  }
  async kaydet(menu) {
    menu.guncelleme = new Date().toISOString();
    const j = await this.istek('kaydet', { menu, surum: this.surum });
    this.surum = j.surum;
  }
  async fotoYukle(dataUrl) { const j = await this.istek('foto', { veri: dataUrl }); return j.yol; }
}
