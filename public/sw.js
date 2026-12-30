// 한 번 연 뒤에는 인터넷이 끊겨도 타이어 재기와 지난 기록이 열리게 한다.
// 화면과 그 화면이 쓰는 파일만 담아 둔다. 지역별 눈 예보, 가게 목록, 달력 파일은 담지 않는다.
// 끊긴 동안에는 그 자리에 받지 못했다는 안내가 나온다. 화면에 함께 담긴 전국 눈 예보는
// 마지막으로 연결됐을 때의 것이라고 화면 위에서 알린다(Offline.tsx).
const CACHE = "tire-card-v1";
const PAGES = ["/", "/example", "/test"];
/** 늘 새로 받아야 하는 주소: 눈 예보, 달력 파일, 지역별 가게 목록 */
const LIVE_ONLY = /^\/(weather|calendar|sw\.js)|\/list$/;

async function keep(cache, url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) return null;
  await cache.put(url, res.clone());
  return res;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      for (const page of PAGES) {
        const res = await keep(cache, page).catch(() => null);
        if (!res) continue;
        // 그 화면이 부르는 스크립트와 스타일도 함께 담는다.
        const files = [...new Set([...(await res.text()).matchAll(/"(\/_next\/static\/[^"\\]+)"/g)].map((m) => m[1]))];
        await Promise.all(files.map((f) => cache.add(f).catch(() => undefined)));
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

// 워커가 자리 잡기 전에 화면이 이미 받은 파일(제목 글꼴 등)을 화면이 알려 주면 담아 둔다.
self.addEventListener("message", (event) => {
  const urls = Array.isArray(event.data?.keep) ? event.data.keep : [];
  const own = urls.filter((u) => typeof u === "string" && u.startsWith(self.location.origin + "/_next/static/")).slice(0, 200);
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await Promise.all(own.map(async (u) => (await cache.match(u)) ?? cache.add(u).catch(() => undefined)));
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (LIVE_ONLY.test(url.pathname) || url.searchParams.has("_rsc")) return;

  // 이름에 내용이 들어 있는 파일은 담아 둔 것을 먼저 쓴다.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match(request)) ?? (await keep(cache, request.url)) ?? fetch(request);
      })(),
    );
    return;
  }

  // 화면은 새것을 먼저 받고, 끊겼으면 지난번에 담아 둔 화면을 연다.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const res = await fetch(request);
          if (res.ok) await cache.put(url.pathname, res.clone());
          return res;
        } catch {
          // 담아 둔 적이 없는 화면이면 재기 화면으로 보낸다.
          return (await cache.match(url.pathname)) ?? Response.redirect("/", 302);
        }
      })(),
    );
  }
});
