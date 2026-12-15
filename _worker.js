const CALENDAR_URL = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
const CACHE_TTL_SECONDS = 900;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/news") {
      if (request.method !== "GET") {
        return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      }

      const cache = caches.default;
      const cacheKey = new Request(`${url.origin}/api/news`, { method: "GET" });
      const cached = await cache.match(cacheKey);
      if (cached) return cached;

      try {
        const upstream = await fetch(CALENDAR_URL, {
          headers: { Accept: "application/json" },
          cf: { cacheTtl: CACHE_TTL_SECONDS, cacheEverything: true }
        });
        if (!upstream.ok) throw new Error(`Calendar source returned HTTP ${upstream.status}`);

        const events = await upstream.json();
        if (!Array.isArray(events)) throw new Error("Calendar source returned an unexpected format");

        const response = new Response(JSON.stringify(events), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
            "X-Calendar-Source": "Forex Factory weekly JSON mirror"
          }
        });
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
        return response;
      } catch (error) {
        return new Response(JSON.stringify({
          error: "Economic calendar is temporarily unavailable",
          message: String(error.message || error)
        }), {
          status: 502,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store"
          }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
