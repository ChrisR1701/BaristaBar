<script lang="ts">
	import type { MachineBrandId } from '$lib/data/machines';

	interface Props {
		brandId: MachineBrandId;
		class?: string;
	}

	let { brandId, class: className = 'w-full h-auto' }: Props = $props();
	const uid = $props.id();
</script>

<svg
	viewBox="0 0 220 96"
	class="{className} select-none"
	role="img"
	aria-label="{brandId} brand emblem"
>
	<defs>
		<linearGradient id="brand-bg-delonghi-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#0b2545" />
			<stop offset="60%" stop-color="#133b6e" />
			<stop offset="100%" stop-color="#1d4ed8" />
		</linearGradient>
		<linearGradient id="brand-bg-philips-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#083d77" />
			<stop offset="55%" stop-color="#0369a1" />
			<stop offset="100%" stop-color="#0ea5e9" />
		</linearGradient>
		<linearGradient id="brand-bg-jura-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#0f172a" />
			<stop offset="65%" stop-color="#1e293b" />
			<stop offset="100%" stop-color="#334155" />
		</linearGradient>
		<linearGradient id="brand-bg-siemens-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#0f2933" />
			<stop offset="60%" stop-color="#115e59" />
			<stop offset="100%" stop-color="#0d9488" />
		</linearGradient>
		<linearGradient id="brand-bg-universal-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color="#3b1d12" />
			<stop offset="60%" stop-color="#7c2d12" />
			<stop offset="100%" stop-color="#c2410c" />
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
			HOT &amp; COOL CARAFES
		</text>
	{:else if brandId === 'philips'}
		<rect width="220" height="96" rx="14" fill="url(#brand-bg-philips-{uid})" />
		<rect width="220" height="46" rx="14" fill="url(#brand-gloss-{uid})" />
		<!-- Subtle LatteGo Carafe Accent -->
		<g opacity="0.22" transform="translate(172, 20)" fill="#f8fafc">
			<path d="M4 12 h22 v34 a8 8 0 0 1 -8 8 H12 a8 8 0 0 1 -8 -8 Z" />
			<rect x="2" y="4" width="26" height="10" rx="4" fill="#bae6fd" />
		</g>
		<text
			x="20"
			y="48"
			fill="#f8fafc"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="900"
			font-size="24"
			letter-spacing="2.4"
		>
			PHILIPS
		</text>
		<text
			x="20"
			y="65"
			fill="#bae6fd"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="700"
			font-size="11.5"
			letter-spacing="2.2"
		>
			SAECO · LATTEGO
		</text>
		<text x="20" y="82" fill="#e0f2fe" font-size="9" font-weight="600" letter-spacing="1">
			12-STEP CERAMIC GRINDER
		</text>
	{:else if brandId === 'jura'}
		<rect width="220" height="96" rx="14" fill="url(#brand-bg-jura-{uid})" />
		<rect width="220" height="46" rx="14" fill="url(#brand-gloss-{uid})" />
		<!-- Swiss Red Precision Bar -->
		<rect x="20" y="22" width="28" height="3.5" rx="1.75" fill="#ef4444" />
		<!-- Subtle Intake Hose Accent -->
		<g opacity="0.24" transform="translate(168, 22)" fill="none" stroke="#f8fafc" stroke-width="3">
			<path d="M12 44 V18 C12 6, 28 4, 38 10" stroke-linecap="round" />
			<rect x="2" y="24" width="20" height="28" rx="4" fill="#f8fafc" fill-opacity="0.3" stroke-width="1.5" />
		</g>
		<text
			x="20"
			y="58"
			fill="#f8fafc"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="800"
			font-size="29"
			letter-spacing="5"
		>
			JURA
		</text>
		<text x="20" y="79" fill="#cbd5e1" font-size="9.5" font-weight="700" letter-spacing="1.4">
			SWISS · FINE FOAM HOSE
		</text>
	{:else if brandId === 'siemens-bosch'}
		<rect width="220" height="96" rx="14" fill="url(#brand-bg-siemens-{uid})" />
		<rect width="220" height="46" rx="14" fill="url(#brand-gloss-{uid})" />
		<!-- Subtle Hose Accent -->
		<g opacity="0.22" transform="translate(172, 22)" fill="none" stroke="#ccfbf1" stroke-width="3">
			<path d="M10 46 V16 C10 6, 26 6, 36 12" stroke-linecap="round" />
			<rect x="0" y="22" width="20" height="30" rx="4" fill="#ccfbf1" fill-opacity="0.25" stroke-width="1.5" />
		</g>
		<text
			x="20"
			y="46"
			fill="#f8fafc"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="900"
			font-size="21"
			letter-spacing="2.2"
		>
			SIEMENS
		</text>
		<text
			x="20"
			y="65"
			fill="#99f6e4"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="800"
			font-size="14"
			letter-spacing="2.6"
		>
			BOSCH
		</text>
		<text x="20" y="82" fill="#ccfbf1" font-size="9" font-weight="600" letter-spacing="1.2">
			EQ SERIES · VEROCAFE
		</text>
	{:else if brandId === 'universal-tube'}
		<rect width="220" height="96" rx="14" fill="url(#brand-bg-universal-{uid})" />
		<rect width="220" height="46" rx="14" fill="url(#brand-gloss-{uid})" />
		<!-- Subtle Milk Carton & Straw Accent -->
		<g opacity="0.24" transform="translate(168, 18)" fill="none" stroke="#ffedd5" stroke-width="2.2">
			<path d="M18 14 C18 2, 32 0, 42 6" stroke-linecap="round" />
			<path d="M4 22 L14 10 L26 10 L32 22 V54 H4 Z" fill="#ffedd5" fill-opacity="0.25" />
		</g>
		<text
			x="20"
			y="45"
			fill="#fff7ed"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="800"
			font-size="18"
			letter-spacing="1.2"
		>
			MELITTA
		</text>
		<text
			x="20"
			y="64"
			fill="#fed7aa"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="700"
			font-size="12.5"
			letter-spacing="1.6"
		>
			NIVONA · KRUPS
		</text>
		<text x="20" y="82" fill="#ffedd5" font-size="9" font-weight="600" letter-spacing="1">
			SILICONE MILK TUBE
		</text>
	{:else}
		<!-- Custom / Blueprint -->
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
		<!-- Sliders Icon Accent -->
		<g opacity="0.3" transform="translate(168, 26)" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round">
			<line x1="0" y1="8" x2="34" y2="8" />
			<circle cx="22" cy="8" r="4" fill="#f8fafc" />
			<line x1="0" y1="22" x2="34" y2="22" />
			<circle cx="11" cy="22" r="4" fill="#f8fafc" />
			<line x1="0" y1="36" x2="34" y2="36" />
			<circle cx="26" cy="36" r="4" fill="#f8fafc" />
		</g>
		<text
			x="20"
			y="52"
			fill="#f8fafc"
			font-family="system-ui, -apple-system, sans-serif"
			font-weight="800"
			font-size="22"
			letter-spacing="1.4"
		>
			CUSTOM
		</text>
		<text x="20" y="74" fill="#bae6fd" font-size="9.5" font-weight="700" letter-spacing="1.2">
			ANY BRAND OR MODEL
		</text>
	{/if}
</svg>
