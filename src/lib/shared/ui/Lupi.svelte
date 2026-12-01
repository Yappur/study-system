<script lang="ts">
	// Lupi, la mascota (docs/01-product/ux.md → «Lupi, la mascota»). Es una ilustración: sus colores
	// son propios del dibujo y no salen de los tokens. Los ids de los gradientes llevan el id de la
	// instancia para que dos Lupis en la misma página no se pisen.
	interface Props {
		size?: number;
		mood?: 'happy' | 'sad';
		class?: string;
	}

	let { size = 64, mood = 'happy', class: extra = '' }: Props = $props();

	const uid = $props.id();
	const id = (name: string) => `lupi-${uid}-${name}`;
	const url = (name: string) => `url(#${id(name)})`;

	const QUILLS =
		'60.0,10.0 66.1,18.4 74.4,11.9 77.9,21.5 87.6,17.5 88.2,27.5 98.5,26.2 96.2,35.9 106.4,37.5 101.3,46.0 110.5,50.3 103.0,57.0 110.5,63.7 101.3,68.0 106.4,76.5 96.2,78.1 98.5,87.8 88.2,86.5 87.6,96.5 77.9,92.5 74.4,102.1 66.1,95.6 60.0,104.0 53.9,95.6 45.6,102.1 42.1,92.5 32.4,96.5 31.8,86.5 21.5,87.8 23.8,78.1 13.6,76.5 18.7,68.0 9.5,63.7 17.0,57.0 9.5,50.3 18.7,46.0 13.6,37.5 23.8,35.9 21.5,26.2 31.8,27.5 32.4,17.5 42.1,21.5 45.6,11.9 53.9,18.4';
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 120 120"
	width={size}
	height={size}
	class={extra}
	aria-hidden="true"
	focusable="false"
>
	<defs>
		<radialGradient id={id('q')} cx="38%" cy="28%" r="78%">
			<stop offset="0" stop-color="#B57A50" /><stop offset=".55" stop-color="#7C4A2C" /><stop
				offset="1"
				stop-color="#4A2816"
			/>
		</radialGradient>
		<radialGradient id={id('f')} cx="42%" cy="32%" r="75%">
			<stop offset="0" stop-color="#FFF6E8" /><stop offset=".6" stop-color="#F6DDBA" /><stop
				offset="1"
				stop-color="#DDB38A"
			/>
		</radialGradient>
		<radialGradient id={id('n')} cx="35%" cy="30%" r="80%">
			<stop offset="0" stop-color="#7A5038" /><stop offset="1" stop-color="#24120A" />
		</radialGradient>
		<radialGradient id={id('e')} cx="35%" cy="30%" r="80%">
			<stop offset="0" stop-color="#3A3D63" /><stop offset="1" stop-color="#0E0F22" />
		</radialGradient>
		<linearGradient id={id('b')} x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#FFA868" /><stop offset="1" stop-color="#E8641E" />
		</linearGradient>
		<filter id={id('s')} x="-50%" y="-50%" width="200%" height="200%">
			<feGaussianBlur stdDeviation="2.4" />
		</filter>
	</defs>
	<ellipse cx="60" cy="114" rx="30" ry="4.5" fill="#000" opacity=".4" filter={url('s')} />
	<polygon
		points={QUILLS}
		fill={url('q')}
		stroke="#5E3520"
		stroke-width="5"
		stroke-linejoin="round"
	/>
	<path
		d="M30 30 Q36 22 46 19 M40 18 Q50 13 60 13 M70 15 Q80 17 87 24"
		stroke="#E8B88E"
		stroke-opacity=".45"
		stroke-width="2.4"
		fill="none"
		stroke-linecap="round"
	/>
	<ellipse cx="46" cy="104" rx="8" ry="5.5" fill={url('f')} />
	<ellipse cx="74" cy="104" rx="8" ry="5.5" fill={url('f')} />
	<circle cx="33" cy="39" r="9.5" fill={url('f')} />
	<circle cx="87" cy="39" r="9.5" fill={url('f')} />
	<circle cx="33.5" cy="40" r="4.8" fill="#F4A6A0" />
	<circle cx="86.5" cy="40" r="4.8" fill="#F4A6A0" />
	<ellipse cx="60" cy="68" rx="38" ry="33" fill={url('f')} />
	<ellipse cx="50" cy="50" rx="16" ry="7" fill="#fff" opacity=".35" />
	<ellipse cx="35" cy="80" rx="7.5" ry="4.5" fill="#FF8FA3" opacity=".55" />
	<ellipse cx="85" cy="80" rx="7.5" ry="4.5" fill="#FF8FA3" opacity=".55" />
	{#if mood === 'sad'}
		<path d="M38 52 L50 49" stroke="#6B3E24" stroke-width="2.4" stroke-linecap="round" />
		<path d="M82 52 L70 49" stroke="#6B3E24" stroke-width="2.4" stroke-linecap="round" />
	{/if}
	<ellipse cx="46" cy="66" rx="6.6" ry="7.8" fill={url('e')} />
	<ellipse cx="74" cy="66" rx="6.6" ry="7.8" fill={url('e')} />
	<circle cx="48.6" cy="62.8" r="2.7" fill="#fff" />
	<circle cx="76.6" cy="62.8" r="2.7" fill="#fff" />
	<circle cx="44.4" cy="69.6" r="1.2" fill="#fff" opacity=".9" />
	<circle cx="72.4" cy="69.6" r="1.2" fill="#fff" opacity=".9" />
	<circle cx="46" cy="66" r="13" fill="#CFE6FF" fill-opacity=".14" stroke="#14264A" stroke-width="3.2" />
	<circle cx="74" cy="66" r="13" fill="#CFE6FF" fill-opacity=".14" stroke="#14264A" stroke-width="3.2" />
	<path
		d="M37.5 60 A10 10 0 0 1 44 55.5"
		stroke="#fff"
		stroke-opacity=".75"
		stroke-width="2"
		fill="none"
		stroke-linecap="round"
	/>
	<path
		d="M65.5 60 A10 10 0 0 1 72 55.5"
		stroke="#fff"
		stroke-opacity=".75"
		stroke-width="2"
		fill="none"
		stroke-linecap="round"
	/>
	<path
		d="M58.5 64.5 Q60 62.5 61.5 64.5"
		stroke="#14264A"
		stroke-width="3"
		fill="none"
		stroke-linecap="round"
	/>
	<ellipse cx="60" cy="79.5" rx="5.8" ry="4.3" fill={url('n')} />
	<ellipse cx="58.2" cy="78" rx="1.9" ry="1.1" fill="#fff" opacity=".85" />
	{#if mood === 'sad'}
		<path
			d="M55.5 88.5 Q60 85.5 64.5 88.5"
			stroke="#4A2A1A"
			stroke-width="2"
			fill="none"
			stroke-linecap="round"
		/>
	{:else}
		<path
			d="M55 85.5 Q57.5 89 60 85.8 Q62.5 89 65 85.5"
			stroke="#4A2A1A"
			stroke-width="2"
			fill="none"
			stroke-linecap="round"
			stroke-linejoin="round"
		/>
	{/if}
	<path d="M36 96 Q60 108 84 96 Q82 101 60 106 Q38 101 36 96 Z" fill={url('b')} />
	<path d="M60 104 L52 116 L60 112 L68 116 Z" fill={url('b')} />
	<circle cx="60" cy="104" r="3.2" fill="#C95215" />
</svg>
