<script lang="ts">
	interface Props {
		class?: string;
		/** 'badge' renders the full Flight Deck rounded squircle icon; 'mark' renders just the cup+chevrons */
		variant?: 'badge' | 'mark';
		ariaLabel?: string;
	}

	let {
		class: className = 'h-9 w-9',
		variant = 'badge',
		ariaLabel = 'BaristaPilot logo'
	}: Props = $props();

	const uid = $props.id();
</script>

<svg
	viewBox="0 0 48 48"
	fill="none"
	xmlns="http://www.w3.org/2000/svg"
	class="{className} block shrink-0 select-none"
	role="img"
	aria-label={ariaLabel}
>
	{#if variant === 'badge'}
		<defs>
			<linearGradient id="bp-flight-{uid}" x1="3" y1="3" x2="45" y2="45" gradientUnits="userSpaceOnUse">
				<stop offset="0%" stop-color="#fbbf24" />
				<stop offset="55%" stop-color="#f59e0b" />
				<stop offset="100%" stop-color="#b45309" />
			</linearGradient>
		</defs>

		<!-- Flight Deck Squircle Badge -->
		<rect
			x="2"
			y="2"
			width="44"
			height="44"
			rx="12"
			fill="url(#bp-flight-{uid})"
			stroke="rgba(255,255,255,0.24)"
			stroke-width="1.25"
		/>
		<!-- Subtle Cockpit Glass Sheen -->
		<rect x="3" y="3" width="42" height="19" rx="11" fill="#ffffff" fill-opacity="0.12" />
	{/if}

	<!-- Rising Steam -->
	<path
		d="M18.5 10.5 V13.5 M24 9.5 V13.5"
		stroke={variant === 'badge' ? '#fef3c7' : 'currentColor'}
		stroke-width="2.1"
		stroke-linecap="round"
		opacity="0.88"
	/>

	<!-- Hero Coffee Cup Body + Handle -->
	<path
		d="M10.5 17 H31.5 V29 A8.5 8.5 0 0 1 23 37.5 H19 A8.5 8.5 0 0 1 10.5 29 Z"
		fill={variant === 'badge' ? 'rgba(255,255,255,0.14)' : 'currentColor'}
		fill-opacity={variant === 'badge' ? '1' : '0.12'}
		stroke={variant === 'badge' ? '#ffffff' : 'currentColor'}
		stroke-width="2.35"
		stroke-linejoin="round"
	/>
	<path
		d="M31.5 20 H35.2 A4.5 4.5 0 0 1 35.2 29 H31.5"
		stroke={variant === 'badge' ? '#ffffff' : 'currentColor'}
		stroke-width="2.35"
		stroke-linecap="round"
		fill="none"
	/>

	<!-- Double Pilot Captain Chevrons -->
	<path
		d="M16 26.2 L21 21.8 L26 26.2"
		stroke={variant === 'badge' ? '#fef3c7' : 'currentColor'}
		stroke-width="2.25"
		stroke-linecap="round"
		stroke-linejoin="round"
		fill="none"
	/>
	<path
		d="M16 31.2 L21 26.8 L26 31.2"
		stroke={variant === 'badge' ? '#fef3c7' : 'currentColor'}
		stroke-width="2.25"
		stroke-linecap="round"
		stroke-linejoin="round"
		fill="none"
		opacity="0.9"
	/>
</svg>
