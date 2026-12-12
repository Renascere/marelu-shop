(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var ICONS = {
    'Games': '<path d="M6 11h4M8 9v4M15 12h.01M18 10h.01"/><rect x="2" y="6" width="20" height="12" rx="6"/>',
    'Eletrodomésticos': '<path d="M7 3h10l-1 9a4 4 0 0 1-8 0z"/><rect x="8" y="16" width="8" height="5" rx="1"/>',
    'Ferramentas': '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    'Beleza e Cuidado Pessoal': '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    'Celulares e Telefones': '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
    'Informática': '<rect x="4" y="5" width="16" height="11" rx="1"/><path d="M2 20h20"/>',
    'Eletrônicos, Áudio e Vídeo': '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="7" rx="1"/><rect x="17" y="14" width="4" height="7" rx="1"/>',
    'Esportes e Fitness': '<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',
    'Calçados, Roupas e Bolsas': '<path d="M8 3L3 6l2 4 3-1v12h8V9l3 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
    'Acessórios para Veículos': '<path d="M5 16l1.5-5h11L19 16"/><rect x="3" y="16" width="18" height="4" rx="1"/><path d="M7 20v1M17 20v1"/>'
  };
  var DATA = null, FAV = [];
  var st = { q: '', cats: [], min: null, max: null, sort: 'rank', onlyFav: false };
  try { FAV = JSON.parse(localStorage.getItem('marelu_fav') || '[]'); } catch (e) { FAV = []; }

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function norm(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function brl(n) { return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  function dm(iso) { var p = iso.split('-'); return p[2] + '/' + p[1]; }
  function num(v) { v = String(v).replace(/[^\d,]/g, '').replace(',', '.'); return v === '' ? null : parseFloat(v); }
  function svg(cat) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[cat] || ICONS['Informática']) + '</svg>'; }
  function saveFav() { try { localStorage.setItem('marelu_fav', JSON.stringify(FAV)); } catch (e) {} $('#favCount').textContent = FAV.length; }

  function card(p) {
    var on = FAV.indexOf(p.id) > -1;
    var wa = 'https://wa.me/?text=' + encodeURIComponent(p.name + ' - ' + brl(p.price) + ' (preço de ' + dm(p.priceDate) + ') ' + p.link);
    return '<article class="card" data-id="' + p.id + '">' +
      '<span class="rank" title="#' + p.rank + ' em ' + esc(p.category) + ' no ranking do Mercado Livre">#' + p.rank + '<span class="rk"> em ' + esc(p.category) + '</span></span>' +
      '<button class="fav' + (on ? ' on' : '') + '" data-fav="' + p.id + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Remover dos favoritos' : 'Adicionar aos favoritos') + '"><svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9z"/></svg></button>' +
      '<a class="card-img" href="' + p.link + '" target="_blank" rel="sponsored nofollow noopener"><img src="' + p.image + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async" width="300" height="300" referrerpolicy="no-referrer"></a>' +
      '<div class="card-b">' +
      '<a class="name" href="' + p.link + '" target="_blank" rel="sponsored nofollow noopener">' + esc(p.name) + '</a>' +
      (p.rating ? '<div class="stars">★ ' + String(p.rating).replace('.', ',') + ' <span>no anúncio</span></div>' : '') +
      '<div class="price">' + brl(p.price) + '</div>' +
      '<div class="pdate">Preço consultado em ' + dm(p.priceDate) + '</div>' +
      '<a class="buy" href="' + p.link + '" target="_blank" rel="sponsored nofollow noopener">Ver no Mercado Livre</a>' +
      '<div class="card-links"><a href="' + p.link + '" target="_blank" rel="sponsored nofollow noopener">Ver preço atual no Mercado Livre</a>' +
      '<a class="wa" href="' + wa + '" target="_blank" rel="noopener" aria-label="Compartilhar no WhatsApp">WhatsApp</a></div>' +
      '</div></article>';
  }

  function filtered() {
    var q = norm(st.q).trim().split(/\s+/).filter(Boolean);
    var list = DATA.products.filter(function (p) {
      if (st.cats.length && st.cats.indexOf(p.category) < 0) return false;
      if (st.min !== null && p.price < st.min) return false;
      if (st.max !== null && p.price > st.max) return false;
      if (st.onlyFav && FAV.indexOf(p.id) < 0) return false;
      if (q.length) { var hay = norm(p.name + ' ' + p.category); for (var i = 0; i < q.length; i++) if (hay.indexOf(q[i]) < 0) return false; }
      return true;
    });
    if (st.sort === 'asc') list.sort(function (a, b) { return a.price - b.price; });
    else if (st.sort === 'desc') list.sort(function (a, b) { return b.price - a.price; });
    return list;
  }
  function isFiltering() { return !!(st.q.trim() || st.cats.length || st.min !== null || st.max !== null || st.onlyFav || st.sort !== 'rank'); }

  function renderTop() {
    var box = $('#destaques'); if (!box) return;
    if (isFiltering()) { box.hidden = true; return; }
    var tops = [];
    DATA.categories.forEach(function (c) {
      var it = DATA.products.filter(function (p) { return p.category === c; }).sort(function (a, b) { return a.rank - b.rank; })[0];
      if (it) tops.push(it);
    });
    $('#topRow').innerHTML = tops.map(function (p, i) {
      return '<a class="mini" href="' + p.link + '" target="_blank" rel="sponsored nofollow noopener"><span class="n">' + (i + 1) + '</span><img src="' + p.image + '" alt="' + esc(p.name) + '" loading="lazy" referrerpolicy="no-referrer" width="86" height="86"><div><div class="c">' + esc(p.category) + '</div><div class="t">' + esc(p.name) + '</div><div class="p">' + brl(p.price) + '</div></div></a>';
    }).join('');
    box.hidden = false;
  }

  function render() {
    var list = filtered(), out = $('#out'), html = '';
    var n = (st.cats.length ? 1 : 0) + (st.min !== null || st.max !== null ? 1 : 0) + (st.onlyFav ? 1 : 0);
    $('#filterBadge').hidden = !n; $('#filterBadge').textContent = n;
    $('#applyBtn').textContent = 'Ver ' + list.length + ' produto' + (list.length === 1 ? '' : 's');
    renderTop();
    document.querySelectorAll('.cat-btn').forEach(function (b) { b.classList.toggle('on', st.cats.length === 1 && st.cats[0] === b.dataset.cat); });
    if (!list.length) {
      html = '<div class="empty"><p><b>Nenhum produto encontrado.</b><br>' + (st.onlyFav && !FAV.length ? 'Você ainda não favoritou nada. Toque no coração de um produto.' : 'Tente outra busca ou limpe os filtros.') + '</p><button type="button" data-clear>Limpar filtros</button></div>';
    } else if (!isFiltering()) {
      DATA.categories.forEach(function (c) {
        var items = list.filter(function (p) { return p.category === c; });
        if (!items.length) return;
        html += '<section class="group"><h3 class="group-h">' + esc(c) + ' <small>mais vendidos</small><button type="button" data-only="' + esc(c) + '">Ver só esta ›</button></h3><div class="grid">' + items.map(card).join('') + '</div></section>';
      });
    } else {
      html = '<p class="count"><b>' + list.length + '</b> produto' + (list.length === 1 ? '' : 's') + '</p><div class="grid">' + list.map(card).join('') + '</div>';
    }
    out.innerHTML = html;
  }

  function setCats(arr) { st.cats = arr; document.querySelectorAll('#catChecks input').forEach(function (i) { i.checked = arr.indexOf(i.value) > -1; }); render(); }
  function openSheet(o) { $('#filters').classList.toggle('open', o); $('#sheetBg').hidden = !o; document.body.style.overflow = o ? 'hidden' : ''; }
  function openDrawer(o) { $('#drawer').classList.toggle('open', o); $('#drawer').setAttribute('aria-hidden', !o); $('#drawerBg').hidden = !o; $('#menuBtn').setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; }
  function scrollToProducts() { var el = $('#produtos'); if (el) el.scrollIntoView({ behavior: 'smooth' }); }
  function clearAll() {
    st = { q: '', cats: [], min: null, max: null, sort: 'rank', onlyFav: false };
    $('#q').value = ''; $('#pMin').value = ''; $('#pMax').value = ''; $('#sort').value = 'rank'; $('#onlyFav').checked = false;
    document.querySelectorAll('#catChecks input').forEach(function (i) { i.checked = false; });
    document.querySelectorAll('#priceChips button').forEach(function (b) { b.classList.remove('on'); });
    render();
  }

  function init() {
    $('#updDate').textContent = dm(DATA.updatedAt);
    var counts = {}; DATA.products.forEach(function (p) { counts[p.category] = (counts[p.category] || 0) + 1; });
    $('#catRow').innerHTML = DATA.categories.map(function (c) { return '<button class="cat-btn" type="button" data-cat="' + esc(c) + '">' + svg(c) + '<span>' + esc(c) + '</span></button>'; }).join('');
    $('#catChecks').innerHTML = DATA.categories.map(function (c) { return '<label class="check"><input type="checkbox" value="' + esc(c) + '"> ' + esc(c) + ' <small>' + (counts[c] || 0) + '</small></label>'; }).join('');
    $('#favCount').textContent = FAV.length;

    $('#catRow').addEventListener('click', function (e) { var b = e.target.closest('.cat-btn'); if (!b) return; var on = st.cats.length === 1 && st.cats[0] === b.dataset.cat; setCats(on ? [] : [b.dataset.cat]); if (!on) scrollToProducts(); });
    $('#catChecks').addEventListener('change', function () { st.cats = Array.prototype.map.call(document.querySelectorAll('#catChecks input:checked'), function (i) { return i.value; }); render(); });
    $('#q').addEventListener('input', function (e) { st.q = e.target.value; render(); });
    $('#searchForm').addEventListener('submit', function (e) { e.preventDefault(); $('#q').blur(); render(); scrollToProducts(); });
    function price() { st.min = num($('#pMin').value); st.max = num($('#pMax').value); document.querySelectorAll('#priceChips button').forEach(function (b) { b.classList.toggle('on', num(b.dataset.min) === st.min && num(b.dataset.max) === st.max); }); render(); }
    $('#pMin').addEventListener('input', price); $('#pMax').addEventListener('input', price);
    $('#priceChips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; var on = b.classList.contains('on'); $('#pMin').value = on ? '' : b.dataset.min; $('#pMax').value = on ? '' : b.dataset.max; price(); });
    $('#sort').addEventListener('change', function (e) { st.sort = e.target.value; render(); });
    $('#onlyFav').addEventListener('change', function (e) { st.onlyFav = e.target.checked; render(); });
    $('#clearBtn').addEventListener('click', clearAll);
    $('#filterBtn').addEventListener('click', function () { openSheet(true); });
    $('#sheetClose').addEventListener('click', function () { openSheet(false); });
    $('#applyBtn').addEventListener('click', function () { openSheet(false); scrollToProducts(); });
    $('#sheetBg').addEventListener('click', function () { openSheet(false); });
    $('#menuBtn').addEventListener('click', function () { openDrawer(true); });
    $('#drawerClose').addEventListener('click', function () { openDrawer(false); });
    $('#drawerBg').addEventListener('click', function () { openDrawer(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { openDrawer(false); openSheet(false); } });
    document.querySelectorAll('[data-view]').forEach(function (a) {
      a.addEventListener('click', function () { var fav = a.dataset.view === 'fav'; openDrawer(false); clearAll(); if (fav) { st.onlyFav = true; $('#onlyFav').checked = true; render(); } });
    });
    document.querySelectorAll('.drawer a[href^="#"]').forEach(function (a) { a.addEventListener('click', function () { openDrawer(false); }); });

    $('#out').addEventListener('click', function (e) {
      var f = e.target.closest('[data-fav]');
      if (f) { var id = f.dataset.fav, i = FAV.indexOf(id); if (i > -1) FAV.splice(i, 1); else FAV.push(id); saveFav(); if (st.onlyFav) render(); else { var on = FAV.indexOf(id) > -1; f.classList.toggle('on', on); f.setAttribute('aria-pressed', on); f.setAttribute('aria-label', on ? 'Remover dos favoritos' : 'Adicionar aos favoritos'); } return; }
      var o = e.target.closest('[data-only]'); if (o) { setCats([o.dataset.only]); scrollToProducts(); return; }
      if (e.target.closest('[data-clear]')) clearAll();
    });

    var top = $('#toTop');
    window.addEventListener('scroll', function () { top.hidden = window.scrollY < 500; }, { passive: true });
    top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });

    var img = $('#bannerImg'), hero = document.querySelector('.hero');
    function artOk() { hero.classList.add('has-art'); }
    function artFail() { img.style.display = 'none'; }
    if (img.complete) { if (img.naturalWidth) artOk(); else artFail(); } else { img.addEventListener('load', artOk); img.addEventListener('error', artFail); }
    render();
  }

  function fail() { $('#out').innerHTML = '<div class="empty"><p><b>Não foi possível carregar os produtos.</b><br>Publique o site na hospedagem ou, no computador, rode um servidor local (veja o README).</p></div>'; }
  // Modo normal (hospedagem): lê products.json. Abrindo o arquivo com duplo clique (file://) o Chrome bloqueia o fetch,
  // então usamos products.js como alternativa (mesmo conteúdo).
  fetch('products.json?v=3', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); })
    .then(function (d) { DATA = d; init(); })
    .catch(function () {
      var sc = document.createElement('script');
      sc.src = 'products.js';
      sc.onload = function () { if (window.PRODUCTS_DATA) { DATA = window.PRODUCTS_DATA; init(); } else fail(); };
      sc.onerror = fail;
      document.head.appendChild(sc);
    });
})();
