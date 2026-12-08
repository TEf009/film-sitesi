const ALLOWED = /^\/(movie\/(popular|top_rated|now_playing|upcoming|\d+)(\/(videos|credits))?|search\/movie)$/;

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const path = url.searchParams.get("path") || "";

  if (!ALLOWED.test(path)) {
    return new Response(JSON.stringify({ error: "Geçersiz yol" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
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
    return new Response(JSON.stringify({ error: "TMDB'ye ulaşılamadı" }), {
      status: 502,
      headers: { "Content-Type": "application/json" },
    });
  }
}
