<script lang="ts">
	import {
		AlertTriangle,
		CheckCircle2,
		Droplets,
		ExternalLink,
		Flame,
		Info,
		Layers,
		Milk,
		Scale,
		Snowflake,
		Sparkles,
		X
	} from 'lucide-svelte';
	import PourReportCard from '$lib/components/PourReportCard.svelte';
	import { appStore } from '$lib/stores/appState.svelte';
	import { FROTH_DIAL_CODES, type DrinkSize, type VolumeUnit } from '$lib/types/domain';
	import {
		carafeLineToMl,
		describeNotchGuidance,
		formatCarafeLineLabel,
		formatLineAmount,
		getSortedNotches,
		mlToPourLine,
		type CarafePlan
	} from '$lib/utils/carafe';
	import { formatVolume } from '$lib/utils/units';

	interface Props {
		plan: CarafePlan;
		unit: VolumeUnit;
		compact?: boolean;
	}

	let { plan, unit, compact = false }: Props = $props();

	let justVerified = $state<{
		drinkName: string;
		size: DrinkSize;
		summary: string;
		shareUrl?: string;
	} | null>(null);

	const machine = $derived(appStore.state.machine);
	const isDualCarafe = $derived(machine.milkSystem === 'dual-carafe');
	const isIntakeTube = $derived(machine.milkSystem === 'intake-tube');
	const directFromCarton = $derived(isIntakeTube && machine.directFromCarton);
	const isHot = $derived(plan.carafe.id === 'hot');
	const isDark = $derived(appStore.state.settings.themeMode === 'dark');
	const displayMode = $derived(appStore.state.settings.displayMode);
	const sortedNotches = $derived(getSortedNotches(plan.carafe));
	const hasNotches = $derived(!isIntakeTube && sortedNotches.length > 0);
	const useLines = $derived(displayMode === 'lines' && hasNotches);

	const maxColor = $derived(
		plan.status === 'overflow'
			? isDark
				? 'var(--color-error-400)'
				: 'var(--color-error-600)'
			: isDark
				? 'var(--color-surface-100)'
				: 'var(--color-surface-900)'
	);
	const pointerColor = $derived(
		isHot
			? isDark
				? 'var(--color-primary-400)'
				: 'var(--color-primary-600)'
			: isDark
				? 'var(--color-secondary-400)'
				: 'var(--color-secondary-600)'
	);
	const guidance = $derived(
		plan.status === 'unverified'
			? plan.singleUnverifiedTarget
				? `Unverified size: fill to MAX so you don't run short, then tap where it finishes below to unlock exact lines.`
				: `Includes an unverified drink size. Fill to MAX so you don't run short, or queue it solo once to measure it.`
			: describeNotchGuidance(plan.targetMl, plan.carafe, unit, directFromCarton)
	);
	const lineLabel = $derived(
		plan.status === 'unverified' ? 'MAX' : formatCarafeLineLabel(plan.targetMl, plan.carafe)
	);
	const targetLineNum = $derived(mlToPourLine(plan.targetMl, plan.carafe));
	const displayTargetMl = $derived(
		plan.targetMl <= 0
			? 0
			: plan.status === 'unverified'
				? plan.carafe.maxMl
				: !hasNotches || plan.status === 'overflow'
					? plan.targetMl
					: Math.min(plan.carafe.maxMl, carafeLineToMl(targetLineNum, plan.carafe))
	);
	const pointerLabel = $derived(
		plan.status === 'unverified'
			? 'MAX'
			: useLines
				? lineLabel
				: formatVolume(plan.targetMl, unit)
	);
	const requiredDials = $derived.by(() => {
		const order = ['MIN', 'MED', 'MAX'] as const;
		const set = new Set(plan.items.map((it) => FROTH_DIAL_CODES[it.drink.frothLevel]));
		return order.filter((code) => set.has(code));
	});

	// Photo-faithful carafe SVG geometry:
	const CHAMBER_TOP = 106;
	const MAX_Y = 132;
	const CHAMBER_BOTTOM = 274;
	const FILL_SPAN = CHAMBER_BOTTOM - MAX_Y; // 142px from bottom to MAX line
	const CHAMBER_CLIP_BOTTOM = 278;

	function mlToY(ml: number): number {
		const ratio = Math.max(0, Math.min(1.12, ml / Math.max(1, plan.carafe.maxMl)));
		return Math.max(CHAMBER_TOP + 4, CHAMBER_BOTTOM - ratio * FILL_SPAN);
	}

	const liquidTopY = $derived(mlToY(displayTargetMl));
	const rawTopY = $derived(mlToY(plan.rawMl));
	const liquidHeight = $derived(Math.max(0, CHAMBER_CLIP_BOTTOM - liquidTopY));
	const bufferHeight = $derived(Math.max(0, rawTopY - liquidTopY));

	// Jug ticks for ml-only containers (Intake Tube Jug or notchless single carafe)
	const jugMlMarks = $derived.by(() => {
		const max = Math.max(100, plan.carafe.maxMl);
		return [0.25, 0.5, 0.75].map((frac) => Math.round((max * frac) / 10) * 10);
	});

	// Carton draw level visual (smooth fill proportional to 1000 ml standard carton)
	const cartonDrawRatio = $derived(
		plan.targetMl <= 0 ? 0 : Math.min(0.88, Math.max(0.16, plan.targetMl / 1000))
	);
	const cartonLiquidTopY = $derived(270 - cartonDrawRatio * 144);
	const cartonLiquidHeight = $derived(Math.max(0, 274 - cartonLiquidTopY));

	// Build stacked segment rects from bottom upward
	const stackedSegments = $derived.by(() => {
		const maxMl = Math.max(1, plan.carafe.maxMl);
		let cursorMl = 0;
		return plan.segments.map((seg, idx) => {
			const startMl = cursorMl;
			const endMl = Math.min(maxMl * 1.12, cursorMl + seg.ml);
			cursorMl = endMl;
			const yBottom = idx === 0 ? CHAMBER_CLIP_BOTTOM : mlToY(startMl);
			const yTop = mlToY(endMl);
			return {
				...seg,
				y: yTop,
				height: Math.max(0, yBottom - yTop)
			};
		});
	});

	const segmentShades = [0, 0.1, 0.18, 0.06];
</script>

<div
	class="card border bg-surface-100-900/80 p-4 sm:p-5 {plan.status === 'overflow'
		? 'border-error-500/70'
		: isHot
			? 'border-primary-500/35'
			: 'border-secondary-500/40'}"
>
	<!-- Header -->
	<div class="flex items-start justify-between gap-2 mb-3">
		<div class="flex items-center gap-2.5 min-w-0">
			<div
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl {isHot
					? 'preset-tonal-primary'
					: 'preset-tonal-secondary'}"
			>
				{#if isIntakeTube}
					<Milk class="h-4.5 w-4.5" />
				{:else if isHot}
					<Flame class="h-4.5 w-4.5" />
				{:else}
					<Snowflake class="h-4.5 w-4.5" />
				{/if}
			</div>
			<div class="min-w-0">
				<div class="flex items-center gap-2 flex-wrap">
					<h3 class="font-bold text-sm sm:text-base leading-tight truncate">
						{isIntakeTube
							? directFromCarton
								? 'Direct from Carton'
								: plan.carafe.name
							: plan.carafe.name}
					</h3>
					<span
						class="badge text-[10px] font-semibold uppercase tracking-wider {isHot
							? 'preset-filled-surface-800-200'
							: 'preset-outlined-secondary-500 text-secondary-700-300'}"
					>
						{isIntakeTube ? 'Intake Tube' : plan.carafe.lidLabel}
					</span>
				</div>
				<p class="text-xs text-surface-600-400">
					{#if directFromCarton}
						No jug limit · {plan.drinkCount}
						{plan.drinkCount === 1 ? 'drink' : 'drinks'} queued
					{:else}
						MAX {formatVolume(plan.carafe.maxMl, unit)} · {plan.drinkCount}
						{plan.drinkCount === 1 ? 'drink' : 'drinks'} queued
					{/if}
				</p>
			</div>
		</div>

		{#if plan.status === 'optimal'}
			<span class="badge preset-tonal-success text-xs font-semibold gap-1 shrink-0">
				<CheckCircle2 class="h-3.5 w-3.5" />
				Ready
			</span>
		{:else if plan.status === 'unverified'}
			<span class="badge preset-tonal-warning text-xs font-semibold gap-1 shrink-0">
				<Sparkles class="h-3.5 w-3.5" />
				Fill to MAX
			</span>
		{:else if plan.status === 'below-min'}
			<span class="badge preset-tonal-warning text-xs font-semibold gap-1 shrink-0">
				<Info class="h-3.5 w-3.5" />
				Low Fill
			</span>
		{:else if plan.status === 'overflow'}
			<span class="badge preset-filled-error-500 text-xs font-semibold gap-1 shrink-0">
				<AlertTriangle class="h-3.5 w-3.5" />
				Overflow
			</span>
		{:else}
			<span class="badge preset-tonal-surface text-xs shrink-0">Empty</span>
		{/if}
	</div>

	<!-- Intake Tube Mode Switcher (Milk Jug vs Direct from Carton) -->
	{#if isIntakeTube}
		<div class="mb-3 grid grid-cols-2 gap-1.5 rounded-xl bg-surface-200-800/60 p-1">
			<button
				type="button"
				class="btn btn-sm py-1 text-xs font-semibold rounded-lg transition-colors {!directFromCarton
					? 'preset-filled-primary-500'
					: 'text-surface-700-300 hover:bg-surface-300-700/40'}"
				onclick={() => appStore.setDirectFromCarton(false)}
			>
				<Droplets class="h-3.5 w-3.5" />
				<span>Milk Jug ({formatVolume(plan.carafe.maxMl, unit)})</span>
			</button>
			<button
				type="button"
				class="btn btn-sm py-1 text-xs font-semibold rounded-lg transition-colors {directFromCarton
					? 'preset-filled-primary-500'
					: 'text-surface-700-300 hover:bg-surface-300-700/40'}"
				onclick={() => appStore.setDirectFromCarton(true)}
			>
				<Milk class="h-3.5 w-3.5" />
				<span>From Carton</span>
			</button>
		</div>
	{/if}

	<!-- SVG Vessel + Readout Grid -->
	<div class="grid grid-cols-12 gap-3.5 items-center">
		<!-- Animated SVG Container -->
		<div class="{compact ? 'col-span-5' : 'col-span-5'} flex justify-center">
			{#if isIntakeTube && directFromCarton}
				<!-- Direct-from-Carton + Silicone Intake Hose SVG -->
				<svg
					viewBox="0 0 210 296"
					class="w-full max-w-[172px] h-auto select-none"
					role="img"
					aria-label="Direct milk carton with intake tube estimating {formatVolume(plan.targetMl, unit)}"
				>
					<defs>
						<clipPath id="carton-body-clip">
							<path d="M40 112 h96 v150 a12 12 0 0 1 -12 12 H52 a12 12 0 0 1 -12 -12 Z" />
						</clipPath>
						<linearGradient id="carton-liquid-grad" x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" style="stop-color: var(--color-primary-300);" />
							<stop offset="100%" style="stop-color: var(--color-primary-500);" />
						</linearGradient>
					</defs>

					<!-- Curved Silicone Milk Intake Hose arcing out of carton to espresso machine -->
					<path
						d="M114 96 C114 42, 160 28, 194 42"
						fill="none"
						style="stroke: {isDark ? 'var(--color-surface-300)' : 'var(--color-surface-600)'};"
						stroke-width="8"
						stroke-linecap="round"
					/>
					<path
						d="M114 96 C114 42, 160 28, 194 42"
						fill="none"
						style="stroke: {isDark ? 'var(--color-surface-100)' : 'var(--color-surface-50)'}; stroke-opacity: 0.7;"
						stroke-width="4"
						stroke-linecap="round"
					/>
					<!-- Machine-side stainless ferrule -->
					<rect
						x="186"
						y="35"
						width="14"
						height="14"
						rx="3"
						transform="rotate(20 193 42)"
						style="fill: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'}; stroke: {isDark ? 'var(--color-surface-300)' : 'var(--color-surface-700)'};"
						stroke-width="1.2"
					/>

					<!-- Gable-Top Carton Roof -->
					<rect
						x="52"
						y="48"
						width="72"
						height="14"
						rx="3"
						style="fill: {isDark ? 'var(--color-surface-800)' : 'var(--color-surface-200)'}; stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="1.8"
					/>
					<path
						d="M52 62 L124 62 L138 112 L38 112 Z"
						style="fill: {isDark ? 'var(--color-surface-800)' : 'var(--color-surface-100)'}; stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="1.8"
						stroke-linejoin="round"
					/>
					<!-- Carton Cap Opening -->
					<ellipse
						cx="114"
						cy="96"
						rx="10"
						ry="5"
						style="fill: {isDark ? 'var(--color-surface-700)' : 'var(--color-surface-300)'}; stroke: {isDark ? 'var(--color-surface-400)' : 'var(--color-surface-500)'};"
						stroke-width="1.4"
					/>

					<!-- Carton Body Shell -->
					<path
						d="M38 112 h100 v150 a14 14 0 0 1 -14 14 H52 a14 14 0 0 1 -14 -14 Z"
						style="fill: {isDark ? 'var(--color-surface-800)' : 'var(--color-surface-100)'}; stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="2"
					/>

					<!-- Clipped Milk Draw Level Inside Carton -->
					<g clip-path="url(#carton-body-clip)">
						{#if plan.targetMl > 0}
							<rect
								x="40"
								y={cartonLiquidTopY}
								width="96"
								height={cartonLiquidHeight}
								fill="url(#carton-liquid-grad)"
								fill-opacity="0.88"
								class="transition-all duration-500 ease-out"
							/>
							<ellipse
								cx="88"
								cy={cartonLiquidTopY}
								rx="48"
								ry="2"
								class="transition-all duration-500 ease-out"
								style="fill: var(--color-primary-100); fill-opacity: 0.7;"
							/>
						{/if}
						<!-- Internal submerged silicone straw -->
						<rect
							x="110"
							y="112"
							width="7"
							height="154"
							rx="3"
							style="fill: var(--color-surface-100); fill-opacity: {isDark ? 0.3 : 0.55}; stroke: var(--color-surface-400); stroke-opacity: 0.45;"
							stroke-width="1"
						/>
					</g>

					<!-- Carton Label Pill -->
					<rect
						x="52"
						y="148"
						width="72"
						height="50"
						rx="10"
						style="fill: {isDark ? 'var(--color-surface-950)' : 'var(--color-surface-50)'}; fill-opacity: 0.9; stroke: {isDark ? 'var(--color-surface-700)' : 'var(--color-surface-300)'};"
						stroke-width="1.2"
					/>
					<text
						x="88"
						y="167"
						text-anchor="middle"
						font-size="9"
						font-weight="800"
						letter-spacing="1.2"
						style="fill: {isDark ? 'var(--color-primary-400)' : 'var(--color-primary-600)'};"
					>
						MILK CARTON
					</text>
					<text
						x="88"
						y="186"
						text-anchor="middle"
						font-size="13"
						font-weight="800"
						class="tabular-nums"
						style="fill: {isDark ? 'var(--color-surface-50)' : 'var(--color-surface-950)'};"
					>
						{plan.targetMl > 0 ? formatVolume(plan.targetMl, unit) : 'READY'}
					</text>

					<!-- Base Rim -->
					<path
						d="M50 278 h76"
						style="stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="3"
						stroke-linecap="round"
					/>
				</svg>
			{:else if isIntakeTube}
				<!-- Milk Pitcher / Jug + Curved Silicone Intake Hose SVG -->
				<svg
					viewBox="0 0 210 296"
					class="w-full max-w-[172px] h-auto select-none"
					role="img"
					aria-label="{plan.carafe.name} milk jug gauge at {formatVolume(plan.targetMl, unit)}"
				>
					<defs>
						<clipPath id="jug-chamber-{plan.carafe.id}">
							<path
								d="M42 104 h96 v156 a16 16 0 0 1 -16 16 H58 a16 16 0 0 1 -16 -16 Z"
							/>
						</clipPath>
						<linearGradient id="jug-liquid-{plan.carafe.id}" x1="0" y1="0" x2="0" y2="1">
							<stop
								offset="0%"
								style="stop-color: {plan.status === 'overflow'
									? 'var(--color-error-400)'
									: 'var(--color-primary-300)'};"
							/>
							<stop
								offset="100%"
								style="stop-color: {plan.status === 'overflow'
									? 'var(--color-error-600)'
									: 'var(--color-primary-500)'};"
							/>
						</linearGradient>
					</defs>

					<!-- Pitcher Handle (Left) -->
					<path
						d="M40 124 C14 130, 14 218, 42 226"
						fill="none"
						style="stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="7"
						stroke-linecap="round"
					/>
					<path
						d="M40 124 C14 130, 14 218, 42 226"
						fill="none"
						style="stroke: {isDark ? 'var(--color-surface-800)' : 'var(--color-surface-100)'};"
						stroke-width="3"
						stroke-linecap="round"
					/>

					<!-- Curved Silicone Intake Hose dipping into pitcher and arching to machine -->
					<path
						d="M92 104 C92 44, 152 30, 192 46"
						fill="none"
						style="stroke: {isDark ? 'var(--color-surface-300)' : 'var(--color-surface-600)'};"
						stroke-width="8"
						stroke-linecap="round"
					/>
					<path
						d="M92 104 C92 44, 152 30, 192 46"
						fill="none"
						style="stroke: {isDark ? 'var(--color-surface-100)' : 'var(--color-surface-50)'}; stroke-opacity: 0.75;"
						stroke-width="4"
						stroke-linecap="round"
					/>
					<!-- Machine-side stainless ferrule -->
					<rect
						x="184"
						y="39"
						width="14"
						height="14"
						rx="3"
						transform="rotate(20 191 46)"
						style="fill: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'}; stroke: {isDark ? 'var(--color-surface-300)' : 'var(--color-surface-700)'};"
						stroke-width="1.2"
					/>

					<!-- Clear Pitcher Body Shell with Pouring Lip -->
					<path
						d="M38 100 L142 100 L150 96 L140 116 V260 a18 18 0 0 1 -18 18 H58 a18 18 0 0 1 -18 -18 V100 Z"
						style="fill: {isDark ? 'var(--color-surface-800)' : 'var(--color-surface-200)'}; fill-opacity: {isDark ? 0.35 : 0.25}; stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="2"
						stroke-linejoin="round"
					/>

					<!-- Submerged Silicone Intake Tube inside Jug -->
					<rect
						x="88"
						y="102"
						width="8"
						height="168"
						rx="3"
						style="fill: var(--color-surface-100); fill-opacity: {isDark ? 0.25 : 0.5}; stroke: var(--color-surface-400); stroke-opacity: 0.35;"
						stroke-width="1"
					/>

					<!-- Clipped Liquid Fill -->
					<g clip-path="url(#jug-chamber-{plan.carafe.id})">
						{#if plan.targetMl > 0}
							<rect
								x="42"
								y={liquidTopY}
								width="96"
								height={liquidHeight}
								fill="url(#jug-liquid-{plan.carafe.id})"
								fill-opacity="0.92"
								class="transition-all duration-500 ease-out"
							/>

							{#if stackedSegments.length > 1}
								{#each stackedSegments as seg, idx (seg.id)}
									{#if segmentShades[seg.colorIndex] > 0}
										<rect
											x="42"
											y={seg.y}
											width="96"
											height={seg.height}
											class="transition-all duration-500 ease-out"
											style="fill: var(--color-surface-950); fill-opacity: {segmentShades[seg.colorIndex]};"
										/>
									{/if}
									{#if idx < stackedSegments.length - 1 && seg.height > 10}
										<line
											x1="42"
											y1={seg.y}
											x2="138"
											y2={seg.y}
											style="stroke: var(--color-surface-50); stroke-opacity: 0.35;"
											stroke-width="1"
										/>
									{/if}
								{/each}
							{/if}

							{#if plan.bufferMl > 0 && bufferHeight > 1}
								<rect
									x="42"
									y={liquidTopY}
									width="96"
									height={bufferHeight}
									class="transition-all duration-500 ease-out"
									style="fill: var(--color-surface-50); fill-opacity: 0.16;"
								/>
								<line
									x1="44"
									y1={rawTopY}
									x2="136"
									y2={rawTopY}
									class="transition-all duration-500 ease-out"
									style="stroke: var(--color-surface-50); stroke-opacity: 0.45;"
									stroke-width="1"
									stroke-dasharray="3 3"
								/>
							{/if}

							<ellipse
								cx="90"
								cy={liquidTopY}
								rx="48"
								ry="1.8"
								class="transition-all duration-500 ease-out"
								style="fill: {plan.status === 'overflow'
									? 'var(--color-error-100)'
									: 'var(--color-primary-100)'}; fill-opacity: 0.65;"
							/>
							<line
								x1="43"
								y1={liquidTopY}
								x2="137"
								y2={liquidTopY}
								class="transition-all duration-500 ease-out"
								style="stroke: var(--color-surface-50); stroke-opacity: 0.55;"
								stroke-width="1"
							/>
						{/if}
					</g>

					<!-- Graduated ml Marks on Milk Jug (25% / 50% / 75%) -->
					{#each jugMlMarks as markMl (markMl)}
						{@const y = mlToY(markMl)}
						<g>
							<line
								x1="56"
								y1={y}
								x2="70"
								y2={y}
								style="stroke: {isDark ? 'var(--color-surface-200)' : 'var(--color-surface-700)'}; stroke-opacity: 0.8;"
								stroke-width="1.3"
								stroke-linecap="round"
							/>
							<rect
								x="72"
								y={y - 7}
								width="36"
								height="14"
								rx="4"
								style="fill: {isDark ? 'var(--color-surface-950)' : 'var(--color-surface-50)'}; fill-opacity: 0.85; stroke: {isDark ? 'var(--color-surface-700)' : 'var(--color-surface-300)'};"
								stroke-width="0.7"
							/>
							<text
								x="90"
								y={y + 3.5}
								text-anchor="middle"
								font-size="9"
								font-weight="700"
								class="tabular-nums"
								style="fill: {isDark ? 'var(--color-surface-50)' : 'var(--color-surface-950)'};"
							>
								{markMl}
							</text>
							<line
								x1="110"
								y1={y}
								x2="124"
								y2={y}
								style="stroke: {isDark ? 'var(--color-surface-200)' : 'var(--color-surface-700)'}; stroke-opacity: 0.8;"
								stroke-width="1.3"
								stroke-linecap="round"
							/>
						</g>
					{/each}

					<!-- MAX Line -->
					<g>
						<line
							x1="54"
							y1={MAX_Y}
							x2="68"
							y2={MAX_Y}
							style="stroke: {maxColor}; stroke-opacity: {plan.status === 'overflow' ? 1 : 0.85};"
							stroke-width={plan.status === 'overflow' ? 2 : 1.5}
							stroke-linecap="round"
						/>
						<rect
							x="70"
							y={MAX_Y - 7}
							width="40"
							height="14"
							rx="4"
							style="fill: {isDark ? 'var(--color-surface-950)' : 'var(--color-surface-50)'}; fill-opacity: 0.9; stroke: {plan.status === 'overflow'
								? 'var(--color-error-500)'
								: isDark
									? 'var(--color-surface-700)'
									: 'var(--color-surface-300)'};"
							stroke-width={plan.status === 'overflow' ? 1.2 : 0.8}
						/>
						<text
							x="90"
							y={MAX_Y + 3.5}
							text-anchor="middle"
							font-size="9"
							font-weight="800"
							letter-spacing="0.5"
							style="fill: {maxColor};"
						>
							MAX
						</text>
						<line
							x1="112"
							y1={MAX_Y}
							x2="126"
							y2={MAX_Y}
							style="stroke: {maxColor}; stroke-opacity: {plan.status === 'overflow' ? 1 : 0.85};"
							stroke-width={plan.status === 'overflow' ? 2 : 1.5}
							stroke-linecap="round"
						/>
					</g>

					<!-- Target Pointer Arrow -->
					{#if plan.targetMl > 0 && plan.status !== 'overflow'}
						<g class="transition-all duration-500 ease-out">
							<polygon
								points="144,{liquidTopY} 151,{liquidTopY - 4} 151,{liquidTopY + 4}"
								style="fill: {pointerColor};"
							/>
							<text
								x="154"
								y={liquidTopY + 3.5}
								font-size="9.5"
								font-weight="800"
								class="tabular-nums"
								style="fill: {pointerColor};"
							>
								{formatVolume(plan.targetMl, unit)}
							</text>
						</g>
					{/if}

					<!-- Base Rim -->
					<path
						d="M52 278 h76"
						style="stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="3"
						stroke-linecap="round"
					/>
				</svg>
			{:else}
				<!-- Detachable Milk Carafe SVG (Dual or Single Carafe) -->
				<svg
					viewBox="0 0 210 296"
					class="w-full max-w-[172px] h-auto select-none"
					role="img"
					aria-label="{plan.carafe.name} carafe gauge at {pointerLabel} ({formatVolume(plan.targetMl, unit)})"
				>
					<defs>
						<clipPath id="carafe-chamber-{plan.carafe.id}">
							<path
								d="M34 106 h104 v154 a16 16 0 0 1 -16 16 H50 a16 16 0 0 1 -16 -16 Z"
							/>
						</clipPath>
						<linearGradient id="carafe-collar-{plan.carafe.id}" x1="0" y1="0" x2="1" y2="0">
							<stop
								offset="0%"
								style="stop-color: {isHot ? 'var(--color-surface-800)' : 'var(--color-surface-200)'};"
							/>
							<stop
								offset="35%"
								style="stop-color: {isHot ? 'var(--color-surface-950)' : 'var(--color-surface-50)'};"
							/>
							<stop
								offset="80%"
								style="stop-color: {isHot ? 'var(--color-surface-900)' : 'var(--color-surface-100)'};"
							/>
							<stop
								offset="100%"
								style="stop-color: {isHot ? 'var(--color-surface-700)' : 'var(--color-surface-300)'};"
							/>
						</linearGradient>
						<linearGradient id="spout-steel-{plan.carafe.id}" x1="0" y1="0" x2="1" y2="0">
							<stop offset="0%" style="stop-color: var(--color-surface-500);" />
							<stop offset="45%" style="stop-color: var(--color-surface-100);" />
							<stop offset="100%" style="stop-color: var(--color-surface-600);" />
						</linearGradient>
						<linearGradient id="liquid-fill-{plan.carafe.id}" x1="0" y1="0" x2="0" y2="1">
							<stop
								offset="0%"
								style="stop-color: {plan.status === 'overflow'
									? 'var(--color-error-400)'
									: isHot
										? 'var(--color-primary-300)'
										: 'var(--color-secondary-300)'};"
							/>
							<stop
								offset="100%"
								style="stop-color: {plan.status === 'overflow'
									? 'var(--color-error-600)'
									: isHot
										? 'var(--color-primary-500)'
										: 'var(--color-secondary-500)'};"
							/>
						</linearGradient>
					</defs>

					<!-- Angled Milk Dispensing Spout -->
					<g>
						<path
							d="M138 71 L162 81 L153 96 L138 87 Z"
							style="fill: {isHot ? 'var(--color-surface-900)' : 'var(--color-surface-100)'}; stroke: {isHot ? 'var(--color-surface-600)' : 'var(--color-surface-300)'};"
							stroke-width="1.4"
							stroke-linejoin="round"
						/>
						<g transform="translate(158, 92) rotate(-20)">
							<rect
								x="-8.5"
								y="11"
								width="17"
								height="47"
								rx="3.5"
								fill="url(#spout-steel-{plan.carafe.id})"
								style="stroke: var(--color-surface-500);"
								stroke-width="1.2"
							/>
							<rect
								x="-8.5"
								y="52.5"
								width="17"
								height="3.5"
								rx="1"
								style="fill: var(--color-surface-900);"
							/>
							<rect
								x="-11"
								y="-7"
								width="22"
								height="21"
								rx="5"
								style="fill: {isHot ? 'var(--color-surface-900)' : 'var(--color-surface-100)'}; stroke: {isHot ? 'var(--color-surface-600)' : 'var(--color-surface-300)'};"
								stroke-width="1.4"
							/>
							{#if !isHot}
								<path
									d="M9 8.5 L25 9.5 C27.2 9.7 27.2 13 25 13.4 L9 14 Z"
									style="fill: var(--color-surface-100); stroke: var(--color-surface-300);"
									stroke-width="1.1"
									stroke-linejoin="round"
								/>
							{/if}
						</g>
					</g>

					<!-- Top Froth Dial Knob -->
					<rect
						x="60"
						y="10"
						width="52"
						height="18"
						rx="5"
						style="fill: {isHot ? 'var(--color-surface-900)' : 'var(--color-surface-100)'}; stroke: {isHot ? 'var(--color-surface-600)' : 'var(--color-secondary-400)'};"
						stroke-width="1.5"
					/>
					<line
						x1="76"
						y1="15"
						x2="96"
						y2="15"
						style="stroke: {isHot ? 'var(--color-primary-500)' : 'var(--color-secondary-500)'};"
						stroke-width="2.5"
						stroke-linecap="round"
					/>

					<!-- Upper Lid Cap -->
					<path
						d="M42 28 h88 a10 10 0 0 1 10 10 v18 H32 V38 a10 10 0 0 1 10 -10 z"
						style="fill: {isHot ? 'var(--color-surface-900)' : 'var(--color-surface-100)'}; stroke: {isHot ? 'var(--color-surface-600)' : 'var(--color-secondary-400)'};"
						stroke-width="1.8"
					/>

					<!-- Clear Lower Carafe Body Shell -->
					<path
						d="M32 56 h108 v204 a18 18 0 0 1 -18 18 H50 a18 18 0 0 1 -18 -18 Z"
						style="fill: {isDark ? 'var(--color-surface-800)' : 'var(--color-surface-200)'}; fill-opacity: {isDark ? 0.35 : 0.25}; stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="2"
					/>

					<!-- Center White Vertical Milk Intake Straw -->
					<rect
						x="81"
						y="106"
						width="10"
						height="164"
						rx="3"
						style="fill: var(--color-surface-100); fill-opacity: {isDark ? 0.22 : 0.5}; stroke: var(--color-surface-400); stroke-opacity: 0.35;"
						stroke-width="1"
					/>
					{#if !isHot}
						<path
							d="M72 106 h28 l-5 14 h-18 z"
							style="fill: var(--color-surface-100); fill-opacity: {isDark ? 0.75 : 1}; stroke: var(--color-surface-300);"
							stroke-width="1"
						/>
					{/if}

					<!-- Clipped Liquid Fill -->
					<g clip-path="url(#carafe-chamber-{plan.carafe.id})">
						{#if plan.targetMl > 0}
							<rect
								x="34"
								y={liquidTopY}
								width="104"
								height={liquidHeight}
								fill="url(#liquid-fill-{plan.carafe.id})"
								fill-opacity="0.92"
								class="transition-all duration-500 ease-out"
							/>

							{#if stackedSegments.length > 1}
								{#each stackedSegments as seg, idx (seg.id)}
									{#if segmentShades[seg.colorIndex] > 0}
										<rect
											x="34"
											y={seg.y}
											width="104"
											height={seg.height}
											class="transition-all duration-500 ease-out"
											style="fill: var(--color-surface-950); fill-opacity: {segmentShades[seg.colorIndex]};"
										/>
									{/if}
									{#if idx < stackedSegments.length - 1 && seg.height > 10}
										<line
											x1="34"
											y1={seg.y}
											x2="138"
											y2={seg.y}
											style="stroke: var(--color-surface-50); stroke-opacity: 0.35;"
											stroke-width="1"
										/>
									{/if}
								{/each}
							{/if}

							{#if plan.bufferMl > 0 && bufferHeight > 1}
								<rect
									x="34"
									y={liquidTopY}
									width="104"
									height={bufferHeight}
									class="transition-all duration-500 ease-out"
									style="fill: var(--color-surface-50); fill-opacity: 0.16;"
								/>
								<line
									x1="36"
									y1={rawTopY}
									x2="136"
									y2={rawTopY}
									class="transition-all duration-500 ease-out"
									style="stroke: var(--color-surface-50); stroke-opacity: 0.45;"
									stroke-width="1"
									stroke-dasharray="3 3"
								/>
							{/if}

							<ellipse
								cx="86"
								cy={liquidTopY}
								rx="52"
								ry="1.8"
								class="transition-all duration-500 ease-out"
								style="fill: {plan.status === 'overflow'
									? 'var(--color-error-100)'
									: isHot
										? 'var(--color-primary-100)'
										: 'var(--color-secondary-100)'}; fill-opacity: 0.65;"
							/>
							<line
								x1="35"
								y1={liquidTopY}
								x2="137"
								y2={liquidTopY}
								class="transition-all duration-500 ease-out"
								style="stroke: var(--color-surface-50); stroke-opacity: 0.55;"
								stroke-width="1"
							/>
						{/if}
					</g>

					<!-- Glossy Collar -->
					<rect
						x="32"
						y="56"
						width="108"
						height="50"
						rx="2"
						fill="url(#carafe-collar-{plan.carafe.id})"
						style="stroke: {isHot ? 'var(--color-surface-600)' : 'var(--color-secondary-400)'};"
						stroke-width="1.4"
					/>
					{#each [82, 87, 92, 97] as ribY (ribY)}
						<line
							x1="36"
							y1={ribY}
							x2="45"
							y2={ribY}
							style="stroke: {isHot ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
							stroke-width="1.8"
							stroke-linecap="round"
						/>
					{/each}
					<text
						x="86"
						y="77"
						text-anchor="middle"
						font-size="8.5"
						font-weight="700"
						letter-spacing="1.2"
						style="fill: {isHot ? 'var(--color-surface-100)' : 'var(--color-surface-900)'};"
					>
						MILK CARAFE
					</text>
					<text
						x="86"
						y="92"
						text-anchor="middle"
						font-size="9.5"
						font-weight="800"
						letter-spacing="1.6"
						style="fill: {isHot ? 'var(--color-primary-400)' : 'var(--color-secondary-600)'};"
					>
						{isDualCarafe ? (isHot ? 'HOT' : 'COOL') : 'MILK'}
					</text>

					<!-- Front Scale: Numbered Notches (1..5) OR ml Marks when notchless -->
					{#if hasNotches}
						{#each sortedNotches as notch, i (notch)}
							{@const y = mlToY(notch)}
							{@const lineNum = i + 1}
							{@const isActive = plan.targetMl > 0 && targetLineNum === lineNum}
							{@const tickStroke = isActive
								? isDark
									? 'var(--color-surface-50)'
									: 'var(--color-surface-950)'
								: isDark
									? 'var(--color-surface-200)'
									: 'var(--color-surface-700)'}
							<g>
								<line
									x1="62"
									y1={y}
									x2="75"
									y2={y}
									style="stroke: {tickStroke}; stroke-opacity: {isActive ? 1 : 0.85};"
									stroke-width={isActive ? 2 : 1.4}
									stroke-linecap="round"
								/>
								<rect
									x="77.5"
									y={y - 7}
									width="17"
									height="14"
									rx="4"
									style="fill: {isDark ? 'var(--color-surface-950)' : 'var(--color-surface-50)'}; fill-opacity: {isActive ? 0.94 : 0.84}; stroke: {isActive
										? isHot
											? 'var(--color-primary-400)'
											: 'var(--color-secondary-400)'
										: isDark
											? 'var(--color-surface-700)'
											: 'var(--color-surface-300)'};"
									stroke-width={isActive ? 1.2 : 0.7}
								/>
								<text
									x="86"
									y={y + 3.5}
									text-anchor="middle"
									font-size="10.5"
									font-weight={isActive ? '800' : '700'}
									class="tabular-nums"
									style="fill: {isDark ? 'var(--color-surface-50)' : 'var(--color-surface-950)'};"
								>
									{lineNum}
								</text>
								<line
									x1="97"
									y1={y}
									x2="110"
									y2={y}
									style="stroke: {tickStroke}; stroke-opacity: {isActive ? 1 : 0.85};"
									stroke-width={isActive ? 2 : 1.4}
									stroke-linecap="round"
								/>
							</g>
						{/each}
					{:else}
						{#each jugMlMarks as markMl (markMl)}
							{@const y = mlToY(markMl)}
							<g>
								<line
									x1="54"
									y1={y}
									x2="66"
									y2={y}
									style="stroke: {isDark ? 'var(--color-surface-200)' : 'var(--color-surface-700)'}; stroke-opacity: 0.8;"
									stroke-width="1.3"
									stroke-linecap="round"
								/>
								<rect
									x="68"
									y={y - 7}
									width="36"
									height="14"
									rx="4"
									style="fill: {isDark ? 'var(--color-surface-950)' : 'var(--color-surface-50)'}; fill-opacity: 0.85; stroke: {isDark ? 'var(--color-surface-700)' : 'var(--color-surface-300)'};"
									stroke-width="0.7"
								/>
								<text
									x="86"
									y={y + 3.5}
									text-anchor="middle"
									font-size="9"
									font-weight="700"
									class="tabular-nums"
									style="fill: {isDark ? 'var(--color-surface-50)' : 'var(--color-surface-950)'};"
								>
									{markMl}
								</text>
								<line
									x1="106"
									y1={y}
									x2="118"
									y2={y}
									style="stroke: {isDark ? 'var(--color-surface-200)' : 'var(--color-surface-700)'}; stroke-opacity: 0.8;"
									stroke-width="1.3"
									stroke-linecap="round"
								/>
							</g>
						{/each}
					{/if}

					<!-- Centered MAX Line -->
					<g>
						<line
							x1="54"
							y1={MAX_Y}
							x2="68"
							y2={MAX_Y}
							style="stroke: {maxColor}; stroke-opacity: {plan.status === 'overflow' ? 1 : 0.85};"
							stroke-width={plan.status === 'overflow' ? 2 : 1.5}
							stroke-linecap="round"
						/>
						<rect
							x="70"
							y={MAX_Y - 7}
							width="32"
							height="14"
							rx="4"
							style="fill: {isDark ? 'var(--color-surface-950)' : 'var(--color-surface-50)'}; fill-opacity: 0.9; stroke: {plan.status === 'overflow'
								? 'var(--color-error-500)'
								: isDark
									? 'var(--color-surface-700)'
									: 'var(--color-surface-300)'};"
							stroke-width={plan.status === 'overflow' ? 1.2 : 0.8}
						/>
						<text
							x="86"
							y={MAX_Y + 3.5}
							text-anchor="middle"
							font-size="9.5"
							font-weight="800"
							letter-spacing="0.6"
							style="fill: {maxColor};"
						>
							MAX
						</text>
						<line
							x1="104"
							y1={MAX_Y}
							x2="118"
							y2={MAX_Y}
							style="stroke: {maxColor}; stroke-opacity: {plan.status === 'overflow' ? 1 : 0.85};"
							stroke-width={plan.status === 'overflow' ? 2 : 1.5}
							stroke-linecap="round"
						/>
					</g>

					<!-- Subtle Left Glass Specular Highlight -->
					<rect
						x="40"
						y="112"
						width="6"
						height="152"
						rx="3"
						style="fill: var(--color-surface-50); fill-opacity: 0.14;"
					/>

					<!-- Target Level Pointer Arrow -->
					{#if plan.targetMl > 0 && plan.status !== 'overflow'}
						<g class="transition-all duration-500 ease-out">
							<polygon
								points="142,{liquidTopY} 149,{liquidTopY - 4} 149,{liquidTopY + 4}"
								style="fill: {pointerColor};"
							/>
							<text
								x="153"
								y={liquidTopY + 3.5}
								font-size="9.5"
								font-weight="800"
								class="tabular-nums"
								style="fill: {pointerColor};"
							>
								{pointerLabel}
							</text>
						</g>
					{/if}

					<!-- Rounded Base Rim -->
					<path
						d="M44 278 h84"
						style="stroke: {isDark ? 'var(--color-surface-500)' : 'var(--color-surface-400)'};"
						stroke-width="3"
						stroke-linecap="round"
					/>
				</svg>
			{/if}
		</div>

		<!-- Numeric Readout & Guidance -->
		<div class="col-span-7 flex flex-col gap-2.5 min-w-0">
			<div>
				<p class="text-[11px] uppercase tracking-wider font-semibold text-surface-600-400">
					{#if directFromCarton}
						Est. Milk Drawn
					{:else if isIntakeTube}
						Fill Milk Jug To
					{:else}
						Fill Carafe To
					{/if}
				</p>
				<div class="flex items-baseline gap-2 flex-wrap">
					<span
						class="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-nums {plan.status === 'overflow'
							? 'text-error-500'
							: isHot
								? 'text-primary-600-400'
								: 'text-secondary-600-400'}"
					>
						{#if plan.targetMl <= 0}
							{useLines ? 'Empty' : formatVolume(0, unit)}
						{:else if useLines}
							{lineLabel}
						{:else}
							{formatVolume(plan.targetMl, unit)}
						{/if}
					</span>
					{#if plan.targetMl > 0 && hasNotches}
						<span class="text-sm font-bold text-surface-700-300 tabular-nums">
							{#if useLines}
								(~{formatVolume(plan.targetMl, unit)})
							{:else}
								({lineLabel})
							{/if}
						</span>
					{/if}
				</div>
			</div>

			{#if plan.rawMl > 0}
				<div class="flex flex-wrap gap-1.5 text-xs tabular-nums">
					{#if plan.status === 'unverified'}
						<span class="badge preset-tonal-warning font-semibold">
							Unverified size
						</span>
					{:else}
						<span class="badge preset-tonal-surface">
							Drinks: {useLines
								? formatLineAmount(plan.rawMl, plan.carafe)
								: formatVolume(plan.rawMl, unit)}
						</span>
						{#if plan.bufferMl > 0}
							<span class="badge preset-tonal-surface">
								{useLines
									? '+ intake buffer'
									: `+ ${formatVolume(plan.bufferMl, unit)} buffer`}
							</span>
						{/if}
					{/if}
					{#if requiredDials.length > 0 && !isIntakeTube}
						<span
							class="badge font-semibold {isHot ? 'preset-tonal-primary' : 'preset-tonal-secondary'}"
						>
							Dial: {requiredDials.join(' / ')}
						</span>
					{/if}
				</div>
			{/if}

			<p class="text-xs sm:text-sm text-surface-700-300 leading-snug">
				{guidance}
			</p>

			{#if plan.status === 'below-min'}
				<div class="rounded-lg preset-tonal-warning p-2.5 text-xs">
					Pour at least to
					<strong>{hasNotches ? 'Line 1' : formatVolume(plan.carafe.minMl, unit)}</strong>
					{#if hasNotches && !useLines}
						(<strong class="tabular-nums">{formatVolume(plan.carafe.minMl, unit)}</strong>)
					{/if}
					so the intake straw stays submerged.
				</div>
			{/if}
		</div>
	</div>

	<!-- Interactive Pour Report & Community Contribution -->
	{#if plan.status === 'unverified' && plan.singleUnverifiedTarget}
		<div class="mt-3.5">
			{#if hasNotches}
				<PourReportCard
					drink={plan.singleUnverifiedTarget.drink}
					size={plan.singleUnverifiedTarget.size}
					carafe={plan.carafe}
					onSaved={(info) => {
						justVerified = info;
					}}
				/>
			{:else}
				<div
					class="rounded-xl border border-primary-500/35 bg-primary-500/5 p-3 flex items-center justify-between gap-2 flex-wrap"
				>
					<p class="text-xs text-surface-700-300">
						Measure <strong>{plan.singleUnverifiedTarget.drink.name} ({plan.singleUnverifiedTarget.size})</strong> once to unlock exact milk amounts.
					</p>
					<button
						type="button"
						class="btn btn-xs preset-filled-primary-500 font-semibold"
						onclick={() =>
							plan.singleUnverifiedTarget &&
							appStore.openCalibrationFor(
								plan.singleUnverifiedTarget.drink.id,
								plan.singleUnverifiedTarget.size
							)}
					>
						<Scale class="h-3.5 w-3.5" />
						<span>Measure Now</span>
					</button>
				</div>
			{/if}
		</div>
	{:else if justVerified}
		<div
			class="mt-3.5 rounded-xl border border-success-500/40 bg-success-500/10 px-3 py-2.5 flex items-center justify-between gap-2 flex-wrap"
		>
			<div class="flex items-center gap-2 text-xs min-w-0">
				<CheckCircle2 class="h-4 w-4 text-success-500 shrink-0" />
				<span class="truncate">
					<strong>{justVerified.drinkName} ({justVerified.size})</strong> verified at <strong>{justVerified.summary}</strong>!
				</span>
			</div>
			<div class="flex items-center gap-1.5 shrink-0">
				{#if justVerified.shareUrl}
					<a
						href={justVerified.shareUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="btn btn-xs preset-filled-primary-500 font-semibold"
					>
						<ExternalLink class="h-3 w-3" />
						<span>Share Report</span>
					</a>
				{/if}
				<button
					type="button"
					class="btn-icon btn-icon-xs preset-tonal-surface"
					onclick={() => (justVerified = null)}
					aria-label="Dismiss"
				>
					<X class="h-3.5 w-3.5" />
				</button>
			</div>
		</div>
	{/if}

	<!-- Milk & Storage Tip -->
	<div
		class="mt-3.5 pt-2.5 border-t border-surface-200-800/70 flex items-start gap-2 text-[11px] text-surface-600-400 leading-snug"
	>
		<Info class="h-3.5 w-3.5 shrink-0 mt-0.5 {isHot ? 'text-primary-500' : 'text-secondary-500'}" />
		{#if isIntakeTube}
			<p>
				<strong class="text-surface-800-200">Intake Tube Tip:</strong> Use fridge-cold 5°C milk, keep the hose tip at the bottom of the {directFromCarton ? 'carton' : 'jug'}, and run the milk-system rinse cycle after brewing.
			</p>
		{:else if isHot}
			<p>
				<strong class="text-surface-800-200">5°C Milk:</strong> Whole, semi-skimmed, skimmed, or Barista oat/soy/almond ·
				<strong>Max 2 days</strong> fridge storage · never &gt;30 min out.
			</p>
		{:else}
			<p>
				<strong class="text-surface-800-200">Best Cold Foam (5°C):</strong> Use
				<strong>Skimmed (&lt;0.5% fat)</strong> or <strong>Barista oat/soy/almond</strong> (avoid whole/2% dairy) ·
				<strong>Max 1 day</strong> fridge storage.
			</p>
		{/if}
	</div>

	<!-- Overflow Multi-Batch Refill Split -->
	{#if plan.status === 'overflow' && plan.batches.length > 0}
		<div class="mt-4 pt-3.5 border-t border-error-500/30 space-y-2.5">
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-1.5 text-error-500 font-semibold text-xs sm:text-sm">
					<Layers class="h-4 w-4" />
					<span>Split into {plan.batches.length} {isIntakeTube ? 'Jug' : 'Carafe'} Batches</span>
				</div>
				<span class="text-xs text-surface-600-400 tabular-nums">
					Over by {useLines
						? formatLineAmount(plan.overflowMl, plan.carafe)
						: formatVolume(plan.overflowMl, unit)}
				</span>
			</div>

			<div class="grid gap-2">
				{#each plan.batches as batch (batch.batchNumber)}
					<div
						class="rounded-xl bg-surface-200-800/60 border border-surface-300-700/60 px-3 py-2 flex items-center justify-between gap-3"
					>
						<div class="min-w-0">
							<p class="text-xs font-bold">
								Batch {batch.batchNumber}
								<span class="font-normal text-surface-600-400">
									· {batch.items.map((it) => `${it.drinkName} (${it.size})`).join(', ')}
								</span>
							</p>
						</div>
						<span class="badge preset-filled-primary-500 text-xs font-bold tabular-nums shrink-0">
							{#if useLines}
								{formatCarafeLineLabel(batch.recommendedPourMl, plan.carafe)}
							{:else if hasNotches}
								{formatCarafeLineLabel(batch.recommendedPourMl, plan.carafe)} · {formatVolume(batch.recommendedPourMl, unit)}
							{:else}
								{formatVolume(batch.recommendedPourMl, unit)}
							{/if}
						</span>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
