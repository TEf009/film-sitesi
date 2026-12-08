const API = "/api/tmdb";
const IMG = "/api/img";

const moviesEl = document.getElementById("movies");
const searchEl = document.getElementById("search");
const titleEl = document.getElementById("title");
const tabsEl = document.getElementById("tabs");
const typesEl = document.getElementById("types");
const moreBtn = document.getElementById("more");
const modalEl = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");

const TYPES = {
  movie: {
    search: "/search/movie",
    placeholder: "Film ara...",
    cats: {
      popular: "Popüler",
      top_rated: "En Yüksek Puanlı",
      now_playing: "Vizyondakiler",
      upcoming: "Yakında",
    },
    titles: {
      popular: "Popüler Filmler",
      top_rated: "En Yüksek Puanlı Filmler",
      now_playing: "Vizyondaki Filmler",
      upcoming: "Yakında Gelecek Filmler",
    },
  },
  tv: {
    search: "/search/tv",
    placeholder: "Dizi ara...",
    cats: {
      popular: "Popüler",
      top_rated: "En Yüksek Puanlı",
      on_the_air: "Yayında",
      airing_today: "Bugün Yayınlananlar",
    },
    titles: {
      popular: "Popüler Diziler",
      top_rated: "En Yüksek Puanlı Diziler",
      on_the_air: "Yayındaki Diziler",
      airing_today: "Bugün Yayınlanan Diziler",
    },
  },
};

let currentType = "movie";
let currentCategory = "popular";
let searchQuery = "";
let page = 1;
let totalPages = 1;
let reqId = 0;

function headingText() {
  return searchQuery
    ? `"${searchQuery}" için sonuçlar`
    : TYPES[currentType].titles[currentCategory];
}

// ---- Kategori sekmeleri (türe göre değişir) ----
function renderTabs() {
  const cats = TYPES[currentType].cats;
  tabsEl.innerHTML = Object.entries(cats)
    .map(
      ([key, label]) =>
        `<button class="tab${key === currentCategory ? " active" : ""}" data-cat="${key}">${label}</button>`
    )
    .join("");
  searchEl.placeholder = TYPES[currentType].placeholder;
}

// ---- Liste ----
function buildUrl() {
  const params = new URLSearchParams({ language: "tr-TR", page });
  if (searchQuery) {
    params.set("path", TYPES[currentType].search);
    params.set("query", searchQuery);
  } else {
    params.set("path", `/${currentType}/${currentCategory}`);
  }
  return `${API}?${params}`;
}

async function loadMovies(append = false) {
  const myId = ++reqId;
  const type = currentType;
  try {
    const res = await fetch(buildUrl());
    const data = await res.json();
    if (myId !== reqId) return; // araya başka istek girdiyse eskisini yoksay

    totalPages = data.total_pages || 1;
    if (!append) moviesEl.innerHTML = "";
    showItems(data.results || [], append, type);
    moreBtn.hidden = page >= totalPages;
  } catch (err) {
    if (myId !== reqId) return;
    moviesEl.innerHTML = '<p class="message">Yüklenemedi.</p>';
    moreBtn.hidden = true;
    console.error(err);
  }
}

function showItems(items, append, type) {
  if (items.length === 0 && !append) {
    moviesEl.innerHTML = '<p class="message">Sonuç bulunamadı.</p>';
    return;
  }

  items.forEach((item) => {
    const title = item.title || item.name || "";
    const date = item.release_date || item.first_air_date || "";
    const year = date ? date.slice(0, 4) : "";
    const rating = item.vote_average ? item.vote_average.toFixed(1) : "-";

    const card = document.createElement("div");
    card.className = "card";

    let posterHtml;
    if (item.poster_path) {
      posterHtml = `<img src="${IMG}?path=${item.poster_path}" loading="lazy">`;
    } else {
      posterHtml = `<div class="no-poster">Afiş yok</div>`;
    }

    card.innerHTML = `
      ${posterHtml}
      <div class="rating">⭐ ${rating}</div>
      <div class="info">
        <h3></h3>
        <span class="year">${year}</span>
      </div>
    `;
    card.querySelector("h3").textContent = title;
    card.addEventListener("click", () => openItem(item.id, type));
    moviesEl.appendChild(card);
  });
}

// ---- Film / Dizi geçişi ----
typesEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".type-btn");
  if (!btn || btn.dataset.type === currentType) return;

  document.querySelectorAll(".type-btn").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");

  currentType = btn.dataset.type;
  currentCategory = "popular";
  searchQuery = "";
  searchEl.value = "";
  page = 1;
  renderTabs();
  titleEl.textContent = headingText();
  loadMovies();
});

// ---- Kategori sekmeleri ----
tabsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (!btn) return;

  document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
  btn.classList.add("active");

  currentCategory = btn.dataset.cat;
  searchQuery = "";
  searchEl.value = "";
  page = 1;
  titleEl.textContent = headingText();
  loadMovies();
});

// ---- Arama (yazmayı bıraktıktan 500 ms sonra) ----
let timer;
searchEl.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    searchQuery = searchEl.value.trim();
    page = 1;
    titleEl.textContent = headingText();
    loadMovies();
  }, 500);
});

// ---- Daha fazla yükle ----
moreBtn.addEventListener("click", () => {
  page++;
  loadMovies(true);
});

// ---- Detay penceresi ----
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

async function openItem(id, type) {
  modalEl.hidden = false;
  document.body.style.overflow = "hidden";
  modalBody.innerHTML = '<p class="message">Yükleniyor...</p>';
  try {
    const params = new URLSearchParams({
      path: `/${type}/${id}`,
      language: "tr-TR",
      append_to_response: "videos,credits,watch/providers",
      include_video_language: "tr,en,null",
    });
    const res = await fetch(`${API}?${params}`);
    const m = await res.json();
    renderModal(m, type);
  } catch (err) {
    modalBody.innerHTML = '<p class="message">Detaylar yüklenemedi.</p>';
    console.error(err);
  }
}

// Platforma göre arama linki (doğrudan sayfa değil, o platformda arama)
function providerUrl(name, title) {
  const q = encodeURIComponent(title);
  const n = String(name).toLowerCase();
  if (n.includes("netflix")) return `https://www.netflix.com/search?q=${q}`;
  if (n.includes("prime video") || n.includes("amazon"))
    return `https://www.primevideo.com/search/?phrase=${q}`;
  if (n.includes("apple tv")) return `https://tv.apple.com/tr/search?term=${q}`;
  if (n.includes("youtube")) return `https://www.youtube.com/results?search_query=${q}`;
  if (n.includes("google play"))
    return `https://play.google.com/store/search?q=${q}&c=movies`;
  return justWatchUrl(title);
}

function justWatchUrl(title) {
  return `https://www.justwatch.com/tr/arama?q=${encodeURIComponent(title)}`;
}

function providerRow(label, list, title) {
  if (!list || list.length === 0) return "";
  const items = list
    .map(
      (p) => `
      <a class="prov" href="${esc(providerUrl(p.provider_name, title))}"
         target="_blank" rel="noopener noreferrer" title="${esc(p.provider_name)} üzerinde ara">
        ${p.logo_path ? `<img class="prov-logo" src="${IMG}?path=${p.logo_path}" alt="" loading="lazy">` : ""}
        <span>${esc(p.provider_name)}</span>
      </a>`
    )
    .join("");
  return `<div class="prov-row"><span class="label">${label}</span><div class="prov-list">${items}</div></div>`;
}

function watchSection(m, title) {
  const tr =
    m["watch/providers"] &&
    m["watch/providers"].results &&
    m["watch/providers"].results.TR;

  const rows = tr
    ? providerRow("Abonelik", tr.flatrate, title) +
      providerRow("Ücretsiz", tr.free, title) +
      providerRow("Reklamlı", tr.ads, title) +
      providerRow("Kirala", tr.rent, title) +
      providerRow("Satın al", tr.buy, title)
    : "";

  return `
    <div class="watch">
      <h3>Nereden izlenir? (Türkiye)</h3>
      ${rows || '<p class="none">Türkiye için şu an izleme seçeneği bulunamadı.</p>'}
      <a class="watch-link" href="${esc(justWatchUrl(title))}"
         target="_blank" rel="noopener noreferrer">JustWatch'ta ara →</a>
      <p class="credit">Yayın bilgileri JustWatch tarafından sağlanmaktadır.</p>
    </div>`;
}

function renderModal(m, type) {
  const isTv = type === "tv";
  const title = m.title || m.name || "";
  const date = m.release_date || m.first_air_date || "";
  const year = date ? date.slice(0, 4) : "";

  let extra = "";
  if (isTv) {
    const parts = [];
    if (m.number_of_seasons) parts.push(`${m.number_of_seasons} sezon`);
    if (m.number_of_episodes) parts.push(`${m.number_of_episodes} bölüm`);
    extra = parts.join(" · ");
  } else if (m.runtime) {
    extra = `${m.runtime} dk`;
  }

  const rating = m.vote_average ? m.vote_average.toFixed(1) : "-";
  const meta = [year, extra, `⭐ ${rating}`].filter(Boolean).join(" · ");

  const videos = (m.videos && m.videos.results) || [];
  const trailer =
    videos.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
    videos.find((v) => v.site === "YouTube");
  const cast = ((m.credits && m.credits.cast) || [])
    .slice(0, 8).map((c) => esc(c.name)).join(", ");
  const genres = (m.genres || []).map((g) => esc(g.name)).join(" • ");
  const creators = isTv
    ? (m.created_by || []).map((c) => esc(c.name)).join(", ")
    : "";

  modalBody.innerHTML = `
    <div class="modal-top">
      ${m.poster_path ? `<img class="modal-poster" src="${IMG}?path=${m.poster_path}">` : ""}
      <div class="modal-info">
        <h2>${esc(title)}</h2>
        <div class="modal-meta">${meta}</div>
        ${genres ? `<p>${genres}</p>` : ""}
        <p>${esc(m.overview) || "Türkçe özet bulunamadı."}</p>
        ${creators ? `<p><span class="label">Yaratıcı:</span> ${creators}</p>` : ""}
        ${cast ? `<p><span class="label">Oyuncular:</span> ${cast}</p>` : ""}
      </div>
    </div>
    ${watchSection(m, title)}
    ${trailer ? `
      <div class="trailer">
        <iframe src="https://www.youtube-nocookie.com/embed/${esc(trailer.key)}"
          allowfullscreen loading="lazy"></iframe>
      </div>` : ""}
  `;
}

function closeModal() {
  modalEl.hidden = true;
  modalBody.innerHTML = "";
  document.body.style.overflow = "";
}

document.getElementById("modal-close").addEventListener("click", closeModal);
modalEl.addEventListener("click", (e) => {
  if (e.target === modalEl) closeModal();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
});

// ---- Başlangıç ----
renderTabs();
loadMovies();
