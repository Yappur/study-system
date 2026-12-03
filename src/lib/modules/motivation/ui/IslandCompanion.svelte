<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import {
		CircleGeometry,
		Group,
		Mesh,
		MeshBasicMaterial,
		RingGeometry,
		SRGBColorSpace,
		type Texture,
		TextureLoader
	} from 'three';
	import {
		type CompanionId,
		companionImage,
		companionModel
	} from '#lib/shared/companion/catalog';
	import { COMPANION_STAGE } from '#lib/shared/companion/stage';
	import {
		CELEBRATE_SECONDS,
		celebratePose,
		HOP_SECONDS,
		hopPose,
		idleStage,
		type Pose,
		restingPose
	} from '../domain/pet-motion';
	import { loadCompanion } from './companion-model';

	// El compañero elegido sobre el mapa 3D (ADR 0007): el mismo modelo GLB de siempre, parado en un
	// hexágono. Los modelos no tienen animaciones, así que se mueve el cuerpo entero: respira, salta
	// de un hexágono a otro, celebra los logros y se echa a descansar si nadie toca el mapa. Hasta
	// que el modelo llega (o si falla) se ve su render, como en el resto de la app.
	interface Props {
		companionId: CompanionId;
		/** La zona donde se para. Si cambia, camina hasta ahí con un salto. */
		standingId: string | null;
		/** Zonas conquistadas desde la última visita: las celebra antes de quedarse quieto. */
		celebrateIds: readonly string[];
		/** Dónde está el suelo de una zona ahora mismo (sigue al hexágono cuando se eleva o emerge). */
		place: (conceptId: string) => { x: number; y: number; z: number } | null;
		reducedMotion: boolean;
	}

	let { companionId, standingId, celebrateIds, place, reducedMotion }: Props = $props();

	const { renderer, invalidate } = useThrelte();

	/** Alto del compañero en el mapa, en radios de hexágono. */
	const HEIGHT = 1.7;
	/** Se echa un poco hacia atrás para mirar a la cámara, que lo ve desde arriba. */
	const FACE_CAMERA = -0.45;
	/** Cada cuánto se redibuja cuando solo respira. */
	const BREATH_MS = 80;

	type Spot = { x: number; y: number; z: number };
	type Step = { kind: 'hop'; to: string } | { kind: 'celebrate' };

	const rig = new Group();
	const shadowMaterial = new MeshBasicMaterial({
		color: 0x061030,
		transparent: true,
		opacity: 0.35,
		depthWrite: false
	});
	const shadow = new Mesh(new CircleGeometry(0.5, 20), shadowMaterial);
	shadow.rotation.x = -Math.PI / 2;
	const pulseMaterial = new MeshBasicMaterial({ color: 0xfff6e3, transparent: true, opacity: 0 });
	const pulse = new Mesh(new RingGeometry(0.85, 1, 6), pulseMaterial);
	pulse.rotation.set(-Math.PI / 2, 0, Math.PI / 6);
	pulse.visible = false;
	shadow.visible = false;
	rig.visible = false;

	let ready = $state(false);
	let failed = $state(false);
	let still: Texture | null = $state(null);

	// Estado de la animación: fuera de lo reactivo, se actualiza cuadro a cuadro.
	let at: string | null = null;
	let from: Spot | null = null;
	let queue: Step[] = [];
	let doing: { step: Step; elapsed: number } | null = null;
	let lastActive = performance.now();
	let celebrated = false;
	let ground: Spot = { x: 0, y: 0, z: 0 };

	$effect(() => {
		// El modelo del compañero elegido; si cambia el compañero, se vuelve a cargar.
		let live = true;
		ready = false;
		failed = false;
		loadCompanion(companionModel(companionId), COMPANION_STAGE.fov).then(
			(model) => {
				if (!live) return;
				rig.clear();
				const holder = new Group();
				model.object.position.y += model.height / 2;
				holder.add(model.object);
				holder.scale.setScalar(HEIGHT / model.height);
				rig.add(holder);
				ready = true;
				apply(restingPose(0, false), ground);
			},
			() => {
				if (live) failed = true;
			}
		);
		return () => {
			live = false;
		};
	});

	$effect(() => {
		// El render sirve de respaldo hasta que llega el modelo, y si no llega.
		let live = true;
		new TextureLoader().load(companionImage(companionId), (texture) => {
			if (!live) return;
			texture.colorSpace = SRGBColorSpace;
			still = texture;
			invalidate();
		});
		return () => {
			live = false;
		};
	});

	function apply(pose: Pose, spot: Spot) {
		rig.position.set(spot.x, spot.y + pose.lift, spot.z);
		rig.rotation.set(FACE_CAMERA + pose.pitch, pose.yaw, 0, 'YXZ');
		rig.scale.set(1, pose.squash, 1);
		rig.visible = true;
		shadow.visible = true;
		shadow.position.set(spot.x, spot.y + 0.04, spot.z);
		const far = Math.min(1, pose.lift / 1.2);
		shadow.scale.setScalar(1.2 * (1 - far * 0.4));
		shadowMaterial.opacity = 0.35 * (1 - far * 0.5);
	}

	$effect(() => {
		// Dónde se para: la primera vez aparece ahí; después camina con un salto. Sin animación
		// (movimiento reducido) se muda de golpe.
		const target = standingId;
		if (!target) return;
		if (at === null || reducedMotion) {
			at = target;
			from = null;
			doing = null;
			queue = [];
			const spot = place(target);
			if (spot) ground = spot;
			invalidate();
			return;
		}
		if (target === at && !doing) return;
		from = { ...ground };
		queue = [{ kind: 'hop', to: target }];
		doing = null;
		wake();
		invalidate();
	});

	$effect(() => {
		// Logros desde la última visita: se acerca a la zona ganada, celebra y se queda ahí. Espera un
		// momento a que la niebla se haya disipado.
		const wins = celebrateIds;
		if (celebrated || wins.length === 0 || reducedMotion || !ready) return;
		celebrated = true;
		const timer = setTimeout(() => {
			const first = wins[0];
			const steps: Step[] = [];
			if (first && first !== at) steps.push({ kind: 'hop', to: first });
			steps.push({ kind: 'celebrate' });
			from = { ...ground };
			queue = steps;
			wake();
			invalidate();
		}, 900);
		return () => clearTimeout(timer);
	});

	function wake() {
		lastActive = performance.now();
	}

	useTask(
		(delta) => {
			if (!ready) return;
			const now = performance.now();
			const quiet = (now - lastActive) / 1000;
			if (!doing && queue.length > 0) {
				const step = queue.shift();
				if (step) doing = { step, elapsed: 0 };
			}

			if (doing) {
				doing.elapsed += delta;
				const step = doing.step;
				if (step.kind === 'hop') {
					const to = place(step.to) ?? ground;
					const start = from ?? ground;
					const t = Math.min(1, doing.elapsed / HOP_SECONDS);
					const pose = hopPose(t);
					const eased = t * t * (3 - 2 * t);
					ground = {
						x: start.x + (to.x - start.x) * eased,
						y: start.y + (to.y - start.y) * eased,
						z: start.z + (to.z - start.z) * eased
					};
					apply(pose, ground);
					if (t >= 1) {
						at = step.to;
						ground = to;
						doing = null;
						from = null;
					}
				} else {
					const spot = at ? (place(at) ?? ground) : ground;
					ground = spot;
					const t = Math.min(1, doing.elapsed / CELEBRATE_SECONDS);
					apply(celebratePose(t), spot);
					pulse.visible = true;
					pulse.position.set(spot.x, spot.y + 0.05, spot.z);
					pulse.scale.setScalar(0.8 + t * 1.8);
					pulseMaterial.opacity = 0.8 * (1 - t);
					if (t >= 1) {
						doing = null;
						pulse.visible = false;
					}
				}
				invalidate();
				return;
			}

			// Quieto sobre su hexágono: sigue al suelo (que sube al elegirlo o emerge de la niebla).
			if (at) ground = place(at) ?? ground;
			const stage = idleStage(quiet);
			apply(reducedMotion ? restingPose(0, false) : restingPose(now / 1000, stage !== 'awake'), ground);
		},
		{ autoInvalidate: false }
	);

	// Respirar es redibujar unas pocas veces por segundo; sin nadie mirando o tras un buen rato sin
	// tocar el mapa, se frena para no gastar batería.
	$effect(() => {
		if (reducedMotion) return;
		const timer = setInterval(() => {
			const quiet = (performance.now() - lastActive) / 1000;
			if (document.hidden || idleStage(quiet) === 'asleep') return;
			invalidate();
		}, BREATH_MS);
		return () => clearInterval(timer);
	});

	$effect(() => {
		// Tocar el mapa lo despierta.
		const element = renderer.domElement;
		const touch = () => {
			wake();
			invalidate();
		};
		element.addEventListener('pointerdown', touch);
		element.addEventListener('pointermove', touch);
		return () => {
			element.removeEventListener('pointerdown', touch);
			element.removeEventListener('pointermove', touch);
		};
	});

	$effect(() => () => {
		shadow.geometry.dispose();
		shadowMaterial.dispose();
		pulse.geometry.dispose();
		pulseMaterial.dispose();
	});

	const showStill = $derived(!ready && still !== null);
	const stillSpot = $derived((standingId ? place(standingId) : null) ?? { x: 0, y: 0, z: 0 });
</script>

<T is={shadow} />
<T is={pulse} />
<T is={rig} />

{#if (showStill || failed) && still}
	<T.Sprite position={[stillSpot.x, stillSpot.y + 1.1, stillSpot.z]} scale={[2.2, 2.2, 1]}>
		<T.SpriteMaterial map={still} />
	</T.Sprite>
{/if}
