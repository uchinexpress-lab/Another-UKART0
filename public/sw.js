var swHost = ['cdn', 'onesignal', 'com'].join('.');
var swPath = ['sdks', 'web', 'v16', 'OneSignalSDK.sw.js'].join('/');
importScripts('https://' + swHost + '/' + swPath);

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
