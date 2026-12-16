const UPSTREAM = "https://showmytrades.com/api/public/calendar/v1";
const ALLOWED_CURRENCIES = new Set(["USD","EUR","GBP","JPY","CHF","AUD","NZD","CAD"]);
const ALLOWED_IMPACTS = new Set(["high","medium","low","holiday"]);
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
  "Access-Control-Expose-Headers": "ETag, X-Calendar-Updated"
};
function json(data,status=200,extra={}){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...extra}})}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url);
  if(request.method==="OPTIONS")return new Response(null,{headers:cors});
  if(request.method!=="GET")return json({error:"GET requests only"},405);
  if(url.pathname==="/")return json({service:"El_fuego Economic Calendar API",provider:"ShowMyTrades",status:"online",endpoint:"/api/calendar"});
  if(url.pathname!=="/api/calendar")return json({error:"Endpoint not found"},404);
  const currencies=(url.searchParams.get("currencies")||"USD,EUR,GBP,JPY,CHF,AUD,NZD,CAD").split(",").map(x=>x.trim().toUpperCase()).filter(Boolean);
  const impacts=(url.searchParams.get("impact")||"high,medium,low,holiday").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  const days=Math.max(1,Math.min(30,Number.parseInt(url.searchParams.get("days")||"7",10)||7));
  if(!currencies.length||currencies.some(x=>!ALLOWED_CURRENCIES.has(x)))return json({error:"Unsupported currency. Allowed: USD, EUR, GBP, JPY, CHF, AUD, NZD, CAD"},400);
  if(!impacts.length||impacts.some(x=>!ALLOWED_IMPACTS.has(x)))return json({error:"Unsupported impact. Allowed: high, medium, low, holiday"},400);
  const key=new URL("https://calendar-cache.local/api/calendar");
  key.searchParams.set("currencies",[...new Set(currencies)].sort().join(","));
  key.searchParams.set("impact",[...new Set(impacts)].sort().join(","));
  key.searchParams.set("days",String(days));
  const cacheKey=new Request(key.toString(),{method:"GET"});
  const cache=caches.default;
  let cached=await cache.match(cacheKey);
  if(cached){const headers=new Headers(cached.headers);for(const [k,v] of Object.entries(cors))headers.set(k,v);return new Response(cached.body,{status:cached.status,headers});}
  const upstreamUrl=new URL(UPSTREAM);
  upstreamUrl.searchParams.set("currency",[...new Set(currencies)].join(","));
  upstreamUrl.searchParams.set("impact",[...new Set(impacts)].join(","));
  upstreamUrl.searchParams.set("days",String(days));
  upstreamUrl.searchParams.set("format","json");
  try{
   const upstream=await fetch(upstreamUrl,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
   if(!upstream.ok)return json({error:"Calendar provider unavailable",providerStatus:upstream.status},502);
   const data=await upstream.json();
   if(!Array.isArray(data.events))return json({error:"Unexpected calendar response"},502);
   const events=data.events.map(ev=>({id:ev.id||`${ev.currency}-${ev.ts}`,ts:Number(ev.ts),time:ev.time||"",currency:String(ev.currency||"").toUpperCase(),impact:String(ev.impact||"low").toLowerCase(),title:ev.title||"Economic event",forecast:ev.forecast??"",previous:ev.previous??"",actual:ev.actual??"",status:ev.status||"scheduled",confidence:ev.confidence||"",moved_from:ev.moved_from||""})).filter(ev=>Number.isFinite(ev.ts)&&ALLOWED_CURRENCIES.has(ev.currency));
   const payload={provider:"ShowMyTrades",updatedAt:new Date().toISOString(),serverTime:data.server_time||null,count:events.length,events,attribution:data.attribution||{text:"Economic calendar by ShowMyTrades",url:"https://showmytrades.com/tools/economic-calendar"}};
   const response=new Response(JSON.stringify(payload),{headers:{...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"public, max-age=300","X-Calendar-Updated":payload.updatedAt}});
   ctx.waitUntil(cache.put(cacheKey,response.clone()));
   return response;
  }catch(error){return json({error:"Unable to retrieve economic calendar",detail:error.name==="TimeoutError"?"Provider request timed out":"Provider connection failed"},502)}
 }
};
