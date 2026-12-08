// Sadece izin verilen TMDB yollarına istek atılabilsin
const ALLOWED = /^\/(movie\/(popular|top_rated|now_playing|upcoming|\d+)(\/(videos|credits))?|search\/movie)$/;

exports.handler = async (event) => {
  const params = event.queryStringParameters || {};
  const path = params.path || "";

  if (!ALLOWED.test(path)) {
    return { statusCode: 400, body: JSON.stringify({ error: "Geçersiz yol" }) };
  }

  const { path: _ignored, ...rest } = params;
  const qs = new URLSearchParams({ ...rest, api_key: process.env.TMDB_API_KEY });

  try {
    const res = await fetch(`https://api.themoviedb.org/3${path}?${qs}`);
    const body = await res.text();
    return {
      statusCode: res.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=300",
      },
      body,
    };
  } catch (err) {
    return { statusCode: 502, body: JSON.stringify({ error: "TMDB'ye ulaşılamadı" }) };
  }
};