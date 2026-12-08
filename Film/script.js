const API = "/api/tmdb";
const IMG = "/api/img";

const moviesEl = document.getElementById("movies");
const searchEl = document.getElementById("search");
const titleEl = document.getElementById("title");
const tabsEl = document.getElementById("tabs");
const moreBtn = document.getElementById("more");
const modalEl = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");

const TITLES = {
  popular: "Popüler Filmler",
  top_rated: "En Yüksek Puanlı Filmler",
  now_playing: "Vizyondaki Filmler",
  upcoming: "Yakında Gelecek Filmler",
};

let currentCategory = "popular";
let searchQuery = "";
let page = 1;
let totalPages = 1;

// ---- Film listesi ----
function buildUrl() {
  const params = new URLSearchParams({ language: "tr-TR", page });
  if (searchQuery) {
    params.set("path", "/search/movie");
    params.set("query", searchQuery);
  } else {
    params.set("path", `/movie/${currentCategory}`);
  }
  return `${API}?${params}`;
}

async function loadMovies(append = false) {
  try {
    const res = await fetch(buildUrl());
    const data = await res.json();
    totalPages = data.total_pages || 1;

    if (!append) moviesEl.innerHTML = "";
    showMovies(data.results || [], append);
    moreBtn.hidden = page >= totalPages;
  } catch (err) {
    moviesEl.innerHTML = '<p class="message">Filmler yüklenemedi.</p>';
    moreBtn.hidden = true;
    console.error(err);
  }
}

function showMovies(movies, append) {
  if (movies.length === 0 && !append) {
    moviesEl.innerHTML = '<p class="message">Sonuç bulunamadı.</p>';
    return;
  }

  movies.forEach((movie) => {
    const card = document.createElement("div");
    card.className = "card";

    const year = movie.release_date ? movie.release_date.slice(0, 4) : "";
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : "-";

    let posterHtml;
    if (movie.poster_path) {
      posterHtml = `<img src="${IMG}?path=${movie.poster_path}" loading="lazy">`;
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
    card.querySelector("h3").textContent = movie.title;
    card.addEventListener("click", () => openMovie(movie.id));
    moviesEl.appendChild(card);
  });
}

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
  titleEl.textContent = TITLES[currentCategory];
  loadMovies();
});

// ---- Arama (yazmayı bıraktıktan 500 ms sonra) ----
let timer;
searchEl.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(() => {
    searchQuery = searchEl.value.trim();
    page = 1;
    titleEl.textContent = searchQuery
      ? `"${searchQuery}" için sonuçlar`
      : TITLES[currentCategory];
    loadMovies();
  }, 500);
});

// ---- Daha fazla yükle ----
moreBtn.addEventListener("click", () => {
  page++;
  loadMovies(true);
});

// ---- Film detay penceresi ----
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

async function openMovie(id) {
  modalEl.hidden = false;
  document.body.style.overflow = "hidden";
  modalBody.innerHTML = '<p class="message">Yükleniyor...</p>';
  try {
    const params = new URLSearchParams({
      path: `/movie/${id}`,
      language: "tr-TR",
      append_to_response: "videos,credits,watch/providers",
      include_video_language: "tr,en,null",
    });
    const res = await fetch(`${API}?${params}`);
    const m = await res.json();
    renderModal(m);
  } catch (err) {
    modalBody.innerHTML = '<p class="message">Detaylar yüklenemedi.</p>';
    console.error(err);
  }
}

// Platforma göre arama linki (filmin doğrudan sayfası değil, o platformda arama)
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
  // Bilinmeyen platformlar için JustWatch araması
  return justWatchUrl(title);
}

function justWatchUrl(title) {
  return `https://www.justwatch.com/tr/arama?q=${encodeURIComponent(title)}`;
}

// "Nereden izlenir?" satırı (Abonelik, Kirala, Satın al...)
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

function watchSection(m) {
  const tr =
    m["watch/providers"] &&
    m["watch/providers"].results &&
    m["watch/providers"].results.TR;

  const rows = tr
    ? providerRow("Abonelik", tr.flatrate, m.title) +
      providerRow("Ücretsiz", tr.free, m.title) +
      providerRow("Reklamlı", tr.ads, m.title) +
      providerRow("Kirala", tr.rent, m.title) +
      providerRow("Satın al", tr.buy, m.title)
    : "";

  return `
    <div class="watch">
      <h3>Nereden izlenir? (Türkiye)</h3>
      ${rows || '<p class="none">Türkiye için şu an izleme seçeneği bulunamadı.</p>'}
      <a class="watch-link" href="${esc(justWatchUrl(m.title))}"
         target="_blank" rel="noopener noreferrer">JustWatch'ta ara →</a>
      <p class="credit">Yayın bilgileri JustWatch tarafından sağlanmaktadır.</p>
    </div>`;
}

function renderModal(m) {
  const videos = (m.videos && m.videos.results) || [];
  const trailer =
    videos.find((v) => v.site === "YouTube" && v.type === "Trailer") ||
    videos.find((v) => v.site === "YouTube");
  const cast = ((m.credits && m.credits.cast) || [])
    .slice(0, 8).map((c) => esc(c.name)).join(", ");
  const genres = (m.genres || []).map((g) => esc(g.name)).join(" • ");
  const year = m.release_date ? m.release_date.slice(0, 4) : "";
  const runtime = m.runtime ? `${m.runtime} dk` : "";
  const rating = m.vote_average ? m.vote_average.toFixed(1) : "-";
  const meta = [year, runtime, `⭐ ${rating}`].filter(Boolean).join(" · ");

  modalBody.innerHTML = `
    <div class="modal-top">
      ${m.poster_path ? `<img class="modal-poster" src="${IMG}?path=${m.poster_path}">` : ""}
      <div class="modal-info">
        <h2>${esc(m.title)}</h2>
        <div class="modal-meta">${meta}</div>
        ${genres ? `<p>${genres}</p>` : ""}
        <p>${esc(m.overview) || "Türkçe özet bulunamadı."}</p>
        ${cast ? `<p><span class="label">Oyuncular:</span> ${cast}</p>` : ""}
      </div>
    </div>
    ${watchSection(m)}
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
loadMovies();
