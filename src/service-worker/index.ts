/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />
import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';

// Un caché por despliegue: al activarse una versión nueva se borran los anteriores.
const CACHE = `atlas-${version}`;

// Las rutas del manifest son relativas a la base de la app; el scope del service worker
// es justamente esa base, así que se resuelven contra él.
const toPathname = (path: string) => new URL(path, self.registration.scope).pathname;
const HOME = toPathname('');

// Todo lo que la app necesita para arrancar sin red: el código, el contenido publicado
// (static/content, que forma parte de `assets`) y los cascarones prerenderizados de cada página.
const PRECACHE = [
	...new Set([
		HOME,
		...[...immutable, ...assets, ...prerendered].map((file) => toPathname(file.path))
	])
];

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))
			)
	);
});

self.addEventListener('fetch', (event) => {
	const url = new URL(event.request.url);
	if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

	event.respondWith(respond(event.request, url));
});

async function respond(request: Request, url: URL): Promise<Response> {
	const cache = await caches.open(CACHE);

	// Los archivos del build y de static/ no cambian dentro de una versión: caché primero,
	// así responder un ejercicio o abrir un territorio nunca espera a la red.
	if (PRECACHE.includes(url.pathname) && url.pathname !== HOME) {
		const cached = await cache.match(url.pathname);
		if (cached) return cached;
	}

	// Páginas y el resto: red primero (para ver la última versión) y caché si no hay conexión.
	try {
		const response = await fetch(request);
		if (response.status === 200 && !response.headers.get('cache-control')?.includes('no-store')) {
			void cache.put(request, response.clone());
		}
		return response;
	} catch (error) {
		const cached = await cache.match(request);
		if (cached) return cached;
		// Las páginas no se renderizan en el servidor: todas arrancan del mismo cascarón y el
		// router del cliente decide qué mostrar según la URL (por ejemplo, /map/<territorio>).
		if (request.mode === 'navigate') {
			const shell = await cache.match(HOME);
			if (shell) return shell;
		}
		throw error;
	}
}
