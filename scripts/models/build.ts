import { execFile } from 'node:child_process';
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import { chromium } from '@playwright/test';
import { COMPANION_STAGE } from '#lib/shared/companion/stage';

// pnpm models:build — comprime los modelos de los compañeros (meshopt) y genera un render WebP
// de frente con fondo transparente para las pantallas que no cargan Three.js (ADR 0006).
// static/companions se versiona: el servidor de deploy no tiene Chromium. Correlo si cambia un modelo.

const SOURCE_DIR = join('content', 'companions');
const OUTPUT_DIR = join('static', 'companions');
const RENDER_SIZE = 256;
const CLI = resolve('node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');

const run = promisify(execFile);
const kb = (bytes: number) => `${(bytes / 1024).toFixed(1)} KB`;

await rm(OUTPUT_DIR, { recursive: true, force: true });
await mkdir(OUTPUT_DIR, { recursive: true });

const ids = (await readdir(SOURCE_DIR))
	.filter((f) => f.endsWith('.glb'))
	.map((f) => f.slice(0, -4));
const rows: string[] = [];
let before = 0;
let after = 0;

for (const id of ids) {
	const input = join(SOURCE_DIR, `${id}.glb`);
	const output = join(OUTPUT_DIR, `${id}.glb`);
	await run(process.execPath, [CLI, 'optimize', input, output, '--compress', 'meshopt']);
	const [from, to] = [(await stat(input)).size, (await stat(output)).size];
	before += from;
	after += to;
	rows.push(`${id.padEnd(12)} ${kb(from).padStart(10)} → ${kb(to).padStart(10)}`);
}

console.log('Modelos (antes → después)');
for (const row of rows) console.log(`  ${row}`);
console.log(`  ${'total'.padEnd(12)} ${kb(before).padStart(10)} → ${kb(after).padStart(10)}\n`);

await renderAll(ids);

/** Renderiza cada modelo comprimido en Chromium sin pantalla, con la misma luz que la app. */
async function renderAll(ids: string[]) {
	const browser = await chromium.launch({
		args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
	});
	const page = await browser.newPage({ viewport: { width: RENDER_SIZE, height: RENDER_SIZE } });
	const origin = 'http://render.local';
	await page.route(`${origin}/**`, async (route) => {
		const path = new URL(route.request().url()).pathname;
		if (path === '/') {
			return route.fulfill({ contentType: 'text/html', body: renderPage() });
		}
		const file = path.startsWith('/three/')
			? join('node_modules', 'three', path.slice('/three/'.length))
			: join(OUTPUT_DIR, path.slice(1));
		const type = file.endsWith('.js') ? 'text/javascript' : 'application/octet-stream';
		return route.fulfill({ contentType: type, body: await readFile(file) });
	});
	await page.goto(`${origin}/`);

	for (const id of ids) {
		const dataUrl = await page.evaluate(
			(url) => (window as unknown as { render: (u: string) => Promise<string> }).render(url),
			`/${id}.glb`
		);
		if (!dataUrl.startsWith('data:image/webp')) throw new Error(`El render de ${id} no es WebP`);
		const bytes = Buffer.from(dataUrl.split(',')[1] ?? '', 'base64');
		await writeFile(join(OUTPUT_DIR, `${id}.webp`), bytes);
		console.log(`Render ${id}.webp ${kb(bytes.length)}`);
	}
	await browser.close();
}

function renderPage(): string {
	return `<!doctype html><html><body style="margin:0;background:transparent">
<script type="importmap">{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const STAGE = ${JSON.stringify(COMPANION_STAGE)};
const SIZE = ${RENDER_SIZE};
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(2);
renderer.setSize(SIZE, SIZE);
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
window.render = async (url) => {
	const scene = new THREE.Scene();
	scene.add(new THREE.HemisphereLight(STAGE.hemisphere.sky, STAGE.hemisphere.ground, STAGE.hemisphere.intensity));
	for (const l of [STAGE.key, STAGE.fill, STAGE.rim]) {
		const light = new THREE.DirectionalLight(l.color, l.intensity);
		light.position.set(...l.position);
		scene.add(light);
	}
	const gltf = await loader.loadAsync(url);
	const model = gltf.scene;
	const box = new THREE.Box3().setFromObject(model);
	const sphere = box.getBoundingSphere(new THREE.Sphere());
	model.position.sub(sphere.center);
	scene.add(model);
	const camera = new THREE.PerspectiveCamera(STAGE.fov, 1, 0.01, 100);
	const size = box.getSize(new THREE.Vector3());
	const half = Math.max(size.x, size.y) / 2;
	const fit = half / Math.tan(THREE.MathUtils.degToRad(STAGE.fov / 2));
	camera.position.set(0, size.y * 0.08, fit * 1.12 + size.z / 2);
	camera.lookAt(0, 0, 0);
	renderer.render(scene, camera);
	return renderer.domElement.toDataURL('image/webp', 0.9);
};
</script></body></html>`;
}
