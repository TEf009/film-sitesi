export async function onRequest({ request }) {
  const path = new URL(request.url).searchParams.get("path") || "";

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
