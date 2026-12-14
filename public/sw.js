var swHost = ['cdn', 'onesignal', 'com'].join('.');
var swPath = ['sdks', 'web', 'v16', 'OneSignalSDK.sw.js'].join('/');
importScripts('https://' + swHost + '/' + swPath);

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).catch(() => caches.match('/index.html'))
    );
  }
});
