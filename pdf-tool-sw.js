// HappyOh PDF 도구: 설치형 앱(PWA)용 서비스 워커
// - 앱 화면(pdf-merge.html)은 '인터넷이 되면 최신 것, 안 되면 저장본'으로 연다.
// - 아이콘·글꼴·PDF 엔진(vendor/, 이 사이트에 함께 올린 사본)은 저장본을 먼저 쓴다.
//   엔진 판을 바꿀 때는 아래 CACHE 이름을 올려 새 판을 받게 한다.
// - 이 저장소의 다른 페이지(Janggi.html 등)는 건드리지 않는다.
const CACHE = 'pdf-tool-v4';
const SHELL = ['./pdf-merge.html', './pdf-tool.webmanifest', './pdf-tool-icon-192.png', './pdf-tool-icon-512.png', './pdf-tool-apple-touch-icon.png',
  './vendor/pdf-lib.min.js', './vendor/pdf.min.js', './vendor/pdf.worker.min.js'];
const STATIC = /\/(pdf-tool-[^/]+\.(png|webmanifest)|fontkit\.umd\.min\.js|noto-sans-kr-korean-400\.ttf|vendor\/[^/]+\.js)$/;

self.addEventListener('install', e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', e=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k !== CACHE && k.startsWith('pdf-tool-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  // 1) 앱 화면: 네트워크 우선, 실패하면 저장본
  if(url.origin === location.origin && url.pathname.endsWith('/pdf-merge.html')){
    // cache:'no-cache' = 브라우저 HTTP 캐시(GitHub Pages max-age 10분)를 건너뛰고 서버에 새 판인지 늘 확인한다
    e.respondWith(fetch(req, {cache:'no-cache'}).then(res=>{
      const copy = res.clone(); caches.open(CACHE).then(c=>c.put('./pdf-merge.html', copy)); return res;
    }).catch(()=>caches.match('./pdf-merge.html')));
    return;
  }
  // 2) 아이콘·글꼴·PDF 엔진: 저장본 우선
  if(url.origin === location.origin && STATIC.test(url.pathname)){
    e.respondWith(caches.match(req).then(hit=>hit || fetch(req).then(res=>{
      const copy = res.clone(); caches.open(CACHE).then(c=>c.put(req, copy)); return res;
    })));
    return;
  }
});
