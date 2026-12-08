exports.handler = async (event) => {
  const path = (event.queryStringParameters || {}).path || "";

  if (!/^\/[A-Za-z0-9_-]+\.(jpg|png)$/.test(path)) {
    return { statusCode: 400, body: "Geçersiz yol" };
  }

  try {
    const res = await fetch(`https://image.tmdb.org/t/p/w500${path}`);
    if (!res.ok) return { statusCode: res.status, body: "" };

    const buf = Buffer.from(await res.arrayBuffer());
    return {
      statusCode: 200,
      headers: {
        "Content-Type": res.headers.get("content-type") || "image/jpeg",
        "Cache-Control": "public, max-age=604800",
      },
      body: buf.toString("base64"),
      isBase64Encoded: true,
    };
  } catch (err) {
    return { statusCode: 502, body: "" };
  }
};