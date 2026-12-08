const API = "/.netlify/functions/tmdb";
const IMG = "/.netlify/functions/img";

const moviesEl = document.getElementById("movies");
const searchEl = document.getElementById("search");
const titleEl = document.getElementById("title");
const tabsEl = document.getElementById("tabs");
const moreBtn = document.getElementById("more");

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
    // Film adını güvenli şekilde yaz (özel karakterler bozmasın)
    card.querySelector("h3").textContent = movie.title;
    moviesEl.appendChild(card);
  });
}

// Kategori sekmeleri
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

// Arama (yazmayı bıraktıktan 500 ms sonra)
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

// Daha fazla yükle
moreBtn.addEventListener("click", () => {
  page++;
  loadMovies(true);
});

loadMovies();