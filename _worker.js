const CALENDAR_URL = "https://nfs.faireconomy.media/ff_calendar_thisweek.json";
const CACHE_TTL_SECONDS = 900;
const STALE_TTL_SECONDS = 7 * 24 * 60 * 60;

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "mt5-position-sizer-calendar-proxy", endpoint: "/api/news" });
    }

    if (url.pathname === "/api/news") {
      if (request.method !== "GET") {
        return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      }

      const cache = caches.default;
      const freshKey = new Request(`${url.origin}/api/news`, { method: "GET" });
      const staleKey = new Request(`${url.origin}/api/news?cache=stale`, { method: "GET" });
      const forceRefresh = url.searchParams.get("refresh") === "1";

      if (!forceRefresh) {
        const fresh = await cache.match(freshKey);
        if (fresh) return fresh;
      }

      try {
        const upstream = await fetch(CALENDAR_URL, {
          headers: {
            Accept: "application/json",
            "User-Agent": "MT5-Position-Sizer/22 (+economic calendar proxy)"
          },
          cf: { cacheTtl: 0, cacheEverything: false }
        });
        if (!upstream.ok) throw new Error(`Calendar source returned HTTP ${upstream.status}`);

        const events = await upstream.json();
        if (!Array.isArray(events)) throw new Error("Calendar source returned an unexpected format");
        if (events.length === 0) throw new Error("Calendar source returned an empty event list");

        const response = new Response(JSON.stringify(events), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": `public, max-age=${CACHE_TTL_SECONDS}`,
            "X-Calendar-Source": "Forex Factory weekly JSON mirror",
            "X-Calendar-Status": "live"
          }
        });

        // Keep separate fresh and stale copies. The stale copy survives a temporary
        // upstream outage so the calendar does not become blank after a cache expiry.
        const staleResponse = new Response(JSON.stringify(events), {
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": `public, max-age=${STALE_TTL_SECONDS}`,
            "X-Calendar-Source": "Forex Factory weekly JSON mirror",
            "X-Calendar-Status": "stale-backup"
          }
        });
        ctx.waitUntil(Promise.all([
          cache.put(freshKey, response.clone()),
          cache.put(staleKey, staleResponse)
        ]));
        return response;
      } catch (error) {
        const stale = await cache.match(staleKey);
        if (stale) {
          const headers = new Headers(stale.headers);
          headers.set("X-Calendar-Status", "stale-fallback");
          headers.set("X-Calendar-Refresh-Error", String(error.message || error).slice(0, 180));
          headers.set("Cache-Control", "no-store");
          return new Response(await stale.text(), { status: 200, headers });
        }

        return json({
          error: "Economic calendar source is unavailable",
          message: String(error.message || error),
          hint: "Check /api/health to confirm the Worker is deployed. The upstream calendar may be temporarily unavailable or rate-limited."
        }, 502, { "X-Calendar-Status": "unavailable" });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
