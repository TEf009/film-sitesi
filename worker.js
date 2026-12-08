const ALLOWED = /^\/(movie\/(popular|top_rated|now_playing|upcoming|\d+)|tv\/(popular|top_rated|on_the_air|airing_today|\d+)|search\/(movie|tv))$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/tmdb") return tmdb(url, env);
    if (url.pathname === "/api/img") return img(url);

    return env.ASSETS.fetch(request);
  },
};

async function tmdb(url, env) {
  const path = url.searchParams.get("path") || "";

  if (!ALLOWED.test(path)) {
    return json({ error: "Geçersiz yol" }, 400);
  }

  const params = new URLSearchParams(url.searchParams);
  params.delete("path");
  params.set("api_key", env.TMDB_API_KEY);

  try {
    const res = await fetch(`https://api.themoviedb.org/3${path}?${params}`);
    return new Response(res.body, {
      status: res.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    return json({ error: "TMDB'ye ulaşılamadı" }, 502);
  }
}

async function img(url) {
  const path = url.searchParams.get("path") || "";

  if (!/^\/[A-Za-z0-9_-]+\.(jpg|png)$/.test(path)) {
    return new Response("Geçersiz yol", { status: 400 });
  }

  try {
    const res = await fetch(`https://image.tmdb.org/t/p/w500${path}`);
    if (!res.ok) return new Response("", { status: res.status });
    return new Response(res.body, {
      headers: {
        "Content-Type": res.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "public, max-age=604800",
      },
    });
  } catch (err) {
    return new Response("", { status: 502 });
  }
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
