/**
 * Mini Arcade Upgrade Notice
 * Service Worker
 *
 * 遞增快取版本至 v21，確保曾造訪舊版 Mini Arcade 的訪客在連線後
 * 立即清除舊版快取並顯示「已升級為 Honeycat Arcade」引導頁。
 */

const CACHE_PREFIX = "mini-arcade-notice-";
const CACHE_NAME = `${CACHE_PREFIX}v21`;
const LEGACY_CACHE_PATTERN = /^mini-arcade-v([1-9]|1[0-8])$/;

const PRECACHE_ASSETS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./css/main.css",
    "./js/theme-init.js",
    "./js/app.js",
    "./assets/icons/mini-arcade-logo-light.png",
    "./assets/icons/mini-arcade-logo-dark.png",
    "./assets/icons/logo-icon-light.svg",
    "./assets/icons/logo-icon-dark.svg"
];

function isCacheableResponse(response) {
    return (
        Boolean(response) &&
        response.ok &&
        response.type === "basic" &&
        !response.redirected
    );
}

async function precacheAssets(cache) {
    await Promise.all(
        PRECACHE_ASSETS.map(async asset => {
            const response = await fetch(
                new Request(asset, { cache: "reload" })
            );

            if (!response.ok) {
                throw new Error(
                    `Failed to precache ${asset}: HTTP ${response.status}`
                );
            }

            await cache.put(asset, response);
        })
    );
}

self.addEventListener("install", event => {
    event.waitUntil(
        caches
            .open(CACHE_NAME)
            .then(precacheAssets)
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches
            .keys()
            .then(cacheNames =>
                Promise.all(
                    cacheNames
                        .filter(
                            cacheName =>
                                (cacheName.startsWith(CACHE_PREFIX) &&
                                    cacheName !== CACHE_NAME) ||
                                LEGACY_CACHE_PATTERN.test(cacheName)
                        )
                        .map(cacheName => caches.delete(cacheName))
                )
            )
            .then(() => self.clients.claim())
    );
});

async function networkFirst(request, { fallbackToIndex = false } = {}) {
    const cache = await caches.open(CACHE_NAME);

    try {
        const networkResponse = await fetch(request.url, {
            cache: "no-cache",
            credentials: "same-origin"
        });

        if (fallbackToIndex && networkResponse.redirected) {
            return Response.redirect(networkResponse.url, 302);
        }

        if (isCacheableResponse(networkResponse)) {
            try {
                await cache.put(request, networkResponse.clone());
            } catch {
                // 忽略快取寫入失敗，仍回傳最新網路回應
            }

            return networkResponse;
        }

        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        return networkResponse;
    } catch {
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }

        if (fallbackToIndex) {
            const fallbackResponse = await cache.match("./index.html");
            if (fallbackResponse) {
                return fallbackResponse;
            }
        }

        return new Response("Offline", {
            status: 503,
            statusText: "Service Unavailable"
        });
    }
}

self.addEventListener("fetch", event => {
    const { request } = event;

    if (request.method !== "GET") {
        return;
    }

    const requestUrl = new URL(request.url);
    if (requestUrl.origin !== self.location.origin) {
        return;
    }

    event.respondWith(
        networkFirst(request, {
            fallbackToIndex: request.mode === "navigate"
        })
    );
});
