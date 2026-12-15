<script lang="ts">
	import type { MachineBrandId } from '$lib/data/machines';

	interface Props {
		brandId: MachineBrandId;
		label?: string;
		class?: string;
	}

	let { brandId, label, class: className = 'w-full h-auto' }: Props = $props();
	const uid = $props.id();
</script>

<svg
	viewBox="0 0 220 96"
	class="{className} select-none"
	role="img"
	aria-label="{label ?? brandId} brand emblem"
>
	<defs>
		<linearGradient id="brand-bg-delonghi-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#0b2545" />
			<stop offset="60%" stop-color="#133b6e" />
			<stop offset="100%" stop-color="#1d4ed8" />
		</linearGradient>
		<linearGradient id="brand-bg-custom-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#1e3a8a" />
			<stop offset="55%" stop-color="#2563eb" />
			<stop offset="100%" stop-color="#06b6d4" />
		</linearGradient>
		<linearGradient id="brand-gloss-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#ffffff" stop-opacity="0.2" />
			<stop offset="55%" stop-color="#ffffff" stop-opacity="0" />
		</linearGradient>
	</defs>

	{#if brandId === 'delonghi'}
		<rect width="220" height="96" rx="14" fill="url(#brand-bg-delonghi-{uid})" />
		<rect width="220" height="46" rx="14" fill="url(#brand-gloss-{uid})" />
		<!-- Subtle Dual Carafe Icon Accent -->
		<g opacity="0.22" transform="translate(166, 20)" fill="#f8fafc">
			<rect x="0" y="10" width="16" height="40" rx="4" />
			<rect x="0" y="6" width="16" height="10" rx="3" fill="#93c5fd" />
			<rect x="22" y="10" width="16" height="40" rx="4" />
			<rect x="22" y="6" width="16" height="10" rx="3" fill="#ffffff" />
		</g>
		<text
			x="20"
			y="54"
			fill="#f8fafc"
			font-family="Georgia, 'Times New Roman', serif"
			font-style="italic"
			font-weight="700"
			font-size="27"
			letter-spacing="-0.3"
		>
			De’Longhi
		</text>
		<line x1="20" y1="65" x2="112" y2="65" stroke="#60a5fa" stroke-width="2" stroke-linecap="round" />
		<text x="20" y="80" fill="#bfdbfe" font-size="9.5" font-weight="700" letter-spacing="1.4">
			MAGNIFICA DUO · VERIFIED
		</text>
	{:else}
		<!-- Custom Machine Template Creator / Blueprint -->
		<rect width="220" height="96" rx="14" fill="url(#brand-bg-custom-{uid})" />
		<g opacity="0.16" stroke="#ffffff" stroke-width="0.8">
			<line x1="0" y1="24" x2="220" y2="24" />
			<line x1="0" y1="48" x2="220" y2="48" />
			<line x1="0" y1="72" x2="220" y2="72" />
			<line x1="44" y1="0" x2="44" y2="96" />
			<line x1="88" y1="0" x2="88" y2="96" />
			<line x1="132" y1="0" x2="132" y2="96" />
			<line x1="176" y1="0" x2="176" y2="96" />
		</g>
		<rect width="220" height="46" rx="14" fill="url(#brand-gloss-{uid})" />
		<!-- Sliders / Blueprint Accent -->
		<g opacity="0.32" transform="translate(168, 26)" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round">
			<line x1="0" y1="8" x2="34" y2="8" />
			<circle cx="22" cy="8" r="4" fill="#f8fafc" />
			<line x1="0" y1="22" x2="34" y2="22" />
			<circle cx="11" cy="22" r="4" fill="#f8fafc" />
			<line x1="0" y1="36" x2="34" y2="36" />
			<circle cx="26" cy="36" r="4" fill="#f8fafc" />
		</g>
		<text
			x="20"
			y="50"
			fill="#f8fafc"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="800"
			font-size="21"
			letter-spacing="1.2"
		>
			{label ? label.toUpperCase().slice(0, 12) : 'CUSTOM'}
		</text>
		<text x="20" y="72" fill="#bae6fd" font-size="9.5" font-weight="700" letter-spacing="1.2">
			TEMPLATE CREATOR · ANY BRAND
		</text>
	{/if}
</svg>
