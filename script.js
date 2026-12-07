/* ============================================================
   Kosta - script.js
   Fitur: pencarian, filter jenis & harga, urutkan, favorit
   (tersimpan di browser), menu mobile, tombol ke atas, animasi.
   ============================================================ */

// ---- GANTI nomor WhatsApp pemilik/admin di sini (format 62xxxxxxxxxx, tanpa + atau 0) ----
const WHATSAPP_NUMBER = '6281200000000';

// ---- Data contoh. Ganti dengan data kost asli (atau ambil dari API/database) ----
const KOSTS = [
  { id: 1, name: 'Kost Contoh Melati',   area: 'Dago, Bandung',          type: 'putri',  price: 1350000, facilities: ['Wi-Fi', 'AC', 'Kamar mandi dalam'], hue: 168 },
  { id: 2, name: 'Kost Contoh Anggrek',  area: 'Tebet, Jakarta Selatan', type: 'putra',  price: 1800000, facilities: ['Wi-Fi', 'Kasur', 'Parkir motor'],   hue: 205 },
  { id: 3, name: 'Kost Contoh Kenanga',  area: 'Jatinangor, Sumedang',   type: 'campur', price: 850000,  facilities: ['Wi-Fi', 'Dapur bersama', 'Lemari'], hue: 28  },
  { id: 4, name: 'Kost Contoh Mawar',    area: 'Umbulharjo, Yogyakarta', type: 'putri',  price: 950000,  facilities: ['Wi-Fi', 'Kipas angin', 'Laundry'],  hue: 330 },
  { id: 5, name: 'Kost Contoh Cempaka',  area: 'Dinoyo, Malang',         type: 'putra',  price: 1100000, facilities: ['Wi-Fi', 'AC', 'Meja belajar'],      hue: 140 },
  { id: 6, name: 'Kost Contoh Dahlia',   area: 'Gubeng, Surabaya',       type: 'campur', price: 1500000, facilities: ['Wi-Fi', 'AC', 'Kamar mandi dalam'], hue: 260 }
];

const TYPE_LABEL = { putra: 'Putra', putri: 'Putri', campur: 'Campur' };
const FAV_KEY = 'kosta:favorites';

// ---- State ----
const state = {
  query: '',
  type: 'all',
  maxPrice: 0,
  sort: 'default',
  favorites: loadFavorites()
};

// ---- Elemen ----
const $ = (sel) => document.querySelector(sel);
const listing = $('#listing');
const emptyState = $('#emptyState');
const resultCount = $('#resultCount');
const favCount = $('#favCount');
const favInfo = $('#favorit-info');
const searchInput = $('#searchInput');
const toast = $('#toast');

// ---- Utilitas ----
function formatRupiah(n) {
  return 'Rp ' + n.toLocaleString('id-ID');
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAV_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function saveFavorites() {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(state.favorites));
  } catch (e) { /* abaikan jika penyimpanan diblokir */ }
}

let toastTimer;
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
}

// ---- Filter & urutkan ----
function getVisibleKosts() {
  const q = state.query.trim().toLowerCase();

  let result = KOSTS.filter((k) => {
    const matchText = !q || (k.name + ' ' + k.area).toLowerCase().includes(q);
    const matchType = state.type === 'all' || k.type === state.type;
    const matchPrice = !state.maxPrice || k.price <= state.maxPrice;
    return matchText && matchType && matchPrice;
  });

  if (state.sort === 'low') result = result.slice().sort((a, b) => a.price - b.price);
  if (state.sort === 'high') result = result.slice().sort((a, b) => b.price - a.price);
  if (state.sort === 'name') result = result.slice().sort((a, b) => a.name.localeCompare(b.name, 'id'));

  return result;
}

// ---- Render ----
const HOUSE_SVG = '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>';
const PIN_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
const HEART_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.5-9.2C1.3 8.9 3 5.5 6.3 5.5c1.9 0 3.2 1 3.7 2 .5-1 1.8-2 3.7-2 3.3 0 5 3.4 3.8 6.3C19.500 16.400 12 21 12 21z"/></svg>';

function cardTemplate(k) {
  const isFav = state.favorites.includes(k.id);
  const bg = 'linear-gradient(135deg, hsl(' + k.hue + ',42%,46%), hsl(' + (k.hue + 28) + ',45%,34%))';
  const message = encodeURIComponent('Halo, saya tertarik dengan ' + k.name + '. Apakah masih ada kamar kosong?');
  const waLink = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + message;

  return (
    '<article class="card reveal">' +
      '<div class="thumb" style="background:' + bg + '">' +
        HOUSE_SVG +
        '<span class="tag">' + escapeHtml(TYPE_LABEL[k.type]) + '</span>' +
        '<button class="fav-btn" type="button" data-id="' + k.id + '" aria-pressed="' + isFav + '" aria-label="Simpan ' + escapeHtml(k.name) + ' ke favorit">' + HEART_SVG + '</button>' +
      '</div>' +
      '<div class="card-body">' +
        '<h3>' + escapeHtml(k.name) + '</h3>' +
        '<div class="meta">' + PIN_SVG + '<span>' + escapeHtml(k.area) + '</span></div>' +
        '<div class="facil">' + k.facilities.map(escapeHtml).join(' · ') + '</div>' +
        '<div class="card-foot">' +
          '<div class="price"><strong>' + formatRupiah(k.price) + '</strong><span> / bulan</span></div>' +
          '<a class="contact" href="' + waLink + '" target="_blank" rel="noopener">Hubungi</a>' +
        '</div>' +
      '</div>' +
    '</article>'
  );
}

function render() {
  const items = getVisibleKosts();
  listing.innerHTML = items.map(cardTemplate).join('');
  emptyState.hidden = items.length > 0;
  resultCount.textContent = items.length + ' kost ditampilkan';
  favCount.textContent = state.favorites.length;
  favInfo.textContent = state.favorites.length
    ? 'Kamu menyimpan ' + state.favorites.length + ' kost di favorit.'
    : 'Tekan ikon hati pada kartu untuk menyimpan kost favoritmu.';
  observeReveals();
}

// ---- Event: pencarian ----
$('#searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  state.query = searchInput.value;
  render();
  $('#rekomendasi').scrollIntoView({ behavior: 'smooth' });
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value;
  render();
});

// ---- Event: filter jenis ----
$('#typeChips').addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  state.type = btn.dataset.type;
  document.querySelectorAll('#typeChips .chip').forEach((c) => {
    const active = c === btn;
    c.classList.toggle('is-active', active);
    c.setAttribute('aria-pressed', String(active));
  });
  render();
});

// ---- Event: harga & urutan ----
$('#priceSelect').addEventListener('change', (e) => {
  state.maxPrice = Number(e.target.value);
  render();
});
$('#sortSelect').addEventListener('change', (e) => {
  state.sort = e.target.value;
  render();
});

// ---- Event: reset ----
$('#resetBtn').addEventListener('click', () => {
  state.query = ''; state.type = 'all'; state.maxPrice = 0; state.sort = 'default';
  searchInput.value = '';
  $('#priceSelect').value = '0';
  $('#sortSelect').value = 'default';
  document.querySelectorAll('#typeChips .chip').forEach((c) => {
    const active = c.dataset.type === 'all';
    c.classList.toggle('is-active', active);
    c.setAttribute('aria-pressed', String(active));
  });
  render();
});

// ---- Event: favorit (delegasi) ----
listing.addEventListener('click', (e) => {
  const btn = e.target.closest('.fav-btn');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const idx = state.favorites.indexOf(id);
  if (idx === -1) {
    state.favorites.push(id);
    showToast('Ditambahkan ke favorit');
  } else {
    state.favorites.splice(idx, 1);
    showToast('Dihapus dari favorit');
  }
  saveFavorites();
  btn.setAttribute('aria-pressed', String(idx === -1));
  favCount.textContent = state.favorites.length;
  favInfo.textContent = state.favorites.length
    ? 'Kamu menyimpan ' + state.favorites.length + ' kost di favorit.'
    : 'Tekan ikon hati pada kartu untuk menyimpan kost favoritmu.';
});

// ---- Menu mobile ----
const menuToggle = $('#menuToggle');
const mainNav = $('#mainNav');
menuToggle.addEventListener('click', () => {
  const open = mainNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Tutup menu' : 'Buka menu');
});
mainNav.addEventListener('click', (e) => {
  if (e.target.closest('a')) {
    mainNav.classList.remove('is-open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }
});

// ---- Header bayangan & tombol ke atas ----
const header = document.querySelector('.site-header');
const toTop = $('#toTop');
function onScroll() {
  header.classList.toggle('is-scrolled', window.scrollY > 8);
  toTop.hidden = window.scrollY < 600;
}
window.addEventListener('scroll', onScroll, { passive: true });
toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ---- Animasi muncul saat scroll ----
let observer = null;
function observeReveals() {
  const targets = document.querySelectorAll('.reveal:not(.is-in)');
  if (!('IntersectionObserver' in window)) {
    targets.forEach((t) => t.classList.add('is-in'));
    return;
  }
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
  }
  targets.forEach((t) => observer.observe(t));
}

// ---- Tombol pasang iklan -> WhatsApp ----
$('#ownerBtn').href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' +
  encodeURIComponent('Halo, saya pemilik kost dan ingin memasang iklan di Kosta.');

// ---- Mulai ----
render();
onScroll();
