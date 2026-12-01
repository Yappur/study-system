import { Box3, type Object3D, Vector3 } from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

// Carga de los modelos comprimidos con meshopt (pnpm models:build). Este archivo solo lo importa
// CompanionScene, que viaja en el chunk diferido del 3D (ADR 0006).

export interface LoadedCompanion {
	object: Object3D;
	/** Distancia de cámara para encuadrarlo entero, igual que el render WebP del build. */
	distance: number;
	height: number;
}

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map<string, Promise<Object3D>>();

export async function loadCompanion(url: string, fov: number): Promise<LoadedCompanion> {
	let loading = cache.get(url);
	if (!loading) {
		loading = loader.loadAsync(url).then((gltf) => gltf.scene);
		cache.set(url, loading);
		// Si falla, el próximo intento vuelve a pedirlo.
		loading.catch(() => cache.delete(url));
	}
	const object = (await loading).clone();
	const box = new Box3().setFromObject(object);
	const size = box.getSize(new Vector3());
	object.position.sub(box.getCenter(new Vector3()));
	const half = Math.max(size.x, size.y) / 2;
	const distance = (half / Math.tan((fov * Math.PI) / 360)) * 1.12 + size.z / 2;
	return { object, distance, height: size.y };
}
