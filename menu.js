import { DEMO, menuOku, esc, fiyatYaz } from './ortak.js';

const $ = (s, r = document) => r.querySelector(s);
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

function bildir(metin) {
  const t = $('#bildirim');
  t.textContent = metin;
  t.hidden = false;
  clearTimeout(bildir.z);
  bildir.z = setTimeout(() => { t.hidden = true; }, 2200);
}

// Tek fiyatlı, satışta olan ürün: ad ile fiyat aynı satırda, arası noktalı.
function tekFiyat(u) {
  if (u.tukendi) return false;
  const f = (u.fiyatlar || []).filter((x) => x && x.fiyat != null && x.fiyat !== '');
  return f.length === 1 && !f[0].ad;
}

function fiyatHtml(u) {
  const f = (u.fiyatlar || []).filter((x) => x && x.fiyat != null && x.fiyat !== '');
  if (!f.length) return '';
  if (f.length === 1 && !f[0].ad) return `<b class="fiyat">${fiyatYaz(f[0].fiyat)}</b>`;
  return `<span class="fiyatlar">${f.map((x) => `<span>${x.ad ? `<small>${esc(x.ad)}</small> ` : ''}<b>${fiyatYaz(x.fiyat)}</b></span>`).join('')}</span>`;
}

function ciz(m) {
  const i = m.isletme || {};
  document.title = (i.ad ? i.ad + ' · ' : '') + 'Menü';
  const kats = (m.kategoriler || []).filter((k) => !k.gizli)
    .map((k) => ({ ...k, urunler: (m.urunler || []).filter((u) => u.kategoriId === k.id && !u.gizli) }))
    .filter((k) => k.urunler.length);

  const bas = $('#bas');
  bas.classList.toggle('kapakli', !!i.kapak);
  bas.style.backgroundImage = i.kapak ? `linear-gradient(180deg, rgba(24,14,8,.15) 0%, rgba(24,14,8,.55) 45%, rgba(24,14,8,.92) 100%), url(${JSON.stringify(String(i.kapak))})` : '';
  bas.innerHTML = `
    <div class="bas-ic">
      <p class="ust-yazi">Menü</p>
      <h1>${esc(i.ad || 'Menü')}</h1>
      ${i.altBaslik ? `<p class="alt-baslik">${esc(i.altBaslik)}</p>` : ''}
      <div class="bilgi">
        ${i.saat ? `<span>${esc(i.saat)}</span>` : ''}
        ${i.wifiAd ? `<button type="button" class="wifi" data-sifre="${esc(i.wifiSifre || '')}">Wi-Fi: <b>${esc(i.wifiAd)}</b>${i.wifiSifre ? ` · Şifre: <b>${esc(i.wifiSifre)}</b> <u>Kopyala</u>` : ''}</button>` : ''}
      </div>
    </div>`;

  $('#kategoriler').innerHTML = kats.map((k, n) => `<a href="#k-${esc(k.id)}" class="${n === 0 ? 'secili' : ''}" data-k="${esc(k.id)}">${esc(k.ad)}</a>`).join('');

  $('#menu').innerHTML = kats.length ? kats.map((k, n) => `
    <section id="k-${esc(k.id)}" class="kat">
      <h2><span class="no">${String(n + 1).padStart(2, '0')}</span><span class="ad">${esc(k.ad)}</span></h2>
      <ul>
        ${k.urunler.map((u) => `
          <li class="urun${u.tukendi ? ' yok' : ''}${u.foto ? ' fotolu' : ''}">
            <div class="urun-ic">
              ${tekFiyat(u) ? `<div class="satir"><h3>${esc(u.ad)}</h3><span class="nokta"></span>${fiyatHtml(u)}</div>` : `<h3>${esc(u.ad)}</h3>`}
              ${u.aciklama ? `<p>${esc(u.aciklama)}</p>` : ''}
              ${u.tukendi ? '<div class="urun-alt"><span class="yok-rozet">Şu an yok</span></div>' : tekFiyat(u) ? '' : `<div class="urun-alt">${fiyatHtml(u)}</div>`}
            </div>
            ${u.foto ? `<button type="button" class="foto" data-foto="${esc(u.foto)}" aria-label="${esc(u.ad)} fotoğrafı"><img src="${esc(u.foto)}" alt="" loading="lazy"></button>` : ''}
          </li>`).join('')}
      </ul>
    </section>`).join('') : '<p class="yukleniyor">Menü henüz hazırlanıyor.</p>';

  const g = m.guncelleme ? new Date(m.guncelleme) : null;
  $('#son').innerHTML = `
    ${i.not ? `<p class="not">${esc(i.not)}</p>` : ''}
    ${i.adres ? `<p>${esc(i.adres)}</p>` : ''}
    <p class="baglar">
      ${i.telefon ? `<a href="tel:${esc(String(i.telefon).replace(/[^\d+]/g, ''))}">${esc(i.telefon)}</a>` : ''}
      ${i.instagram ? `<a href="https://instagram.com/${esc(String(i.instagram).replace(/^@/, ''))}" rel="noopener">@${esc(String(i.instagram).replace(/^@/, ''))}</a>` : ''}
    </p>
    ${DEMO ? '<p class="guncel">Demo fotoğrafları: Unsplash</p>' : ''}
    ${g && !isNaN(g) ? `<p class="guncel">Fiyatlar ${g.getDate()} ${AYLAR[g.getMonth()]} ${g.getFullYear()} tarihinde güncellendi.</p>` : ''}`;

  olaylar();
}

function olaylar() {
  const wifi = $('.wifi');
  if (wifi && wifi.dataset.sifre) {
    wifi.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(wifi.dataset.sifre); bildir('Wi-Fi şifresi kopyalandı'); }
      catch { bildir('Şifre: ' + wifi.dataset.sifre); }
    });
  }
  const dlg = $('#foto-buyuk');
  document.querySelectorAll('.foto').forEach((b) => b.addEventListener('click', () => {
    dlg.querySelector('img').src = b.dataset.foto.replace(/w=\d+&h=\d+/, 'w=900&h=900');
    dlg.showModal();
  }));
  dlg.addEventListener('click', () => dlg.close());

  // Kategori şeridi: kaydırınca hangi bölümdeysek o seçili olsun.
  const nav = $('#kategoriler');
  const linkler = [...nav.querySelectorAll('a')];
  const sec = (id) => {
    linkler.forEach((a) => {
      const s = a.dataset.k === id;
      a.classList.toggle('secili', s);
      if (s) nav.scrollTo({ left: a.offsetLeft - 16, behavior: 'smooth' });
    });
  };
  let tikla = 0;
  linkler.forEach((a) => a.addEventListener('click', () => { tikla = Date.now(); sec(a.dataset.k); }));
  const bolumler = [...document.querySelectorAll('.kat')];
  const kontrol = () => {
    if (Date.now() - tikla < 800) return;
    const ust = nav.getBoundingClientRect().bottom + 12;
    let aktif = bolumler[0];
    for (const b of bolumler) if (b.getBoundingClientRect().top <= ust) aktif = b;
    if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) aktif = bolumler[bolumler.length - 1];
    if (aktif) sec(aktif.id.slice(2));
  };
  let bekle = null;
  window.addEventListener('scroll', () => { if (!bekle) bekle = requestAnimationFrame(() => { bekle = null; kontrol(); }); }, { passive: true });
}

(async function basla() {
  if (DEMO) { $('#demo-bant').hidden = false; document.body.classList.add('demo'); }
  try {
    ciz(await menuOku());
  } catch {
    $('#menu').innerHTML = '<p class="yukleniyor">Menü şu an açılamadı. Sayfayı yenilemeyi deneyin.</p>';
  }
})();
