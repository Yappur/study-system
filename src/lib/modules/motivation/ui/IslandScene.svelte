<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import {
		CanvasTexture,
		Color,
		CylinderGeometry,
		Euler,
		InstancedMesh,
		MeshBasicMaterial,
		MeshLambertMaterial,
		Object3D,
		PlaneGeometry,
		Quaternion,
		Raycaster,
		RingGeometry,
		SRGBColorSpace,
		Vector2
	} from 'three';
	import type { CompanionId } from '#lib/shared/companion/catalog';
	import type { TerritoryView } from '../application/get-territory-view.use-case';
	import { isWon, newlyWon } from '../domain/celebration';
	import { coverTarget, startingCover, stepCover } from '../domain/fog';
	import { isWalkable } from '../domain/pet-motion';
	import { type Terrain, terrainOf, toWorld } from '../domain/terrain';
	import IslandCompanion from './IslandCompanion.svelte';

	// El mapa de la isla en 3D (ADR 0007): un prisma hexagonal por zona, más alto cuanto más difícil,
	// pintado según su terreno, y nubes sobre lo que sigue bajo la niebla. Se dibuja solo cuando algo
	// cambia (renderizado a demanda); los prismas y las nubes son una llamada de dibujo cada uno.
	// Va dentro del <Canvas> de IslandStage.
	interface Props {
		view: TerritoryView;
		selected: string | null;
		/** El compañero elegido: se para en el mapa, camina y celebra. */
		companionId: CompanionId;
		reducedMotion: boolean;
		onSelect: (conceptId: string) => void;
		onLost: () => void;
	}

	let { view, selected, companionId, reducedMotion, onSelect, onLost }: Props = $props();

	const { size, camera, renderer, invalidate } = useThrelte();

	/** Radio del prisma: un poco menos que la celda, para que se vean las juntas. */
	const RADIUS = 0.94;
	/** Cuánto sube el hexágono elegido. */
	const LIFT = 0.18;
	/** Inclinación de la cámara sobre el horizonte. */
	const ELEVATION = 0.62;
	/** Cuánto emerge un hexágono desde abajo cuando la niebla lo suelta. */
	const EMERGE = 0.7;
	/** Nubes por zona: posición relativa al centro y tamaño. */
	const PUFFS = [
		{ dx: -0.28, dz: -0.1, size: 2.7 },
		{ dx: 0.32, dz: 0.14, size: 2.3 }
	] as const;
	/** La niebla se mece apenas, a pocos cuadros por segundo: se ve viva y casi no gasta batería. */
	const DRIFT_MS = 90;

	const css = (name: string) =>
		getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	// Los colores salen de los tokens de ux.md: una sola fuente de verdad.
	const palette: Record<Terrain, Color> = {
		unexplored: new Color(css('--color-mist')),
		unlocked: new Color(css('--color-sand')),
		progress: new Color(css('--color-sun')),
		completed: new Color(css('--color-leaf')),
		mastered: new Color(css('--color-violet')),
		eroding: new Color(css('--color-erode'))
	};

	const geometry = new CylinderGeometry(RADIUS, RADIUS, 1, 6);
	geometry.translate(0, 0.5, 0);
	const sideMaterial = new MeshLambertMaterial({ color: 0xb4b4b4 });
	const topMaterial = new MeshLambertMaterial({ color: 0xffffff });
	const ring = new RingGeometry(0.8, 1, 6);
	const dummy = new Object3D();

	// La nube: una mancha blanda hecha con círculos que se funden. Se dibuja una vez en un canvas
	// chico, sin archivos que descargar.
	function makeCloudTexture() {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 128;
		const ctx = canvas.getContext('2d');
		if (ctx) {
			for (const [x, y, r] of [
				[64, 70, 46],
				[40, 60, 30],
				[88, 58, 32],
				[64, 46, 28]
			] as const) {
				const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
				puff.addColorStop(0, 'rgba(245,248,255,0.95)');
				puff.addColorStop(1, 'rgba(245,248,255,0)');
				ctx.fillStyle = puff;
				ctx.fillRect(0, 0, 128, 128);
			}
		}
		const texture = new CanvasTexture(canvas);
		texture.colorSpace = SRGBColorSpace;
		return texture;
	}
	const cloudTexture = makeCloudTexture();
	const cloudGeometry = new PlaneGeometry(1, 1);
	const cloudMaterial = new MeshBasicMaterial({
		map: cloudTexture,
		transparent: true,
		depthWrite: false
	});
	// Las nubes miran siempre a la cámara, que es fija: se inclinan lo mismo que ella.
	const facing = new Quaternion().setFromEuler(new Euler(-ELEVATION, 0, 0));

	const zones = $derived(view.zones);
	const spots = $derived(zones.map((zone) => toWorld(zone)));
	const mesh = $derived(
		new InstancedMesh(geometry, [sideMaterial, topMaterial, sideMaterial], Math.max(zones.length, 1))
	);
	const clouds = $derived(
		new InstancedMesh(cloudGeometry, cloudMaterial, Math.max(zones.length * PUFFS.length, 1))
	);
	// Lo que se anima va fuera del estado reactivo, cuadro a cuadro: cuánto subió cada hexágono y
	// cuánto cubre la niebla a cada zona (0 = despejada, 1 = bajo la niebla).
	let lifts: number[] = [];
	const cover = new Map<string, number>();
	let clock = 0;

	// Lo que se vio de esta isla la última vez (en esta sesión): qué zonas seguían bajo la niebla y
	// cuáles estaban conquistadas. Si ahora cambió, la niebla se disipa y el compañero celebra al abrir
	// el mapa. Es solo de la vista, no del progreso.
	const seenKey = () => `atlas:seen:${view.territory.id}`;
	function readSeen(): { fogged: Set<string>; won: Set<string> } | null {
		try {
			const raw = sessionStorage.getItem(seenKey());
			if (!raw) return null;
			const parsed = JSON.parse(raw) as { fogged: string[]; won: string[] };
			return { fogged: new Set(parsed.fogged), won: new Set(parsed.won) };
		} catch {
			return null;
		}
	}
	function writeSeen() {
		try {
			const fogged = zones.filter((z) => coverTarget(z.state) === 1).map((z) => z.conceptId);
			const won = zones.filter((z) => isWon(z.state)).map((z) => z.conceptId);
			sessionStorage.setItem(seenKey(), JSON.stringify({ fogged, won }));
		} catch {
			// Sin almacenamiento de sesión no hay revelado ni celebración entre visitas, nada más.
		}
	}
	let celebrateIds = $state<string[]>([]);

	function paintClouds() {
		const hidden = new Object3D();
		hidden.scale.set(0, 0, 0);
		hidden.updateMatrix();
		zones.forEach((zone, i) => {
			const spot = spots[i];
			const amount = cover.get(zone.conceptId) ?? 0;
			PUFFS.forEach((puff, p) => {
				const slot = i * PUFFS.length + p;
				if (!spot || amount < 0.02) {
					clouds.setMatrixAt(slot, hidden.matrix);
					return;
				}
				const drift = reducedMotion ? 0 : Math.sin(clock * 0.6 + i * 1.7 + p * 2.1) * 0.07;
				dummy.position.set(
					spot.x + puff.dx + drift,
					spot.height + 0.45 + (1 - amount) * 1.1,
					spot.z + puff.dz
				);
				dummy.quaternion.copy(facing);
				dummy.scale.set(puff.size * amount, puff.size * amount, 1);
				dummy.updateMatrix();
				clouds.setMatrixAt(slot, dummy.matrix);
			});
		});
		dummy.quaternion.identity();
		clouds.count = zones.length * PUFFS.length;
		clouds.instanceMatrix.needsUpdate = true;
	}

	function paint() {
		zones.forEach((zone, i) => {
			const spot = spots[i];
			if (!spot) return;
			// Un hexágono recién liberado de la niebla emerge desde abajo mientras la nube se disipa.
			const emerging = coverTarget(zone.state) === 0 ? (cover.get(zone.conceptId) ?? 0) : 0;
			dummy.position.set(spot.x, (lifts[i] ?? 0) - emerging * EMERGE, spot.z);
			dummy.scale.set(1, spot.height, 1);
			dummy.updateMatrix();
			mesh.setMatrixAt(i, dummy.matrix);
			const color = palette[terrainOf(zone)].clone();
			if (zone.conceptId === selected) color.lerp(new Color(0xffffff), 0.3);
			mesh.setColorAt(i, color);
		});
		mesh.count = zones.length;
		mesh.instanceMatrix.needsUpdate = true;
		if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
		mesh.computeBoundingSphere();
		paintClouds();
		invalidate();
	}

	$effect(() => {
		// Cambia la zona elegida, el territorio o el estado de una zona: se repinta. Una zona que ya
		// estaba en el mapa conserva su niebla para poder disiparla; una nueva aparece como está.
		const target = selected;
		if (lifts.length !== zones.length) lifts = zones.map(() => 0);
		const known = new Set(zones.map((z) => z.conceptId));
		for (const id of [...cover.keys()]) if (!known.has(id)) cover.delete(id);
		const first = cover.size === 0;
		const seen = first ? readSeen() : null;
		if (first) celebrateIds = newlyWon(zones, seen?.won ?? null);
		zones.forEach((zone, i) => {
			if (reducedMotion) cover.set(zone.conceptId, coverTarget(zone.state));
			else if (!cover.has(zone.conceptId)) {
				cover.set(zone.conceptId, startingCover(zone.state, zone.conceptId, seen?.fogged ?? null));
			}
			if (reducedMotion) lifts[i] = zone.conceptId === target ? LIFT : 0;
		});
		writeSeen();
		paint();
	});

	useTask(
		(delta) => {
			if (reducedMotion) return;
			let moving = false;
			zones.forEach((zone, i) => {
				const goal = zone.conceptId === selected ? LIFT : 0;
				const now = lifts[i] ?? 0;
				if (Math.abs(goal - now) > 0.002) {
					lifts[i] = now + (goal - now) * Math.min(1, delta * 14);
					moving = true;
				} else lifts[i] = goal;

				const fog = cover.get(zone.conceptId) ?? 0;
				const goalFog = coverTarget(zone.state);
				if (fog !== goalFog) {
					cover.set(zone.conceptId, stepCover(fog, goalFog, delta));
					moving = true;
				}
			});
			if (moving) paint();
		},
		{ autoInvalidate: false }
	);

	// La niebla se mece sola mientras haya zonas bajo ella y la pantalla se vea.
	$effect(() => {
		if (reducedMotion || !zones.some((z) => coverTarget(z.state) === 1)) return;
		const timer = setInterval(() => {
			if (document.hidden) return;
			clock = performance.now() / 1000;
			paintClouds();
			invalidate();
		}, DRIFT_MS);
		return () => clearInterval(timer);
	});

	// Encuadre: una vista isométrica fija que deja entera la isla, sea del tamaño que sea.
	const bounds = $derived.by(() => {
		const xs = spots.map((s) => s.x);
		const zs = spots.map((s) => s.z);
		const minX = Math.min(...xs) - 1;
		const maxX = Math.max(...xs) + 1;
		const minZ = Math.min(...zs) - 1;
		const maxZ = Math.max(...zs) + 1;
		const tallest = Math.max(...spots.map((s) => s.height), 0);
		return { minX, maxX, minZ, maxZ, tallest };
	});
	const frame = $derived.by(() => {
		const b = bounds;
		const width = b.maxX - b.minX + 0.6;
		const depth = (b.maxZ - b.minZ) * Math.sin(ELEVATION) + (b.tallest + 3.6) * Math.cos(ELEVATION);
		// `$size` es una tienda: cambia cuando el lienzo se mide o se redimensiona (empieza en 0).
		const aspect = $size.width > 0 && $size.height > 0 ? $size.width / $size.height : 1;
		const halfHeight = Math.max(depth, width / aspect) / 2;
		return {
			halfWidth: halfHeight * aspect,
			halfHeight,
			target: [(b.minX + b.maxX) / 2, b.tallest / 2 + 0.7, (b.minZ + b.maxZ) / 2] as const
		};
	});
	// Threlte mide la cámara ortográfica en píxeles: el zoom es cuántos píxeles ocupa una unidad del mundo.
	const zoom = $derived($size.width > 0 ? $size.width / (2 * frame.halfWidth) : 1);
	const cameraPosition = $derived([
		frame.target[0],
		frame.target[1] + 60 * Math.sin(ELEVATION),
		frame.target[2] + 60 * Math.cos(ELEVATION)
	] as [number, number, number]);

	// Elegir un hexágono: un rayo desde el toque al mundo. Sin dependencias extra (sin @threlte/extras).
	const raycaster = new Raycaster();
	const pointer = new Vector2();
	function pick(event: MouseEvent) {
		const rect = renderer.domElement.getBoundingClientRect();
		pointer.set(
			((event.clientX - rect.left) / rect.width) * 2 - 1,
			-((event.clientY - rect.top) / rect.height) * 2 + 1
		);
		raycaster.setFromCamera(pointer, camera.current);
		const id = raycaster.intersectObject(mesh, false)[0]?.instanceId;
		return id === undefined ? null : (zones[id] ?? null);
	}
	$effect(() => {
		const element = renderer.domElement;
		const click = (event: MouseEvent) => {
			const zone = pick(event);
			if (zone) onSelect(zone.conceptId);
		};
		const move = (event: MouseEvent) => {
			element.style.cursor = pick(event) ? 'pointer' : 'default';
		};
		element.addEventListener('click', click);
		element.addEventListener('pointermove', move);
		element.addEventListener('webglcontextlost', onLost);
		return () => {
			element.removeEventListener('click', click);
			element.removeEventListener('pointermove', move);
			element.removeEventListener('webglcontextlost', onLost);
		};
	});

	const chosenIndex = $derived(zones.findIndex((z) => z.conceptId === selected));
	const chosen = $derived(chosenIndex >= 0 ? spots[chosenIndex] : null);
	// Dónde se para el compañero: en la zona elegida si ya se puede pisar; si no, en la de la meta.
	const standingId = $derived(
		zones.find((z) => z.conceptId === selected && isWalkable(z.state))?.conceptId ??
			view.currentZone
	);
	/** El suelo de una zona ahora mismo: sigue al hexágono cuando sube al elegirlo o emerge. */
	function place(conceptId: string) {
		const i = zones.findIndex((z) => z.conceptId === conceptId);
		const spot = spots[i];
		const zone = zones[i];
		if (!spot || !zone) return null;
		const emerging = coverTarget(zone.state) === 0 ? (cover.get(conceptId) ?? 0) : 0;
		return { x: spot.x, y: spot.height + (lifts[i] ?? 0) - emerging * EMERGE, z: spot.z };
	}

	$effect(() => () => {
		geometry.dispose();
		ring.dispose();
		cloudGeometry.dispose();
		cloudTexture.dispose();
		cloudMaterial.dispose();
		sideMaterial.dispose();
		topMaterial.dispose();
		mesh.dispose();
		clouds.dispose();
	});
</script>

<T.OrthographicCamera
	makeDefault
	{zoom}
	position={cameraPosition}
	oncreate={(created) => created.lookAt(...frame.target)}
/>
<T.HemisphereLight args={['#d5e1ff', '#0a1b4a', 1.5]} />
<T.DirectionalLight color="#fff6e3" intensity={2.1} position={[-4, 8, 6]} />

<T is={mesh} />

{#if chosen}
	<T.Mesh
		geometry={ring}
		position={[chosen.x, chosen.height + LIFT + 0.03, chosen.z]}
		rotation={[-Math.PI / 2, 0, Math.PI / 6]}
	>
		<T.MeshBasicMaterial color="#fff6e3" />
	</T.Mesh>
{/if}

<IslandCompanion {companionId} {standingId} {celebrateIds} {place} {reducedMotion} />

<T is={clouds} renderOrder={2} />
