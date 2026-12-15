<script lang="ts">
	import { appStore } from '$lib/stores/appState.svelte';
	import type { DrinkRecipe, DrinkSize } from '$lib/types/domain';
	import {
		DRINK_SIZE_SCALES,
		getDrinkVisualSpec,
		getOuterOutlineSizes,
		type DrinkVesselType
	} from '$lib/utils/drinkVisual';

	interface Props {
		drink: Pick<DrinkRecipe, 'id' | 'name' | 'carafe' | 'frothLevel' | 'iceGrams'>;
		size: DrinkSize;
		showSizeTags?: boolean;
		class?: string;
	}

	let {
		drink,
		size,
		showSizeTags = true,
		class: className = 'w-20 h-20'
	}: Props = $props();

	const uid = $props.id();
	const isDark = $derived(appStore.state.settings.themeMode === 'dark');
	const spec = $derived(getDrinkVisualSpec(drink));
	const outerSizes = $derived(getOuterOutlineSizes(size));
	const activeScale = $derived(DRINK_SIZE_SCALES[size]);

	// Anchor point at bottom-center of vessel (gives room on right for cup handles)
	const ANCHOR_X = 50;
	const ANCHOR_Y = 94;

	interface VesselGeometry {
		bodyPath: string;
		handlePath?: string;
		/** Interior liquid top/bottom y coordinates in XL (scale 1.0) space */
		fillTopY: number;
		fillBottomY: number;
		rimY: number;
		rimRightX: number;
		hasSaucer?: boolean;
		hasFacets?: boolean;
	}

	const VESSEL_GEOMETRY: Record<DrinkVesselType, VesselGeometry> = {
		'cappuccino-cup': {
			bodyPath: 'M 20 34 H 80 C 80 72, 68 94, 50 94 C 32 94, 20 72, 20 34 Z',
			handlePath: 'M 79 44 C 95 44, 95 70, 75 72',
			fillTopY: 37,
			fillBottomY: 94,
			rimY: 34,
			rimRightX: 80,
			hasSaucer: true
		},
		'latte-glass': {
			bodyPath: 'M 27 16 H 73 L 64 94 H 36 Z',
			fillTopY: 20,
			fillBottomY: 94,
			rimY: 16,
			rimRightX: 73
		},
		'flat-white-cup': {
			bodyPath: 'M 23 39 H 77 C 77 74, 67 94, 50 94 C 33 94, 23 74, 23 39 Z',
			handlePath: 'M 76 49 C 90 49, 90 71, 73 73',
			fillTopY: 42,
			fillBottomY: 94,
			rimY: 39,
			rimRightX: 77,
			hasSaucer: true
		},
		'cortado-glass': {
			bodyPath: 'M 28 36 H 72 L 66 94 H 34 Z',
			fillTopY: 40,
			fillBottomY: 94,
			rimY: 36,
			rimRightX: 72,
			hasFacets: true
		},
		demitasse: {
			bodyPath: 'M 29 45 H 71 C 71 76, 63 94, 50 94 C 37 94, 29 76, 29 45 Z',
			handlePath: 'M 70 53 C 84 53, 84 71, 68 73',
			fillTopY: 48,
			fillBottomY: 94,
			rimY: 45,
			rimRightX: 71,
			hasSaucer: true
		},
		mug: {
			bodyPath: 'M 24 24 H 76 V 84 A 10 10 0 0 1 66 94 H 34 A 10 10 0 0 1 24 84 Z',
			handlePath: 'M 76 38 H 85 A 9 9 0 0 1 94 47 V 61 A 9 9 0 0 1 85 70 H 76',
			fillTopY: 28,
			fillBottomY: 94,
			rimY: 24,
			rimRightX: 76
		},
		'iced-glass': {
			bodyPath: 'M 26 16 H 74 L 67 94 H 33 Z',
			fillTopY: 21,
			fillBottomY: 94,
			rimY: 16,
			rimRightX: 74
		}
	};

	const geom = $derived(VESSEL_GEOMETRY[spec.vessel]);

	// Compute vertical liquid layer bands inside [geom.fillTopY, geom.fillBottomY]
	const layers = $derived.by(() => {
		const top = geom.fillTopY;
		const totalH = geom.fillBottomY - top;
		const foamH = Math.max(0, totalH * spec.foamRatio);
		const espressoH = Math.max(0, totalH * spec.espressoRatio);
		const milkH = Math.max(0, totalH - foamH - espressoH);

		if (spec.layerStyle === 'milk-only') {
			return {
				foamY: top,
				foamH,
				band1: { y: top + foamH, h: totalH - foamH, fill: `url(#milk-${uid})` },
				band2: null,
				band3: null
			};
		}

		if (spec.layerStyle === 'macchiato') {
			// Iconic 3-layer Latte Macchiato: Foam (top) -> Espresso heart (middle) -> Warm Milk (bottom)
			return {
				foamY: top,
				foamH,
				band1: { y: top + foamH, h: espressoH, fill: `url(#esp-${uid})` },
				band2: { y: top + foamH + espressoH, h: milkH, fill: `url(#milk-${uid})` },
				band3: null
			};
		}

		if (spec.layerStyle === 'blended') {
			// Creamy blended café latte / cappuccino mix: Foam (top) -> Creamy Latte Blend -> Subtle Espresso base
			const blendH = milkH + espressoH * 0.65;
			const baseH = espressoH * 0.35;
			return {
				foamY: top,
				foamH,
				band1: { y: top + foamH, h: blendH, fill: `url(#blend-${uid})` },
				band2: { y: top + foamH + blendH, h: baseH, fill: `url(#esp-${uid})` },
				band3: null
			};
		}

		if (spec.layerStyle === 'espresso-macchiato') {
			// Rich espresso body with a golden crema line and dense white foam dollop on top
			const cremaH = Math.max(3, totalH * 0.08);
			return {
				foamY: top,
				foamH,
				band1: { y: top + foamH, h: cremaH, fill: '#b45309' },
				band2: { y: top + foamH + cremaH, h: totalH - foamH - cremaH, fill: `url(#esp-${uid})` },
				band3: null
			};
		}

		// Classic: Foam (top) -> Steamed Milk (middle) -> Rich Espresso (bottom)
		return {
			foamY: top,
			foamH,
			band1: { y: top + foamH, h: milkH, fill: `url(#milk-${uid})` },
			band2: { y: top + foamH + milkH, h: espressoH, fill: `url(#esp-${uid})` },
			band3: null
		};
	});

	function scaleTransform(s: number): string {
		return `translate(${ANCHOR_X} ${ANCHOR_Y}) scale(${s}) translate(${-ANCHOR_X} ${-ANCHOR_Y})`;
	}

	function scaledRimPoint(s: number): { x: number; y: number } {
		return {
			x: ANCHOR_X + (geom.rimRightX - ANCHOR_X) * s,
			y: ANCHOR_Y + (geom.rimY - ANCHOR_Y) * s
		};
	}

	const outlineColor = $derived(
		spec.isIced
			? isDark
				? '#38bdf8'
				: '#0284c7'
			: isDark
				? '#94a3b8'
				: '#64748b'
	);

	const vesselStroke = $derived(
		spec.isIced
			? isDark
				? '#7dd3fc'
				: '#0284c7'
			: isDark
				? '#cbd5e1'
				: '#334155'
	);
</script>

<svg
	viewBox="0 0 112 104"
	class="{className} select-none overflow-visible"
	role="img"
	aria-label="{drink.name} — Size {size}"
>
	<defs>
		<clipPath id="vessel-clip-{uid}">
			<path d={geom.bodyPath} />
		</clipPath>

		<!-- Rich Espresso Gradient -->
		<linearGradient id="esp-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#6b3410" />
			<stop offset="100%" stop-color="#2c1306" />
		</linearGradient>

		<!-- Creamy Steamed / Cold Milk Gradient -->
		<linearGradient id="milk-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color={spec.isIced ? '#f0f9ff' : '#fffbeb'} />
			<stop offset="100%" stop-color={spec.isIced ? '#bae6fd' : '#f5d9a6'} />
		</linearGradient>

		<!-- Blended Latte / Cappuccino Mix Gradient -->
		<linearGradient id="blend-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color={spec.isIced ? '#e0c3a2' : '#ddb484'} />
			<stop offset="100%" stop-color="#9a6437" />
		</linearGradient>

		<!-- Microfoam / Pillowy Foam Gradient -->
		<linearGradient id="foam-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#ffffff" />
			<stop offset="100%" stop-color={spec.isIced ? '#e0f2fe' : '#fef3c7'} />
		</linearGradient>

		<!-- Subtle Glass / Ceramic Reflection Highlight -->
		<linearGradient id="shine-{uid}" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0%" stop-color="#ffffff" stop-opacity="0.34" />
			<stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
		</linearGradient>
	</defs>

	<!-- Baseline Shadow / Saucer Hint -->
	<ellipse
		cx={ANCHOR_X}
		cy={ANCHOR_Y + 3.5}
		rx={geom.hasSaucer ? 30 * activeScale + 8 : 26 * activeScale + 4}
		ry="3.2"
		fill={isDark ? '#000000' : '#475569'}
		fill-opacity={isDark ? '0.35' : '0.14'}
	/>

	<!-- 1. DOTTED OUTLINES FOR ALL SIZES STRICTLY ABOVE THE SELECTED SIZE -->
	{#each outerSizes as outerSz, i (outerSz)}
		{@const s = DRINK_SIZE_SCALES[outerSz]}
		{@const pt = scaledRimPoint(s)}
		{@const opacity = i === outerSizes.length - 1 ? 0.62 : i === outerSizes.length - 2 ? 0.44 : 0.3}
		<g opacity={opacity}>
			<g transform={scaleTransform(s)}>
				{#if geom.handlePath}
					<path
						d={geom.handlePath}
						fill="none"
						stroke={outlineColor}
						stroke-width="1.35"
						stroke-dasharray="2.5 2.5"
						stroke-linecap="round"
						vector-effect="non-scaling-stroke"
					/>
				{/if}
				<path
					d={geom.bodyPath}
					fill="none"
					stroke={outlineColor}
					stroke-width="1.4"
					stroke-dasharray="3 3"
					stroke-linejoin="round"
					vector-effect="non-scaling-stroke"
				/>
			</g>
			{#if showSizeTags}
				<text
					x={Math.min(108, pt.x + 4)}
					y={Math.max(10, pt.y + 3)}
					font-size="7.5"
					font-weight="700"
					fill={outlineColor}
					font-family="system-ui, -apple-system, sans-serif"
				>
					{outerSz}
				</text>
			{/if}
		</g>
	{/each}

	<!-- 2. ACTIVE FILLED DRINK VESSEL (SMOOTHLY SCALED TO SELECTED SIZE) -->
	<g
		class="drink-active-cup"
		style="transform: scale({activeScale}); transform-origin: {ANCHOR_X}px {ANCHOR_Y}px;"
	>
		<!-- Handle behind/beside body -->
		{#if geom.handlePath}
			<path
				d={geom.handlePath}
				fill="none"
				stroke={vesselStroke}
				stroke-width="4.5"
				stroke-linecap="round"
				stroke-linejoin="round"
			/>
			<path
				d={geom.handlePath}
				fill="none"
				stroke={isDark ? '#1e293b' : '#f8fafc'}
				stroke-width="1.8"
				stroke-linecap="round"
				stroke-linejoin="round"
				opacity="0.7"
			/>
		{/if}

		<!-- Empty upper vessel tint -->
		<path
			d={geom.bodyPath}
			fill={spec.isIced
				? isDark
					? '#0c4a6e'
					: '#e0f2fe'
				: isDark
					? '#1e293b'
					: '#f8fafc'}
			fill-opacity={spec.isIced ? '0.35' : '0.85'}
		/>

		<!-- Clipped Beverage Layers Inside Vessel -->
		<g clip-path="url(#vessel-clip-{uid})">
			<!-- Lower band -->
			{#if layers.band2}
				<rect x="14" y={layers.band2.y} width="72" height={layers.band2.h + 2} fill={layers.band2.fill} />
			{/if}

			<!-- Main middle/upper liquid band -->
			<rect x="14" y={layers.band1.y} width="72" height={layers.band1.h + 1} fill={layers.band1.fill} />

			<!-- Floating translucent ice cubes for Iced drinks -->
			{#if spec.isIced}
				<g opacity="0.72">
					<rect
						x="34"
						y={geom.fillTopY + layers.foamH + 4}
						width="12"
						height="11"
						rx="2.5"
						transform="rotate(-12 40 {geom.fillTopY + layers.foamH + 9})"
						fill="#ffffff"
						fill-opacity="0.55"
						stroke="#e0f2fe"
						stroke-width="1.1"
					/>
					<rect
						x="52"
						y={geom.fillTopY + layers.foamH + 9}
						width="12"
						height="11"
						rx="2.5"
						transform="rotate(14 58 {geom.fillTopY + layers.foamH + 14})"
						fill="#ffffff"
						fill-opacity="0.48"
						stroke="#e0f2fe"
						stroke-width="1.1"
					/>
					<rect
						x="42"
						y={geom.fillTopY + layers.foamH + 22}
						width="11"
						height="10"
						rx="2.5"
						transform="rotate(-7 47 {geom.fillTopY + layers.foamH + 27})"
						fill="#ffffff"
						fill-opacity="0.35"
						stroke="#bae6fd"
						stroke-width="1"
					/>
				</g>
			{/if}

			<!-- Foam Cap -->
			{#if layers.foamH > 0}
				<rect x="14" y={layers.foamY} width="72" height={layers.foamH + 1} fill="url(#foam-{uid})" />
				<!-- Subtle crema / foam swirl highlight -->
				{#if spec.layerStyle !== 'milk-only'}
					<ellipse
						cx={ANCHOR_X}
						cy={layers.foamY + Math.min(5, layers.foamH * 0.4)}
						rx="15"
						ry="2.2"
						fill={spec.isIced ? '#bae6fd' : '#d97706'}
						fill-opacity="0.22"
					/>
				{/if}
			{/if}

			<!-- Cortado Glass Vertical Facets -->
			{#if geom.hasFacets}
				<line x1="40" y1="38" x2="43" y2="94" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.2" />
				<line x1="60" y1="38" x2="57" y2="94" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.2" />
			{/if}

			<!-- Vertical Specular Glass / Ceramic Shine -->
			<rect x="26" y={geom.rimY} width="10" height={geom.fillBottomY - geom.rimY} fill="url(#shine-{uid})" />
		</g>

		<!-- Crisp Outer Vessel Contour -->
		<path
			d={geom.bodyPath}
			fill="none"
			stroke={vesselStroke}
			stroke-width="2"
			stroke-linejoin="round"
			vector-effect="non-scaling-stroke"
		/>

		<!-- Rim Gloss Line -->
		<line
			x1={geom.rimRightX === 80 ? 24 : 30}
			y1={geom.rimY}
			x2={geom.rimRightX - 4}
			y2={geom.rimY}
			stroke="#ffffff"
			stroke-opacity={isDark ? '0.45' : '0.75'}
			stroke-width="1.4"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
		/>

		<!-- Saucer Rim Accent for Ceramic Cups -->
		{#if geom.hasSaucer}
			<line
				x1="28"
				y1={ANCHOR_Y + 1.5}
				x2="72"
				y2={ANCHOR_Y + 1.5}
				stroke={vesselStroke}
				stroke-width="2"
				stroke-linecap="round"
				opacity="0.7"
				vector-effect="non-scaling-stroke"
			/>
		{/if}
	</g>
</svg>

<style>
	.drink-active-cup {
		transition: transform 240ms cubic-bezier(0.16, 1, 0.3, 1);
	}

	@media (prefers-reduced-motion: reduce) {
		.drink-active-cup {
			transition: none;
		}
	}
</style>
