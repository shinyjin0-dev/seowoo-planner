/* 서우의 반짝 학습플래너 — 서비스 워커 (PWA 오프라인·설치 지원)
   - 플래너(index.html)는 network-first: 온라인에서는 항상 최신 파일을 받고 캐시를 갱신, 오프라인일 때만 캐시로 열어요.
   - 같은 출처의 아이콘·manifest 같은 정적 파일은 stale-while-revalidate.
   - Firebase CDN(gstatic)·Firestore 처럼 다른 출처 요청은 절대 가로채지 않아요.
   - index.html을 고쳐 배포하면 CACHE_VERSION을 올려 주세요(새 캐시로 갈아끼우고 옛 캐시는 activate에서 삭제). */
'use strict';

var CACHE_PREFIX = 'seowoo-planner-';
var CACHE_VERSION = 'v15';
var CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

var INDEX_URL = new URL('./index.html', self.location).href;
var MANIFEST_URL = new URL('./manifest.json', self.location).href;
var MANIFEST_CHILD_URL = new URL('./manifest-child.json', self.location).href;
var ROOT_URL = new URL('./', self.location).href;
var ICON_URLS = [
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
].map(function(p){ return new URL(p, self.location).href; });

var PRECACHE_URLS = [ROOT_URL, INDEX_URL, MANIFEST_URL, MANIFEST_CHILD_URL].concat(ICON_URLS);

/* ---------- install: 앱 껍데기 미리 캐시 + 바로 새 버전 활성화 ---------- */
self.addEventListener('install', function(event){
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(function(cache){
        return Promise.all(PRECACHE_URLS.map(function(url){
          /* cache: 'reload'로 브라우저 HTTP 캐시를 건너뛰고 새 파일을 받아요 */
          return fetch(new Request(url, { cache: 'reload' })).then(function(res){
            if (!res || !res.ok) throw new Error('precache failed: ' + url);
            return cache.put(url, res);
          });
        }));
      })
      .then(function(){ return self.skipWaiting(); })
  );
});

/* ---------- activate: 옛 캐시 삭제 + 바로 페이지 제어 ---------- */
self.addEventListener('activate', function(event){
  event.waitUntil(
    caches.keys()
      .then(function(keys){
        return Promise.all(keys.map(function(key){
          if (key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME) return caches.delete(key);
        }));
      })
      .then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('message', function(event){
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

/* ---------- fetch ---------- */
self.addEventListener('fetch', function(event){
  var req = event.request;
  if (req.method !== 'GET') return; /* POST 등은 그대로 통과 (Firestore 동기화 요청 포함) */

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* 다른 출처(Firebase CDN gstatic, Firestore, Google Books/Open Library, Open-Meteo 날씨 API 등)는 가로채지 않아요 */
  if (url.origin !== self.location.origin) return;

  var isNavigation = req.mode === 'navigate' ||
    ((req.headers.get('accept') || '').indexOf('text/html') !== -1 && req.destination === 'document');

  if (isNavigation) {
    event.respondWith(networkFirst(req));
  } else {
    event.respondWith(staleWhileRevalidate(req));
  }
});

/* HTML/검색(navigation): 네트워크 우선 → 성공하면 캐시 갱신, 실패(오프라인)하면 캐시 폴백 */
function networkFirst(req){
  var freshUrl = req.url;
  return fetch(freshUrl, { cache: 'no-store', credentials: 'same-origin' })
    .then(function(res){
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function(cache){ return cache.put(INDEX_URL, copy); });
      }
      return res;
    })
    .catch(function(){
      return caches.open(CACHE_NAME).then(function(cache){
        return cache.match(INDEX_URL).then(function(hit){
          return hit || cache.match(ROOT_URL);
        });
      }).then(function(hit){
        return hit || Response.error();
      });
    });
}

/* 같은 출처 정적 파일(아이콘·manifest): 캐시 먼저 주고, 뒤에서 조용히 새 버전으로 갱신 */
function staleWhileRevalidate(req){
  return caches.open(CACHE_NAME).then(function(cache){
    return cache.match(req, { ignoreSearch: true }).then(function(cached){
      var network = fetch(req).then(function(res){
        if (res && res.ok && res.type === 'basic') {
          cache.put(req, res.clone());
        }
        return res;
      }).catch(function(){
        return cached || Response.error();
      });
      return cached || network;
    });
  });
}
