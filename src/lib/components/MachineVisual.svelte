<script lang="ts">
	import { appStore } from '$lib/stores/appState.svelte';
	import type { MilkSystemType } from '$lib/types/domain';

	interface Props {
		presetId: string;
		milkSystem?: MilkSystemType;
		class?: string;
	}

	let { presetId, milkSystem, class: className = 'w-full h-auto' }: Props = $props();

	const uid = $props.id();
	const isDark = $derived(appStore.state.settings.themeMode === 'dark');

	const effectiveMilkSystem = $derived.by<MilkSystemType>(() => {
		if (milkSystem) return milkSystem;
		if (
			presetId === 'delonghi-magnifica-duo' ||
			presetId === 'delonghi-eletta-explore' ||
			presetId === 'delonghi-rivelia'
		) {
			return 'dual-carafe';
		}
		if (presetId === 'delonghi-magnifica-single' || presetId === 'philips-lattego') {
			return 'single-carafe';
		}
		return 'intake-tube';
	});

	const isRivelia = $derived(presetId === 'delonghi-rivelia');
	const isEletta = $derived(presetId === 'delonghi-eletta-explore');
	const isLatteGo = $derived(presetId === 'philips-lattego');
	const isJura = $derived(presetId.startsWith('jura-'));
	const isSiemens = $derived(presetId === 'siemens-eq-series');
	const isCustom = $derived(presetId === 'custom-machine');
</script>

<svg
	viewBox="0 0 220 128"
	class="{className} select-none"
	role="img"
	aria-label="Illustration of {presetId} espresso machine"
>
	<defs>
		<linearGradient id="mach-stage-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0%" stop-color={isDark ? '#1e293b' : '#f1f5f9'} />
			<stop offset="100%" stop-color={isDark ? '#0f172a' : '#e2e8f0'} />
		</linearGradient>
		<linearGradient id="mach-chassis-{uid}" x1="0" y1="0" x2="1" y2="0">
			<stop
				offset="0%"
				stop-color={isJura
					? '#334155'
					: isRivelia
						? '#57534e'
						: isSiemens
							? '#475569'
							: '#1e293b'}
			/>
			<stop
				offset="45%"
				stop-color={isJura
					? '#64748b'
					: isRivelia
						? '#78716c'
						: isSiemens
							? '#94a3b8'
							: '#334155'}
			/>
			<stop
				offset="100%"
				stop-color={isJura
					? '#1e293b'
					: isRivelia
						? '#44403c'
						: isSiemens
							? '#334155'
							: '#0f172a'}
			/>
		</linearGradient>
		<linearGradient id="mach-steel-{uid}" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0%" stop-color="#64748b" />
			<stop offset="50%" stop-color="#e2e8f0" />
			<stop offset="100%" stop-color="#475569" />
		</linearGradient>
		<linearGradient id="mach-milk-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#fffbeb" />
			<stop offset="100%" stop-color="#fde68a" />
		</linearGradient>
		<linearGradient id="mach-cool-{uid}" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0%" stop-color="#e0f2fe" />
			<stop offset="100%" stop-color="#7dd3fc" />
		</linearGradient>
	</defs>

	<!-- Soft Studio Backdrop Stage -->
	<rect width="220" height="128" rx="14" fill="url(#mach-stage-{uid})" />
	<!-- Countertop Shadow Line -->
	<ellipse cx="110" cy="112" rx="82" ry="6" fill="#000000" fill-opacity={isDark ? '0.4' : '0.12'} />

	<!-- Espresso Machine Main Body -->
	<g transform={effectiveMilkSystem === 'dual-carafe' ? 'translate(8, 0)' : 'translate(22, 0)'}>
		{#if isRivelia}
			<!-- Rivelia Signature Top Bean-Switch Hopper -->
			<rect x="40" y="10" width="38" height="14" rx="5" fill="#292524" stroke="#a8a29e" stroke-width="1.2" />
			<circle cx="59" cy="17" r="3" fill="#f59e0b" opacity="0.85" />
		{:else if isJura}
			<!-- Jura Top Chrome Aroma Lid -->
			<rect x="30" y="14" width="60" height="8" rx="3" fill="url(#mach-steel-{uid})" />
		{:else}
			<!-- Standard Top Bean Hopper & Cup Warmer -->
			<rect x="28" y="16" width="64" height="8" rx="3" fill="#0f172a" stroke="#475569" stroke-width="1" />
		{/if}

		<!-- Main Chassis Housing -->
		<rect
			x="22"
			y="22"
			width="76"
			height="88"
			rx={isRivelia ? 12 : 7}
			fill="url(#mach-chassis-{uid})"
			stroke={isDark ? '#475569' : '#94a3b8'}
			stroke-width="1.2"
		/>

		<!-- Control Fascia / Touch Screen -->
		<rect x="28" y="27" width="64" height="22" rx="4" fill="#020617" stroke="#334155" stroke-width="1" />
		{#if isEletta || isRivelia || isJura || isSiemens}
			<!-- Color TFT Display Bar -->
			<rect x="44" y="31" width="32" height="14" rx="2.5" fill={isJura ? '#1e3a8a' : '#0ea5e9'} opacity="0.85" />
			<line x1="49" y1="36" x2="71" y2="36" stroke="#f8fafc" stroke-width="1.4" stroke-linecap="round" />
			<line x1="52" y1="41" x2="68" y2="41" stroke="#bae6fd" stroke-width="1.2" stroke-linecap="round" />
			<circle cx="36" cy="38" r="2.2" fill="#94a3b8" />
			<circle cx="84" cy="38" r="2.2" fill="#94a3b8" />
		{:else if isCustom}
			<!-- Blueprint Sliders on Fascia -->
			<line x1="36" y1="34" x2="84" y2="34" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round" />
			<circle cx="52" cy="34" r="2.6" fill="#f8fafc" />
			<line x1="36" y1="42" x2="84" y2="42" stroke="#38bdf8" stroke-width="1.5" stroke-linecap="round" />
			<circle cx="70" cy="42" r="2.6" fill="#f8fafc" />
		{:else}
			<!-- Tactile Icon Buttons Row (Magnifica / LatteGo) -->
			<rect x="34" y="33" width="8" height="10" rx="2" fill="#f59e0b" opacity="0.85" />
			<rect x="46" y="33" width="8" height="10" rx="2" fill="#38bdf8" opacity="0.85" />
			<rect x="58" y="33" width="8" height="10" rx="2" fill="#94a3b8" opacity="0.8" />
			<rect x="70" y="33" width="8" height="10" rx="2" fill="#e2e8f0" opacity="0.8" />
			<circle cx="85" cy="38" r="2.5" fill="#22c55e" />
		{/if}

		<!-- Recessed Brew Bay -->
		<rect x="30" y="53" width="60" height="44" rx="4" fill="#090d16" />
		<!-- Twin Coffee Spout Head -->
		<rect x="47" y="53" width="26" height="14" rx="3" fill="url(#mach-steel-{uid})" />
		<rect x="53" y="67" width="4" height="5" rx="1" fill="#cbd5e1" />
		<rect x="63" y="67" width="4" height="5" rx="1" fill="#cbd5e1" />

		<!-- Espresso Cup on Drip Tray -->
		<path d="M51 80 h18 v12 a6 6 0 0 1 -6 6 h-6 a6 6 0 0 1 -6 -6 Z" fill="#f8fafc" />
		<path d="M69 83 h3 a3 3 0 0 1 0 6 h-3" fill="none" stroke="#f8fafc" stroke-width="1.8" />
		<rect x="53" y="81" width="14" height="2.5" rx="1" fill="#b45309" />

		<!-- Brushed Steel Drip Tray Grille -->
		<rect x="24" y="99" width="72" height="11" rx="3" fill="url(#mach-steel-{uid})" />
		<line x1="30" y1="104.5" x2="90" y2="104.5" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 3" />
	</g>

	<!-- MILK SYSTEM VISUAL (Right Side of Machine) -->
	{#if effectiveMilkSystem === 'dual-carafe'}
		<!-- Dual Carafes: Hot (Black Lid) + Cool (White Lid) -->
		<g transform="translate(118, 36)">
			<!-- Hot Carafe -->
			<rect x="2" y="16" width="32" height="58" rx="6" fill={isDark ? '#1e293b' : '#ffffff'} stroke="#94a3b8" stroke-width="1.4" />
			<rect x="4" y="42" width="28" height="30" rx="4" fill="url(#mach-milk-{uid})" />
			<rect x="2" y="10" width="32" height="16" rx="4" fill="#0f172a" stroke="#475569" stroke-width="1" />
			<line x1="12" y1="14" x2="24" y2="14" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" />
			<text x="18" y="23" text-anchor="middle" font-size="6.2" font-weight="800" fill="#fbbf24">HOT</text>
			<!-- Mini 1-5 lines -->
			<line x1="12" y1="36" x2="24" y2="36" stroke="#64748b" stroke-width="1" />
			<line x1="14" y1="46" x2="22" y2="46" stroke="#64748b" stroke-width="1" />
			<line x1="14" y1="56" x2="22" y2="56" stroke="#64748b" stroke-width="1" />

			<!-- Cool Carafe -->
			<rect x="42" y="16" width="32" height="58" rx="6" fill={isDark ? '#1e293b' : '#ffffff'} stroke="#38bdf8" stroke-width="1.4" />
			<rect x="44" y="42" width="28" height="30" rx="4" fill="url(#mach-cool-{uid})" />
			<rect x="42" y="10" width="32" height="16" rx="4" fill="#f8fafc" stroke="#38bdf8" stroke-width="1.2" />
			<line x1="52" y1="14" x2="64" y2="14" stroke="#0284c7" stroke-width="2" stroke-linecap="round" />
			<text x="58" y="23" text-anchor="middle" font-size="6.2" font-weight="800" fill="#0284c7">COOL</text>
			<line x1="52" y1="36" x2="64" y2="36" stroke="#0284c7" stroke-opacity="0.5" stroke-width="1" />
			<line x1="54" y1="46" x2="62" y2="46" stroke="#0284c7" stroke-opacity="0.5" stroke-width="1" />
			<line x1="54" y1="56" x2="62" y2="56" stroke="#0284c7" stroke-opacity="0.5" stroke-width="1" />
		</g>
	{:else if effectiveMilkSystem === 'single-carafe'}
		<!-- Single Detachable Carafe (LatteGo rounded vs De'Longhi lid) -->
		<g transform="translate(132, 36)">
			{#if isLatteGo}
				<!-- Philips 2-Piece Rounded LatteGo Carafe -->
				<path
					d="M6 16 h34 v46 a12 12 0 0 1 -12 12 H18 a12 12 0 0 1 -12 -12 Z"
					fill={isDark ? '#1e293b' : '#ffffff'}
					stroke="#38bdf8"
					stroke-width="1.6"
				/>
				<path d="M8 40 h30 v22 a10 10 0 0 1 -10 10 H18 a10 10 0 0 1 -10 -10 Z" fill="url(#mach-milk-{uid})" />
				<rect x="4" y="10" width="38" height="10" rx="5" fill="#0f172a" stroke="#64748b" stroke-width="1" />
				<text x="23" y="34" text-anchor="middle" font-size="7" font-weight="800" fill={isDark ? '#cbd5e1' : '#334155'}>
					260 ml
				</text>
			{:else}
				<!-- Classic Single Hot Carafe -->
				<rect x="6" y="16" width="36" height="58" rx="7" fill={isDark ? '#1e293b' : '#ffffff'} stroke="#94a3b8" stroke-width="1.5" />
				<rect x="8" y="42" width="32" height="30" rx="5" fill="url(#mach-milk-{uid})" />
				<rect x="6" y="10" width="36" height="16" rx="4" fill="#0f172a" stroke="#475569" stroke-width="1" />
				<line x1="16" y1="14" x2="32" y2="14" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" />
				<text x="24" y="23" text-anchor="middle" font-size="6.5" font-weight="800" fill="#fbbf24">MILK</text>
				<line x1="16" y1="36" x2="32" y2="36" stroke="#64748b" stroke-width="1.1" />
				<line x1="18" y1="47" x2="30" y2="47" stroke="#64748b" stroke-width="1.1" />
				<line x1="18" y1="58" x2="30" y2="58" stroke="#64748b" stroke-width="1.1" />
			{/if}
		</g>
	{:else}
		<!-- Intake Tube / Silicone Milk Hose into Jug / Carton -->
		<g transform="translate(120, 28)">
			<!-- Curved Silicone Intake Hose connecting from machine spout to jug -->
			<path
				d="M-2 32 C16 24, 34 22, 34 44 V78"
				fill="none"
				stroke={isDark ? '#cbd5e1' : '#475569'}
				stroke-width="4.5"
				stroke-linecap="round"
			/>
			<path
				d="M-2 32 C16 24, 34 22, 34 44 V78"
				fill="none"
				stroke="#f8fafc"
				stroke-opacity="0.75"
				stroke-width="2"
				stroke-linecap="round"
			/>
			<!-- Sleek Milk Jug / Carton Vessel -->
			<path
				d="M16 40 L26 28 L42 28 L52 40 V76 a6 6 0 0 1 -6 6 H22 a6 6 0 0 1 -6 -6 Z"
				fill={isDark ? '#1e293b' : '#ffffff'}
				stroke={isDark ? '#64748b' : '#94a3b8'}
				stroke-width="1.5"
				stroke-linejoin="round"
			/>
			<rect x="18" y="54" width="32" height="26" rx="4" fill="url(#mach-milk-{uid})" />
			<!-- Submerged hose -->
			<line x1="34" y1="40" x2="34" y2="76" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round" />
			<text x="34" y="50" text-anchor="middle" font-size="6.8" font-weight="800" fill={isDark ? '#e2e8f0' : '#334155'}>
				MILK
			</text>
		</g>
	{/if}
</svg>
