export default async function handler(request) {
  const BASE = (Netlify.env.get("TARGET_DOMAIN") || "").replace(/\/$/, "");

  if (!BASE) {
    return new Response("Service unavailable", { status: 500 });
  }

  try {
    const url = new URL(request.url);
    const dest = BASE + url.pathname + url.search;

    const skip = new Set([
      "host","connection","keep-alive","proxy-authenticate",
      "proxy-authorization","te","trailer","transfer-encoding",
      "upgrade","forwarded","x-forwarded-host","x-forwarded-proto","x-forwarded-port",
    ]);

    const hdrs = new Headers();
    let ip = null;

    for (const [k, v] of request.headers) {
      const key = k.toLowerCase();
      if (skip.has(key)) continue;
      if (key.startsWith("x-nf-")) continue;
      if (key.startsWith("x-netlify-")) continue;
      if (key === "x-real-ip") { ip = v; continue; }
      if (key === "x-forwarded-for") { if (!ip) ip = v; continue; }
      hdrs.set(key, v);
    }

    if (ip) hdrs.set("x-forwarded-for", ip);

    const method = request.method;
    const opts = { method, headers: hdrs, redirect: "manual" };
    if (method !== "GET" && method !== "HEAD") opts.body = request.body;

    const res = await fetch(dest, opts);

    const out = new Headers();
    for (const [k, v] of res.headers) {
      if (k.toLowerCase() === "transfer-encoding") continue;
      out.set(k, v);
    }

    return new Response(res.body, { status: res.status, headers: out });
  } catch {
    return new Response("Error", { status: 502 });
  }
}
