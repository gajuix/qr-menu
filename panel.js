import { DEMO, YerelDepo, ApiDepo, esc, yeniId, fiyatYaz, fiyatOku } from './ortak.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const kucukHarf = (s) => String(s || '').toLocaleLowerCase('tr');
const sayiYaz = (n) => String(n ?? '').replace('.', ',');

let depo;
let M;                 // menü
let gorunum = 'menu';
let arama = '';
let geriAl = null;     // son toplu fiyat değişikliğinden önceki fiyatlar
let kuyruk = Promise.resolve();

// ---------- Bildirim ----------
function bildir(metin, hata = false) {
  const t = $('#bildirim');
  const dlg = $('#sayfa');
  (dlg.open ? dlg : document.body).appendChild(t);
  t.textContent = metin;
  t.classList.toggle('hata', hata);
  t.hidden = false;
  clearTimeout(bildir.z);
  bildir.z = setTimeout(() => { t.hidden = true; }, hata ? 4200 : 2400);
}

// Kayıtlar sırayla gider; hızlı art arda fiyat değişikliklerinde sıra karışmaz.
function kaydet(mesaj) {
  kuyruk = kuyruk.then(async () => {
    try {
      await depo.kaydet(M);
      if (mesaj) bildir(mesaj);
      return true;
    } catch (e) {
      if (e.giris) { girisEkrani(true, 'Oturum kapanmış, tekrar giriş yapın.'); return false; }
      if (e.cakisma) {
        bildir('Menü başka bir cihazda değişmiş. Son hâli yüklendi, değişikliğinizi tekrar yapın.', true);
        M = await depo.yukle();
        ciz();
        return false;
      }
      bildir(e.message || 'Kaydedilemedi', true);
      return false;
    }
  });
  return kuyruk;
}

// ---------- Yardımcılar ----------
const kategori = (id) => M.kategoriler.find((k) => k.id === id);
const urun = (id) => M.urunler.find((u) => u.id === id);
const kategoriUrunleri = (kid) => M.urunler.filter((u) => u.kategoriId === kid);

function fotoKucult(dosya, maks, kalite) {
  return new Promise((ok, no) => {
    const img = new Image();
    const url = URL.createObjectURL(dosya);
    img.onload = () => {
      const o = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * o);
      c.height = Math.round(img.naturalHeight * o);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      ok(c.toDataURL('image/jpeg', kalite));
    };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Bu fotoğraf açılamadı. JPG ya da PNG deneyin.')); };
    img.src = url;
  });
}

function sayfaAc(html) {
  const dlg = $('#sayfa');
  $('.sheet-ic', dlg).innerHTML = html;
  if (!dlg.open) dlg.showModal();
  $('.sheet-ic', dlg).scrollTop = 0;
  $$('[data-kapat]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
  return dlg;
}

// ---------- Üst ve alt ----------
function ciz() {
  $('#ust').innerHTML = `
    <div class="ust-satir">
      <div><div class="isletme">Menü paneli</div><h1>${esc(M.isletme?.ad || 'Menü')}</h1></div>
      <a class="btn kucuk-btn" href="index.html">Menüyü gör</a>
    </div>`;
  $('#alt').hidden = false;
  $$('#alt button').forEach((b) => b.classList.toggle('secili', b.dataset.git === gorunum));
  if (gorunum === 'menu') menuGorunum();
  else if (gorunum === 'toplu') topluGorunum();
  else ayarGorunum();
}

// ---------- Menü ----------
function menuGorunum() {
  $('#ana').innerHTML = `
    <div class="ara"><input type="search" id="ara" placeholder="Ürün ara" value="${esc(arama)}" autocomplete="off"></div>
    <p class="ipucu-ust">Fiyata dokunup yenisini yazın; klavyeyi kapatınca kendiliğinden kaydedilir. Biten ürünü <b>Var</b> düğmesiyle <b>Yok</b> yapın.</p>
    <div id="liste"></div>
    <button type="button" class="btn genis" id="kat-ekle">+ Kategori ekle</button>`;
  listeCiz();
  $('#ara').addEventListener('input', (e) => { arama = e.target.value; listeCiz(); });
  $('#kat-ekle').addEventListener('click', () => kategoriSayfa(null));
}

function urunSatir(u) {
  const f = u.fiyatlar || [];
  return `
    <li data-u="${esc(u.id)}" class="${u.tukendi ? 'yok' : ''}${u.gizli ? ' gizli' : ''}">
      <button type="button" class="u-ad" data-ac>
        ${u.foto ? `<img src="${esc(u.foto)}" alt="">` : ''}
        <span><b>${esc(u.ad)}</b>${u.gizli ? '<small>Menüde gizli</small>' : u.tukendi ? '<small class="turuncu">Menüde "Şu an yok" yazıyor</small>' : ''}</span>
      </button>
      <div class="u-sag">
        ${f.map((x, i) => `
          <label class="fiyat-kutu">${x.ad ? `<small>${esc(x.ad)}</small>` : ''}
            <input type="text" inputmode="decimal" data-fiyat="${i}" value="${esc(sayiYaz(x.fiyat))}" aria-label="${esc(u.ad)}${x.ad ? ' ' + esc(x.ad) : ''} fiyatı"><i>₺</i>
          </label>`).join('')}
        <button type="button" class="var-yok${u.tukendi ? ' yok' : ''}" data-tukendi aria-pressed="${u.tukendi ? 'true' : 'false'}">${u.tukendi ? 'Yok' : 'Var'}</button>
      </div>
    </li>`;
}

function listeCiz() {
  const q = kucukHarf(arama.trim());
  const html = M.kategoriler.map((k, n) => {
    let us = kategoriUrunleri(k.id);
    if (q) us = us.filter((u) => kucukHarf(u.ad).includes(q) || kucukHarf(u.aciklama).includes(q));
    if (q && !us.length) return '';
    return `
      <section class="kart kat-kart" data-k="${esc(k.id)}">
        <div class="kat-bas">
          <h3>${esc(k.ad)}${k.gizli ? ' <span class="rozet gri">Gizli</span>' : ''} <span class="adet">${kategoriUrunleri(k.id).length}</span></h3>
          <div class="kat-dugme">
            ${q ? '' : `<button type="button" class="ikon" data-kat-tasi="-1" aria-label="Kategoriyi yukarı taşı" ${n === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="ikon" data-kat-tasi="1" aria-label="Kategoriyi aşağı taşı" ${n === M.kategoriler.length - 1 ? 'disabled' : ''}>↓</button>`}
            <button type="button" class="btn kucuk-btn" data-kat-duzenle>Düzenle</button>
          </div>
        </div>
        <ul class="urun-liste">${us.map(urunSatir).join('') || '<li class="bos">Bu kategoride ürün yok.</li>'}</ul>
        ${q ? '' : '<button type="button" class="ekle-satir" data-urun-ekle>+ Ürün ekle</button>'}
      </section>`;
  }).join('');
  $('#liste').innerHTML = html || `<p class="bos-not">${q ? 'Aramaya uyan ürün yok.' : 'Henüz kategori yok. Aşağıdan ekleyin.'}</p>`;
  listeOlaylari();
}

function listeOlaylari() {
  $$('#liste [data-fiyat]').forEach((inp) => {
    inp.addEventListener('focus', () => inp.select());
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
    inp.addEventListener('change', () => {
      const u = urun(inp.closest('li').dataset.u);
      const x = u.fiyatlar[Number(inp.dataset.fiyat)];
      const v = fiyatOku(inp.value);
      if (v === null) { inp.value = sayiYaz(x.fiyat); bildir('Fiyat anlaşılamadı. Sadece rakam yazın, ör. 145', true); return; }
      if (v === x.fiyat) { inp.value = sayiYaz(v); return; }
      x.fiyat = v;
      inp.value = sayiYaz(v);
      kaydet(`${u.ad}${x.ad ? ' (' + x.ad + ')' : ''}: ${fiyatYaz(v)} kaydedildi`);
    });
  });
  $$('#liste [data-tukendi]').forEach((b) => b.addEventListener('click', () => {
    const li = b.closest('li');
    const u = urun(li.dataset.u);
    u.tukendi = !u.tukendi;
    li.outerHTML = urunSatir(u);
    listeOlaylari();
    kaydet(u.tukendi ? `${u.ad}: menüde "Şu an yok" yazıyor` : `${u.ad} yeniden menüde`);
  }));
  $$('#liste [data-ac]').forEach((b) => b.addEventListener('click', () => urunSayfa(b.closest('li').dataset.u)));
  $$('#liste [data-urun-ekle]').forEach((b) => b.addEventListener('click', () => urunSayfa(null, b.closest('section').dataset.k)));
  $$('#liste [data-kat-duzenle]').forEach((b) => b.addEventListener('click', () => kategoriSayfa(b.closest('section').dataset.k)));
  $$('#liste [data-kat-tasi]').forEach((b) => b.addEventListener('click', () => {
    const i = M.kategoriler.findIndex((k) => k.id === b.closest('section').dataset.k);
    const j = i + Number(b.dataset.katTasi);
    if (j < 0 || j >= M.kategoriler.length) return;
    [M.kategoriler[i], M.kategoriler[j]] = [M.kategoriler[j], M.kategoriler[i]];
    listeCiz();
    kaydet('Sıralama kaydedildi');
  }));
}

// ---------- Ürün sayfası ----------
function urunSayfa(id, kategoriId) {
  const yeni = !id;
  const u = yeni ? { id: yeniId(), kategoriId, ad: '', aciklama: '', fiyatlar: [{ ad: '', fiyat: null }], foto: '', tukendi: false, gizli: false } : structuredClone(urun(id));
  let foto = u.foto;
  let fiyatlar = u.fiyatlar.length ? u.fiyatlar.map((x) => ({ ...x })) : [{ ad: '', fiyat: null }];

  const fiyatSatirlari = () => `
    ${fiyatlar.length > 1 ? '<div class="fiyat-bas"><span>Boy / seçenek</span><span>Fiyat (₺)</span><span></span></div>' : ''}
    ${fiyatlar.map((x, i) => `
      <div class="fiyat-satir${fiyatlar.length > 1 ? ' coklu' : ''}">
        ${fiyatlar.length > 1 ? `<input type="text" data-boy="${i}" value="${esc(x.ad)}" placeholder="ör. Büyük" maxlength="30">` : ''}
        <input type="text" inputmode="decimal" data-f="${i}" value="${esc(x.fiyat == null ? '' : sayiYaz(x.fiyat))}" placeholder="ör. 140">
        ${fiyatlar.length > 1 ? `<button type="button" class="sil-x" data-fsil="${i}" aria-label="Bu seçeneği kaldır">×</button>` : ''}
      </div>`).join('')}
    <button type="button" class="baglanti" id="boy-ekle">+ ${fiyatlar.length > 1 ? 'Seçenek ekle' : 'Küçük / büyük gibi boy ekle'}</button>`;

  const fotoHtml = () => foto
    ? `<div class="foto-on"><img src="${esc(foto)}" alt=""><div><label class="btn kucuk-btn">Değiştir<input type="file" accept="image/*" id="foto-sec" hidden></label><button type="button" class="btn kucuk-btn tehlike-cizgi" id="foto-kaldir">Kaldır</button></div></div>`
    : `<label class="btn genis kesik">Fotoğraf ekle (isteğe bağlı)<input type="file" accept="image/*" id="foto-sec" hidden></label>`;

  const dlg = sayfaAc(`
    <div class="sheet-bas"><h2>${yeni ? 'Yeni ürün' : 'Ürünü düzenle'}</h2><button type="button" class="kapat" data-kapat aria-label="Kapat">×</button></div>
    <form class="form" id="urun-form" novalidate>
      <div class="alan"><label for="u-ad">Ürün adı</label><input id="u-ad" value="${esc(u.ad)}" maxlength="80" placeholder="ör. Latte" autocomplete="off"></div>
      <div class="alan"><label>Fiyat</label><div id="fiyat-alan">${fiyatSatirlari()}</div></div>
      <div class="alan"><label for="u-aciklama">Açıklama (isteğe bağlı)</label><textarea id="u-aciklama" rows="2" maxlength="200" placeholder="ör. Bitter çikolata ile">${esc(u.aciklama)}</textarea></div>
      <div class="alan"><label for="u-kat">Kategori</label><select id="u-kat">${M.kategoriler.map((k) => `<option value="${esc(k.id)}" ${k.id === u.kategoriId ? 'selected' : ''}>${esc(k.ad)}</option>`).join('')}</select></div>
      <div class="alan"><label>Fotoğraf</label><div id="foto-alan">${fotoHtml()}</div></div>
      <label class="anahtar"><input type="checkbox" id="u-tukendi" ${u.tukendi ? 'checked' : ''}> Şu an yok (menüde görünür, "Şu an yok" yazar)</label>
      <label class="anahtar"><input type="checkbox" id="u-gizli" ${u.gizli ? 'checked' : ''}> Menüde gizle</label>
      <div class="uyarilar" id="u-uyari"></div>
      <div class="dugmeler"><button type="submit" class="btn ana">${yeni ? 'Ürünü ekle' : 'Kaydet'}</button></div>
      ${yeni ? '' : `
        <div class="dugmeler iki-d">
          <button type="button" class="btn" data-tasi="-1">↑ Yukarı taşı</button>
          <button type="button" class="btn" data-tasi="1">↓ Aşağı taşı</button>
        </div>
        <button type="button" class="btn tehlike-cizgi genis" id="u-sil">Ürünü sil</button>`}
    </form>`);

  const fiyatOkuForm = () => {
    $$('[data-f]', dlg).forEach((i) => { fiyatlar[Number(i.dataset.f)].fiyatYazi = i.value; });
    $$('[data-boy]', dlg).forEach((i) => { fiyatlar[Number(i.dataset.boy)].ad = i.value; });
  };
  const fiyatOlaylari = () => {
    $('#boy-ekle', dlg).addEventListener('click', () => {
      fiyatOkuForm();
      fiyatlar.forEach((x) => { if (x.fiyatYazi !== undefined) x.fiyat = fiyatOku(x.fiyatYazi) ?? x.fiyat; });
      if (fiyatlar.length === 1 && !fiyatlar[0].ad) fiyatlar[0].ad = 'Küçük';
      fiyatlar.push({ ad: fiyatlar.length === 1 ? 'Büyük' : '', fiyat: null });
      $('#fiyat-alan', dlg).innerHTML = fiyatSatirlari();
      fiyatOlaylari();
      $$('[data-f]', dlg).at(-1).focus();
    });
    $$('[data-fsil]', dlg).forEach((b) => b.addEventListener('click', () => {
      fiyatOkuForm();
      fiyatlar.forEach((x) => { if (x.fiyatYazi !== undefined) x.fiyat = fiyatOku(x.fiyatYazi) ?? x.fiyat; });
      fiyatlar.splice(Number(b.dataset.fsil), 1);
      if (fiyatlar.length === 1) fiyatlar[0].ad = '';
      $('#fiyat-alan', dlg).innerHTML = fiyatSatirlari();
      fiyatOlaylari();
    }));
  };
  fiyatOlaylari();

  const fotoOlaylari = () => {
    $('#foto-sec', dlg)?.addEventListener('change', async (e) => {
      const d = e.target.files[0];
      if (!d) return;
      $('#foto-alan', dlg).innerHTML = '<p class="kucuk">Fotoğraf hazırlanıyor…</p>';
      try {
        const veri = await fotoKucult(d, depo.demo ? 640 : 1000, depo.demo ? 0.72 : 0.82);
        foto = await depo.fotoYukle(veri);
      } catch (err) {
        bildir(err.message || 'Fotoğraf yüklenemedi', true);
      }
      $('#foto-alan', dlg).innerHTML = fotoHtml();
      fotoOlaylari();
    });
    $('#foto-kaldir', dlg)?.addEventListener('click', () => { foto = ''; $('#foto-alan', dlg).innerHTML = fotoHtml(); fotoOlaylari(); });
  };
  fotoOlaylari();

  $('#urun-form', dlg).addEventListener('submit', (e) => {
    e.preventDefault();
    fiyatOkuForm();
    const hatalar = [];
    const ad = $('#u-ad', dlg).value.trim();
    if (!ad) hatalar.push('Ürün adını yazın.');
    const temiz = [];
    for (const x of fiyatlar) {
      const v = fiyatOku(x.fiyatYazi);
      const boyAd = String(x.ad || '').trim();
      if (v === null) { hatalar.push(fiyatlar.length > 1 ? `${boyAd || 'Bir seçenek'} için fiyat yazın (sadece rakam).` : 'Fiyatı yazın (sadece rakam, ör. 140).'); continue; }
      if (fiyatlar.length > 1 && !boyAd) { hatalar.push('Her fiyatın yanına boy ya da seçenek adını yazın (ör. Küçük, Büyük).'); continue; }
      temiz.push({ ad: fiyatlar.length > 1 ? boyAd : '', fiyat: v });
    }
    if (hatalar.length) {
      $('#u-uyari', dlg).innerHTML = [...new Set(hatalar)].map((h) => `<div class="uyari-kutu hata">${esc(h)}</div>`).join('');
      return;
    }
    const kayit = {
      ...u, ad, aciklama: $('#u-aciklama', dlg).value.trim(), kategoriId: $('#u-kat', dlg).value,
      fiyatlar: temiz, foto, tukendi: $('#u-tukendi', dlg).checked, gizli: $('#u-gizli', dlg).checked
    };
    if (yeni) M.urunler.push(kayit);
    else {
      const i = M.urunler.findIndex((x) => x.id === id);
      const katDegisti = M.urunler[i].kategoriId !== kayit.kategoriId;
      if (katDegisti) { M.urunler.splice(i, 1); M.urunler.push(kayit); } else M.urunler[i] = kayit;
    }
    dlg.close();
    listeCiz();
    kaydet(yeni ? `${ad} menüye eklendi` : `${ad} kaydedildi`);
  });

  $$('[data-tasi]', dlg).forEach((b) => b.addEventListener('click', () => {
    const yon = Number(b.dataset.tasi);
    const i = M.urunler.findIndex((x) => x.id === id);
    let j = i + yon;
    while (j >= 0 && j < M.urunler.length && M.urunler[j].kategoriId !== M.urunler[i].kategoriId) j += yon;
    if (j < 0 || j >= M.urunler.length) { bildir(yon < 0 ? 'Zaten en üstte' : 'Zaten en altta'); return; }
    [M.urunler[i], M.urunler[j]] = [M.urunler[j], M.urunler[i]];
    listeCiz();
    kaydet('Sıralama kaydedildi');
  }));

  const sil = $('#u-sil', dlg);
  sil?.addEventListener('click', () => {
    if (!sil.dataset.emin) { sil.dataset.emin = '1'; sil.textContent = 'Emin misiniz? Silmek için tekrar basın'; sil.classList.add('tehlike'); return; }
    M.urunler = M.urunler.filter((x) => x.id !== id);
    dlg.close();
    listeCiz();
    kaydet(`${u.ad} silindi`);
  });
  if (yeni) setTimeout(() => $('#u-ad', dlg).focus(), 50);
}

// ---------- Kategori sayfası ----------
function kategoriSayfa(id) {
  const yeni = !id;
  const k = yeni ? { id: yeniId(), ad: '', gizli: false } : { ...kategori(id) };
  const adet = yeni ? 0 : kategoriUrunleri(id).length;
  const dlg = sayfaAc(`
    <div class="sheet-bas"><h2>${yeni ? 'Yeni kategori' : 'Kategoriyi düzenle'}</h2><button type="button" class="kapat" data-kapat aria-label="Kapat">×</button></div>
    <form class="form" id="kat-form" novalidate>
      <div class="alan"><label for="k-ad">Kategori adı</label><input id="k-ad" value="${esc(k.ad)}" maxlength="50" placeholder="ör. Soğuk Kahveler" autocomplete="off"></div>
      <label class="anahtar"><input type="checkbox" id="k-gizli" ${k.gizli ? 'checked' : ''}> Menüde gizle (ör. sadece yazın satılanlar)</label>
      <div class="uyarilar" id="k-uyari"></div>
      <div class="dugmeler"><button type="submit" class="btn ana">${yeni ? 'Kategoriyi ekle' : 'Kaydet'}</button></div>
      ${yeni ? '' : `<button type="button" class="btn tehlike-cizgi genis" id="k-sil">Kategoriyi sil${adet ? ` (içindeki ${adet} ürünle birlikte)` : ''}</button>`}
    </form>`);
  $('#kat-form', dlg).addEventListener('submit', (e) => {
    e.preventDefault();
    const ad = $('#k-ad', dlg).value.trim();
    if (!ad) { $('#k-uyari', dlg).innerHTML = '<div class="uyari-kutu hata">Kategori adını yazın.</div>'; return; }
    const kayit = { ...k, ad, gizli: $('#k-gizli', dlg).checked };
    if (yeni) M.kategoriler.push(kayit);
    else M.kategoriler[M.kategoriler.findIndex((x) => x.id === id)] = kayit;
    dlg.close();
    listeCiz();
    kaydet(yeni ? `${ad} kategorisi eklendi` : `${ad} kaydedildi`);
  });
  const sil = $('#k-sil', dlg);
  sil?.addEventListener('click', () => {
    if (!sil.dataset.emin) { sil.dataset.emin = '1'; sil.textContent = adet ? `Emin misiniz? ${adet} ürün de silinecek. Tekrar basın` : 'Emin misiniz? Tekrar basın'; sil.classList.add('tehlike'); return; }
    M.kategoriler = M.kategoriler.filter((x) => x.id !== id);
    M.urunler = M.urunler.filter((x) => x.kategoriId !== id);
    dlg.close();
    listeCiz();
    kaydet(`${k.ad} silindi`);
  });
  if (yeni) setTimeout(() => $('#k-ad', dlg).focus(), 50);
}

// ---------- Toplu fiyat ----------
function yuvarla(v, adim) {
  if (!adim) return Math.round(v * 100) / 100;
  return Math.max(adim, Math.round(v / adim) * adim);
}

function topluGorunum() {
  $('#ana').innerHTML = `
    <section class="kart">
      <h3>Toplu zam ya da indirim</h3>
      <p class="kucuk">Oranı yazın, aşağıda yeni fiyatları görün, uygunsa uygulayın. İndirim için başına eksi koyun (ör. -10).</p>
      <div class="iki">
        <div class="alan"><label for="oran">Oran (%)</label><input id="oran" type="text" inputmode="decimal" value="10"></div>
        <div class="alan"><label for="yuv">Yuvarlama</label>
          <select id="yuv"><option value="0">Yuvarlama yok</option><option value="1">Tam liraya</option><option value="5" selected>5'in katına</option><option value="10">10'un katına</option></select>
        </div>
      </div>
      <div class="alan"><label for="kapsam">Hangi ürünler</label>
        <select id="kapsam"><option value="">Tüm menü</option>${M.kategoriler.map((k) => `<option value="${esc(k.id)}">${esc(k.ad)}</option>`).join('')}</select>
      </div>
    </section>
    ${geriAl ? `<div class="bant geri-bant"><span>${esc(geriAl.metin)}</span><button type="button" class="btn kucuk-btn" id="geri">Geri al</button></div>` : ''}
    <div id="onizleme"></div>`;
  const hesapla = () => {
    const oran = fiyatOku(String($('#oran').value).replace('-', '')) ;
    const isaret = String($('#oran').value).trim().startsWith('-') ? -1 : 1;
    const adim = Number($('#yuv').value);
    const kapsam = $('#kapsam').value;
    if (oran === null || oran === 0 || oran > 200) {
      $('#onizleme').innerHTML = '<p class="bos-not">Oranı yazın (ör. 10 ya da -5).</p>';
      return null;
    }
    const katsayi = 1 + (isaret * oran) / 100;
    const degisim = [];
    for (const u of M.urunler) {
      if (kapsam && u.kategoriId !== kapsam) continue;
      u.fiyatlar.forEach((x, i) => {
        const yeni = yuvarla(x.fiyat * katsayi, adim);
        if (yeni !== x.fiyat) degisim.push({ u, i, eski: x.fiyat, yeni });
      });
    }
    const urunSayisi = new Set(degisim.map((d) => d.u.id)).size;
    $('#onizleme').innerHTML = degisim.length ? `
      <ul class="liste onizleme">
        ${degisim.map((d) => `<li><span>${esc(d.u.ad)}${d.u.fiyatlar[d.i].ad ? ` <small>${esc(d.u.fiyatlar[d.i].ad)}</small>` : ''}</span><span class="eski">${fiyatYaz(d.eski)}</span><span class="yeni">${fiyatYaz(d.yeni)}</span></li>`).join('')}
      </ul>
      <div class="dugmeler yapiskan"><button type="button" class="btn ana" id="uygula">${urunSayisi} üründe uygula</button></div>`
      : '<p class="bos-not">Bu oranla değişen fiyat yok.</p>';
    $('#uygula')?.addEventListener('click', async () => {
      const once = {};
      degisim.forEach((d) => { once[d.u.id] = once[d.u.id] || d.u.fiyatlar.map((x) => ({ ...x })); });
      degisim.forEach((d) => { d.u.fiyatlar[d.i].fiyat = d.yeni; });
      const metin = `%${isaret < 0 ? '-' : ''}${sayiYaz(oran)} değişiklik ${urunSayisi} ürüne uygulandı.`;
      const tamam = await kaydet(metin);
      if (tamam) { geriAl = { once, metin }; topluGorunum(); window.scrollTo(0, 0); }
    });
    return degisim;
  };
  ['#oran', '#yuv', '#kapsam'].forEach((s) => $(s).addEventListener('input', hesapla));
  hesapla();
  $('#geri')?.addEventListener('click', async () => {
    for (const [uid, fiyatlar] of Object.entries(geriAl.once)) { const u = urun(uid); if (u) u.fiyatlar = fiyatlar; }
    geriAl = null;
    const tamam = await kaydet('Eski fiyatlara dönüldü');
    if (tamam) topluGorunum();
  });
}

// ---------- Kafe bilgileri ----------
function ayarGorunum() {
  const i = M.isletme || {};
  const menuAdres = new URL('./', location.href).href;
  const alan = (id, etiket, deger, ek = '') => `<div class="alan"><label for="i-${id}">${etiket}</label><input id="i-${id}" value="${esc(deger || '')}" ${ek}></div>`;
  $('#ana').innerHTML = `
    <form class="kart ayar-form" id="isletme-form" novalidate>
      <h3>Menünün üstünde ve altında görünenler</h3>
      ${alan('ad', 'Kafe adı', i.ad, 'maxlength="60"')}
      <div class="alan"><label>Kapak fotoğrafı (menünün en üstünde)</label><div id="kapak-alan"></div></div>
      ${alan('altBaslik', 'Kısa tanıtım (isteğe bağlı)', i.altBaslik, 'maxlength="80" placeholder="ör. Kahve, tatlı ve tost"')}
      ${alan('saat', 'Çalışma saatleri', i.saat, 'maxlength="80" placeholder="ör. Her gün 08:00 - 23:00"')}
      <div class="iki">${alan('wifiAd', 'Wi-Fi adı', i.wifiAd, 'maxlength="40" autocomplete="off"')}${alan('wifiSifre', 'Wi-Fi şifresi', i.wifiSifre, 'maxlength="40" autocomplete="off"')}</div>
      ${alan('adres', 'Adres', i.adres, 'maxlength="150"')}
      <div class="iki">${alan('telefon', 'Telefon', i.telefon, 'type="tel" maxlength="20"')}${alan('instagram', 'Instagram', i.instagram, 'maxlength="40" placeholder="kullanıcı adı"')}</div>
      <div class="alan"><label for="i-not">Menünün altındaki not (isteğe bağlı)</label><textarea id="i-not" rows="2" maxlength="200">${esc(i.not || '')}</textarea></div>
      <button type="submit" class="btn ana">Kaydet</button>
    </form>
    <section class="kart">
      <h3>Menü adresi</h3>
      <p class="kucuk">Masalardaki QR kod bu adresi açar. Fiyatı burada değiştirdiğiniz anda menüde de değişir; QR kodu yeniden bastırmanız gerekmez.</p>
      <input type="text" readonly value="${esc(menuAdres)}" class="adres-kutu" id="menu-adres">
      <div class="dugmeler iki-d"><button type="button" class="btn" id="adres-kopyala">Kopyala</button><a class="btn" href="index.html">Menüyü aç</a></div>
    </section>
    ${depo.demo ? `
    <section class="kart">
      <h3>Demo</h3>
      <p class="kucuk">Bu bir deneme sürümü. Yaptığınız değişiklikler sadece bu telefonda kalır.</p>
      <button type="button" class="btn tehlike-cizgi" id="sifirla">Örnek menüye geri dön</button>
    </section>` : `
    <form class="kart ayar-form" id="sifre-form" novalidate>
      <h3>Şifre</h3>
      <div class="alan"><label for="s-eski">Şu anki şifre</label><input id="s-eski" type="password" autocomplete="current-password"></div>
      <div class="alan"><label for="s-yeni">Yeni şifre (en az 6 karakter)</label><input id="s-yeni" type="password" autocomplete="new-password"></div>
      <button type="submit" class="btn">Şifreyi değiştir</button>
    </form>
    <section class="kart"><button type="button" class="btn tehlike-cizgi" id="cikis">Bu cihazda çıkış yap</button></section>`}`;

  let kapak = i.kapak || '';
  const kapakHtml = () => kapak
    ? `<div class="foto-on kapak-on"><img src="${esc(kapak)}" alt=""><div><label class="btn kucuk-btn">Değiştir<input type="file" accept="image/*" id="kapak-sec" hidden></label><button type="button" class="btn kucuk-btn tehlike-cizgi" id="kapak-kaldir">Kaldır</button></div></div>`
    : `<label class="btn genis kesik">Kapak fotoğrafı ekle (isteğe bağlı)<input type="file" accept="image/*" id="kapak-sec" hidden></label>`;
  const kapakOlaylari = () => {
    $('#kapak-alan').innerHTML = kapakHtml();
    $('#kapak-sec')?.addEventListener('change', async (e) => {
      const d = e.target.files && e.target.files[0];
      if (!d) return;
      $('#kapak-alan').innerHTML = '<p class="kucuk">Fotoğraf hazırlanıyor…</p>';
      try {
        kapak = await depo.fotoYukle(await fotoKucult(d, depo.demo ? 1000 : 1600, depo.demo ? 0.7 : 0.8));
      } catch (err) { bildir(err.message, true); }
      kapakOlaylari();
    });
    $('#kapak-kaldir')?.addEventListener('click', () => { kapak = ''; kapakOlaylari(); });
  };
  kapakOlaylari();

  $('#isletme-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = (id) => $('#i-' + id).value.trim();
    if (!v('ad')) { bildir('Kafe adını yazın.', true); return; }
    M.isletme = { ad: v('ad'), kapak, altBaslik: v('altBaslik'), saat: v('saat'), wifiAd: v('wifiAd'), wifiSifre: v('wifiSifre'), adres: v('adres'), telefon: v('telefon'), instagram: v('instagram').replace(/^@/, ''), not: v('not') };
    $('#ust h1').textContent = M.isletme.ad;
    kaydet('Bilgiler kaydedildi');
  });
  $('#adres-kopyala').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(menuAdres); bildir('Adres kopyalandı'); }
    catch { $('#menu-adres').select(); bildir('Adresi seçtim, kopyalayabilirsiniz'); }
  });
  const sf = $('#sifirla');
  sf?.addEventListener('click', async () => {
    if (!sf.dataset.emin) { sf.dataset.emin = '1'; sf.textContent = 'Emin misiniz? Tekrar basın'; sf.classList.add('tehlike'); return; }
    await depo.sifirla();
    M = await depo.yukle();
    geriAl = null;
    gorunum = 'menu';
    ciz();
    bildir('Örnek menü geri yüklendi');
  });
  $('#sifre-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const yeni = $('#s-yeni').value;
    if (yeni.length < 6) { bildir('Yeni şifre en az 6 karakter olmalı.', true); return; }
    try { await depo.sifreDegistir($('#s-eski').value, yeni); bildir('Şifre değişti'); e.target.reset(); }
    catch (err) { bildir(err.message, true); }
  });
  $('#cikis')?.addEventListener('click', async () => { await depo.cikis().catch(() => {}); location.reload(); });
}

// ---------- Giriş ----------
function girisEkrani(kurulu, hata = '') {
  $('#alt').hidden = true;
  $('#ust').innerHTML = '<div class="ust-satir"><div><div class="isletme">Menü paneli</div><h1>Giriş</h1></div></div>';
  $('#ana').innerHTML = `
    <div class="giris">
      <img src="icon.svg" alt="" width="64" height="64">
      <h1>${kurulu ? 'Menü paneline giriş' : 'Panel şifresini belirleyin'}</h1>
      <p>${kurulu ? 'Şifrenizi yazın.' : 'Bu şifreyle fiyatları değiştireceksiniz. En az 6 karakter.'}</p>
      <form class="form" id="giris-form" novalidate>
        <div class="alan"><label for="g-sifre">Şifre</label><input id="g-sifre" type="password" autocomplete="${kurulu ? 'current-password' : 'new-password'}"></div>
        ${kurulu ? '' : '<div class="alan"><label for="g-tekrar">Şifre tekrar</label><input id="g-tekrar" type="password" autocomplete="new-password"></div>'}
        ${hata ? `<div class="uyari-kutu hata">${esc(hata)}</div>` : ''}
        <button type="submit" class="btn ana">${kurulu ? 'Giriş yap' : 'Şifreyi kaydet'}</button>
      </form>
    </div>`;
  $('#giris-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const s = $('#g-sifre').value;
    try {
      if (kurulu) await depo.giris(s);
      else {
        if (s.length < 6) throw new Error('Şifre en az 6 karakter olmalı');
        if (s !== $('#g-tekrar').value) throw new Error('İki şifre aynı değil');
        await depo.kurulum(s);
      }
      await basla();
    } catch (err) { girisEkrani(kurulu, err.message); }
  });
  setTimeout(() => $('#g-sifre')?.focus(), 50);
}

// ---------- Başlat ----------
async function basla() {
  try {
    M = await depo.yukle();
  } catch (e) {
    if (e.giris) { try { const d = await depo.durum(); girisEkrani(d.kurulu); } catch (e2) { $('#ana').innerHTML = `<p class="yukleniyor">${esc(e2.message)}</p>`; } return; }
    $('#ana').innerHTML = `<p class="yukleniyor">${esc(e.message)}</p>`;
    return;
  }
  M.kategoriler ||= [];
  M.urunler ||= [];
  M.isletme ||= {};
  ciz();
}

$$('#alt button').forEach((b) => b.addEventListener('click', () => { gorunum = b.dataset.git; ciz(); window.scrollTo(0, 0); }));
$('#sayfa').addEventListener('click', (e) => { if (e.target.id === 'sayfa') e.target.close(); });

depo = DEMO ? new YerelDepo() : new ApiDepo(window.MENU_API);
if (DEMO) { $('#demo-bant').hidden = false; document.body.classList.add('demo'); }
basla();
