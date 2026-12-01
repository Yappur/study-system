<script lang="ts">
	import { T, useTask } from '@threlte/core';
	import type { PerspectiveCamera } from 'three';
	import { COMPANION_STAGE as STAGE } from '#lib/shared/companion/stage';
	import { type LoadedCompanion, loadCompanion } from './companion-model';

	// Lo que va dentro del <Canvas>: luces, cámara y el modelo. Gira lento solo si `spin`; el
	// arrastre llega como un ángulo extra que se suma al giro.
	interface Props {
		url: string;
		spin: boolean;
		dragYaw: number;
		onReady: (url: string) => void;
		onError: (url: string) => void;
	}

	let { url, spin, dragYaw, onReady, onError }: Props = $props();

	const SPIN_SPEED = 0.35; // radianes por segundo: una vuelta cada ~18 s

	let loaded = $state<LoadedCompanion | null>(null);
	let autoYaw = $state(0);

	$effect(() => {
		const current = url;
		let live = true;
		loadCompanion(current, STAGE.fov).then(
			(model) => {
				if (!live) return;
				loaded = model;
				onReady(current);
			},
			() => live && onError(current)
		);
		return () => {
			live = false;
		};
	});

	// Cada modelo tiene otro tamaño: se reencuadra igual que el render WebP del build.
	let camera = $state<PerspectiveCamera>();
	$effect(() => {
		if (!camera || !loaded) return;
		camera.position.set(0, loaded.height * 0.08, loaded.distance);
		camera.lookAt(0, 0, 0);
	});

	useTask((delta) => {
		if (spin) autoYaw += delta * SPIN_SPEED;
	});
</script>

<T.PerspectiveCamera
	makeDefault
	fov={STAGE.fov}
	position={[0, 0, 3]}
	oncreate={(created) => {
		camera = created;
	}}
/>
<T.HemisphereLight
	args={[STAGE.hemisphere.sky, STAGE.hemisphere.ground, STAGE.hemisphere.intensity]}
/>
{#each [STAGE.key, STAGE.fill, STAGE.rim] as light (light)}
	<T.DirectionalLight color={light.color} intensity={light.intensity} position={[...light.position]} />
{/each}

{#if loaded}
	<T.Group rotation.y={autoYaw + dragYaw}>
		<T is={loaded.object} />
	</T.Group>
{/if}
