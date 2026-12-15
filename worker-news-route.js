export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/news") {
      const currenciesParam = (url.searchParams.get("currencies") || "")
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean);

      const cache = caches.default;
      const cacheKey = new Request(url.toString(), request);
      let cached = await cache.match(cacheKey);

      if (!cached) {
        const rawEvents = await fetchUpstreamCalendar(env);

        const normalized = rawEvents.map((ev, idx) => {
          const isHoliday =
            ev.category === "holiday" ||
            /holiday|bank closed|market closed/i.test(String(ev.title || ""));
          const level = String(ev.impact || "").toLowerCase();

          let tag = "yellow";
          if (isHoliday) tag = "holiday";
          else if (level === "high" || level === "3" || level === "red") tag = "red";
          else if (
            level === "medium" ||
            level === "low" ||
            level === "2" ||
            level === "1" ||
            level === "yellow"
          ) {
            tag = "yellow";
          }

          return {
            id: ev.id || `ev-${idx}`,
            currency: String(ev.currency || "").toUpperCase(),
            title: ev.title || "Economic Event",
            tag, // "red" | "yellow" | "holiday"
            timeUtc: ev.timeUtc,
            forecast: ev.forecast ?? "—",
            previous: ev.previous ?? "—",
            actual: ev.actual ?? "—"
          };
        });

        const filtered =
          currenciesParam.length > 0
            ? normalized.filter((item) => currenciesParam.includes(item.currency))
            : normalized;

        cached = new Response(
          JSON.stringify({
            updatedAt: new Date().toISOString(),
            events: filtered
          }),
          {
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "public, max-age=900"
            }
          }
        );

        ctx.waitUntil(cache.put(cacheKey, cached.clone()));
      }

      return cached;
    }

    return new Response("Not found", { status: 404 });
  }
};

async function fetchUpstreamCalendar(env) {
  if (!env.CALENDAR_API_URL) return [];
  const res = await fetch(env.CALENDAR_API_URL);
  if (!res.ok) throw new Error(`Upstream calendar error: ${res.status}`);
  const data = await res.json();
  return Array.isArray(data.events) ? data.events : Array.isArray(data) ? data : [];
}
