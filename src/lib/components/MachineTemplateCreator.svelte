<script lang="ts">
	import { Switch } from '@skeletonlabs/skeleton-svelte';
	import {
		Check,
		Coffee,
		Download,
		Flame,
		Gauge,
		Milk,
		Snowflake,
		Sparkles,
		X
	} from 'lucide-svelte';
	import MachineVisual from '$lib/components/MachineVisual.svelte';
	import { buildEvenNotches, MILK_SYSTEM_LABELS } from '$lib/data/machines';
	import { appStore } from '$lib/stores/appState.svelte';
	import type { CustomMachineTemplate, MilkSystemType } from '$lib/types/domain';

	export type MachineTemplateDraft = Omit<CustomMachineTemplate, 'id' | 'createdAt' | 'updatedAt'> & {
		id?: string;
	};

	interface Props {
		initial?: CustomMachineTemplate | null;
		/** Inline mode omits footer save/cancel buttons and emits every draft change live (used in Guided Setup). */
		inline?: boolean;
		onsave?: (draft: MachineTemplateDraft) => void;
		oncancel?: () => void;
		onexport?: (draft: MachineTemplateDraft) => void;
		ondraftchange?: (draft: MachineTemplateDraft) => void;
	}

	let {
		initial = null,
		inline = false,
		onsave,
		oncancel,
		onexport,
		ondraftchange
	}: Props = $props();

	const allBuiltInDrinks = $derived(appStore.state.drinks.filter((d) => !d.isCustom));

	function defaultDrinksForSystem(sys: MilkSystemType, allowCold: boolean): string[] {
		const hotCore = ['cappuccino', 'latte-macchiato', 'flat-white', 'caffelatte', 'hot-milk'];
		const coldCore = [
			'iced-cappuccino',
			'iced-latte-macchiato',
			'iced-flat-white',
			'iced-caffelatte',
			'cold-milk'
		];
		return sys === 'dual-carafe' || allowCold ? [...hotCore, ...coldCore] : hotCore;
	}

	// svelte-ignore state_referenced_locally
	let brand = $state(initial?.brand ?? '');
	// svelte-ignore state_referenced_locally
	let name = $state(initial?.name ?? '');
	// svelte-ignore state_referenced_locally
	let milkSystem = $state<MilkSystemType>(initial?.milkSystem ?? 'single-carafe');
	// svelte-ignore state_referenced_locally
	let directFromCarton = $state(initial?.directFromCarton ?? false);
	// svelte-ignore state_referenced_locally
	let supportsColdMilk = $state(
		initial?.supportsColdMilk ?? (initial?.milkSystem === 'dual-carafe')
	);

	// Carafe / Jug geometry
	// svelte-ignore state_referenced_locally
	let hotMaxMl = $state(initial?.hotCarafe.maxMl ?? 350);
	// svelte-ignore state_referenced_locally
	let hotMinMl = $state(initial?.hotCarafe.minMl ?? 50);
	// svelte-ignore state_referenced_locally
	let bufferMl = $state(initial?.hotCarafe.bufferMl ?? 15);
	// svelte-ignore state_referenced_locally
	let hasLines = $state((initial?.hotCarafe.notchesMl.length ?? 0) > 0);
	// svelte-ignore state_referenced_locally
	let lineCount = $state(Math.max(2, Math.min(6, initial?.hotCarafe.notchesMl.length || 5)));

	// Optional separate Cool carafe size for dual-carafe
	// svelte-ignore state_referenced_locally
	let separateCoolSize = $state(
		Boolean(
			initial &&
				initial.milkSystem === 'dual-carafe' &&
				initial.coolCarafe.maxMl !== initial.hotCarafe.maxMl
		)
	);
	// svelte-ignore state_referenced_locally
	let coolMaxMl = $state(initial?.coolCarafe.maxMl ?? 350);

	// Grinder dial
	// svelte-ignore state_referenced_locally
	let grinderElectronic = $state(Boolean(initial?.grinderDial.electronic));
	// svelte-ignore state_referenced_locally
	let grinderMin = $state(initial?.grinderDial.min ?? 1);
	// svelte-ignore state_referenced_locally
	let grinderMax = $state(initial?.grinderDial.max ?? 7);
	// svelte-ignore state_referenced_locally
	let grinderStep = $state<0.5 | 1>(initial?.grinderDial.step ?? 0.5);
	// svelte-ignore state_referenced_locally
	let settlingBrews = $state(initial?.grinderDial.settlingBrews ?? 3);

	// Optional specs & notes
	// svelte-ignore state_referenced_locally
	let waterTankLiters = $state<string>(initial?.waterTankLiters ? String(initial.waterTankLiters) : '');
	// svelte-ignore state_referenced_locally
	let beanHopperGrams = $state<string>(initial?.beanHopperGrams ? String(initial.beanHopperGrams) : '');
	// svelte-ignore state_referenced_locally
	let milkNotes = $state(initial?.milkNotes ?? '');

	// Supported drinks
	// svelte-ignore state_referenced_locally
	let selectedDrinkIds = $state<string[]>(
		initial?.supportedDrinkIds && initial.supportedDrinkIds.length > 0
			? [...initial.supportedDrinkIds]
			: defaultDrinksForSystem(
					initial?.milkSystem ?? 'single-carafe',
					initial?.supportsColdMilk ?? false
				)
	);

	const hotNotchesPreview = $derived(
		milkSystem !== 'intake-tube' && hasLines ? buildEvenNotches(hotMaxMl || 350, lineCount) : []
	);
	const effectiveCoolMax = $derived(
		milkSystem === 'dual-carafe' && separateCoolSize ? Math.max(100, Math.round(coolMaxMl || 350)) : Math.max(100, Math.round(hotMaxMl || 350))
	);
	const coolNotchesPreview = $derived(
		milkSystem === 'dual-carafe' && hasLines ? buildEvenNotches(effectiveCoolMax, lineCount) : []
	);

	const availableDrinks = $derived(
		allBuiltInDrinks.filter((d) => milkSystem === 'dual-carafe' || supportsColdMilk || d.carafe === 'hot')
	);

	const builtDraft = $derived.by<MachineTemplateDraft>(() => {
		const safeHotMax = Math.max(100, Math.min(2000, Math.round(hotMaxMl || 350)));
		const safeHotMin = Math.max(0, Math.min(safeHotMax - 20, Math.round(hotMinMl || 40)));
		const safeBuffer = Math.max(0, Math.min(80, Math.round(bufferMl || 15)));
		const safeMinDial = Math.max(0, Math.min(10, Math.round(grinderMin || 1)));
		const safeMaxDial = Math.max(safeMinDial + 1, Math.min(30, Math.round(grinderMax || 7)));
		const safeSettling = Math.max(1, Math.min(5, Math.round(settlingBrews || 3)));
		const effectiveCold = milkSystem === 'dual-carafe' ? true : supportsColdMilk;
		const validDrinkSet = new Set(availableDrinks.map((d) => d.id));
		const filteredDrinks = selectedDrinkIds.filter((id) => validDrinkSet.has(id));
		const tankNum = Number(waterTankLiters);
		const hopperNum = Number(beanHopperGrams);

		const hotCarafe = {
			id: 'hot' as const,
			name: milkSystem === 'intake-tube' ? 'Milk Jug / Tube' : milkSystem === 'dual-carafe' ? 'Hot Carafe' : 'Milk Carafe',
			lidLabel: milkSystem === 'intake-tube' ? 'Intake Tube' : milkSystem === 'dual-carafe' ? 'Hot Lid' : `${safeHotMax} ml`,
			maxMl: safeHotMax,
			minMl: hotNotchesPreview.length > 0 ? hotNotchesPreview[0] : safeHotMin,
			bufferMl: safeBuffer,
			notchesMl: hotNotchesPreview
		};

		const coolCarafe = {
			id: 'cool' as const,
			name: milkSystem === 'dual-carafe' ? 'Cool Carafe' : hotCarafe.name,
			lidLabel: milkSystem === 'dual-carafe' ? 'Cool Lid' : 'Unused',
			maxMl: effectiveCoolMax,
			minMl: coolNotchesPreview.length > 0 ? coolNotchesPreview[0] : Math.min(safeHotMin, Math.round(effectiveCoolMax * 0.2)),
			bufferMl: safeBuffer,
			notchesMl: coolNotchesPreview
		};

		return {
			...(initial?.id ? { id: initial.id } : {}),
			brand: brand.trim() || 'Custom',
			name: name.trim() || 'My Espresso Machine',
			milkSystem,
			directFromCarton: milkSystem === 'intake-tube' ? directFromCarton : false,
			defaultDisplayMode:
				milkSystem !== 'intake-tube' && hotNotchesPreview.length > 0 ? 'lines' : 'ml',
			grinderDial: grinderElectronic
				? { min: safeMinDial, max: safeMaxDial, step: grinderStep, settlingBrews: safeSettling, electronic: true }
				: { min: safeMinDial, max: safeMaxDial, step: grinderStep, settlingBrews: safeSettling },
			waterTankLiters: Number.isFinite(tankNum) && tankNum > 0 ? tankNum : undefined,
			beanHopperGrams: Number.isFinite(hopperNum) && hopperNum > 0 ? Math.round(hopperNum) : undefined,
			hotCarafe,
			coolCarafe,
			supportedDrinkIds: filteredDrinks.length > 0 ? filteredDrinks : ['cappuccino', 'latte-macchiato'],
			supportsColdMilk: effectiveCold,
			milkNotes: milkNotes.trim() || undefined
		};
	});

	$effect(() => {
		ondraftchange?.(builtDraft);
	});

	function chooseMilkSystem(next: MilkSystemType) {
		milkSystem = next;
		if (next === 'dual-carafe') {
			supportsColdMilk = true;
			directFromCarton = false;
			if (!selectedDrinkIds.some((id) => id.startsWith('iced-') || id === 'cold-milk')) {
				selectedDrinkIds = [...new Set([...selectedDrinkIds, 'iced-cappuccino', 'iced-latte-macchiato', 'iced-flat-white'])];
			}
		} else if (next === 'intake-tube') {
			hasLines = false;
			directFromCarton = true;
			if (hotMaxMl < 400) hotMaxMl = 500;
		} else {
			directFromCarton = false;
		}
	}

	function toggleDrink(drinkId: string) {
		if (selectedDrinkIds.includes(drinkId)) {
			if (selectedDrinkIds.length <= 1) return;
			selectedDrinkIds = selectedDrinkIds.filter((id) => id !== drinkId);
		} else {
			selectedDrinkIds = [...selectedDrinkIds, drinkId];
		}
	}

	function selectAllVisibleDrinks() {
		selectedDrinkIds = availableDrinks.filter((d) => d.id !== 'mylatte').map((d) => d.id);
	}

	function selectCoreDrinks() {
		selectedDrinkIds = defaultDrinksForSystem(milkSystem, supportsColdMilk);
	}

	function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		onsave?.(builtDraft);
	}
</script>

<form class="space-y-5" onsubmit={handleSubmit}>
	<!-- Live Visual Preview Hero -->
	<div class="card border border-primary-500/35 bg-surface-50-950/80 p-3.5 sm:p-4 flex flex-col sm:flex-row items-center gap-4">
		<div class="w-40 sm:w-44 shrink-0 rounded-xl overflow-hidden border border-surface-200-800 shadow-xs">
			<MachineVisual presetId="custom-machine" {milkSystem} class="w-full h-auto block" />
		</div>
		<div class="min-w-0 flex-1 space-y-1.5 text-center sm:text-left">
			<span class="badge preset-tonal-primary text-[10px] font-bold uppercase tracking-wider gap-1">
				<Sparkles class="h-3 w-3" />
				Live Template Preview
			</span>
			<h3 class="font-extrabold text-base sm:text-lg leading-tight truncate">
				{builtDraft.brand === 'Custom' ? builtDraft.name : `${builtDraft.brand} ${builtDraft.name}`}
			</h3>
			<div class="flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
				<span class="badge preset-tonal-surface text-[11px] font-semibold">
					{MILK_SYSTEM_LABELS[milkSystem].title}
				</span>
				<span class="badge preset-tonal-surface text-[11px] font-semibold tabular-nums">
					{milkSystem === 'intake-tube' && directFromCarton
						? 'Carton / Jug'
						: `${builtDraft.hotCarafe.maxMl} ml`}
				</span>
				<span class="badge preset-tonal-surface text-[11px] font-semibold tabular-nums">
					{grinderElectronic
						? 'Auto Grinder'
						: `Grinder ${builtDraft.grinderDial.min}–${builtDraft.grinderDial.max}`}
				</span>
				<span class="badge preset-tonal-primary text-[11px] font-semibold tabular-nums">
					{builtDraft.supportedDrinkIds.length} drinks
				</span>
			</div>
		</div>
	</div>

	<!-- 1. Brand & Model Name -->
	<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
		<label class="label space-y-1">
			<span class="label-text text-xs font-semibold">Brand Name</span>
			<input
				type="text"
				class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm font-medium"
				placeholder="e.g., De'Longhi, Philips, Jura, Sage..."
				bind:value={brand}
			/>
		</label>
		<label class="label space-y-1">
			<span class="label-text text-xs font-semibold">Machine Model</span>
			<input
				type="text"
				class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm font-medium"
				placeholder="e.g., Eletta Explore, LatteGo 5500, E8..."
				bind:value={name}
			/>
		</label>
	</div>

	<!-- 2. Visual Milk System Picker -->
	<div class="space-y-2">
		<span class="label-text text-xs font-semibold inline-flex items-center gap-1.5">
			<Milk class="h-3.5 w-3.5 text-primary-500" />
			<span>Milk System Type</span>
		</span>
		<div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
			{#each (['dual-carafe', 'single-carafe', 'intake-tube'] as const) as sys (sys)}
				{@const isSelected = milkSystem === sys}
				<button
					type="button"
					class="card border p-2 text-left space-y-2 cursor-pointer transition-all {isSelected
						? 'border-primary-500 bg-primary-500/12 ring-2 ring-primary-500/45 shadow-sm'
						: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
					onclick={() => chooseMilkSystem(sys)}
				>
					<div class="relative rounded-lg overflow-hidden">
						<MachineVisual presetId="custom-machine" milkSystem={sys} class="w-full h-auto block" />
						{#if isSelected}
							<span
								class="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full preset-filled-primary-500 ring-2 ring-white/80"
							>
								<Check class="h-3 w-3" />
							</span>
						{/if}
					</div>
					<div class="px-0.5">
						<p class="text-xs font-bold leading-snug">{MILK_SYSTEM_LABELS[sys].title}</p>
						<p class="text-[10px] text-surface-600-400 leading-snug mt-0.5">
							{MILK_SYSTEM_LABELS[sys].subtitle}
						</p>
					</div>
				</button>
			{/each}
		</div>

		<!-- System-specific quick toggles -->
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
			{#if milkSystem === 'intake-tube'}
				<Switch
					checked={directFromCarton}
					onCheckedChange={(e) => (directFromCarton = e.checked)}
					class="flex items-center justify-between gap-3 rounded-xl bg-surface-200-800/40 px-3 py-2 cursor-pointer"
				>
					<div>
						<Switch.Label class="text-xs font-semibold block">Draw direct from milk carton</Switch.Label>
						<span class="text-[10px] text-surface-600-400">No jug overflow cap — toggle anytime</span>
					</div>
					<Switch.Control class="w-10 h-5 shrink-0">
						<Switch.Thumb />
					</Switch.Control>
					<Switch.HiddenInput />
				</Switch>
			{/if}

			{#if milkSystem !== 'dual-carafe'}
				<Switch
					checked={supportsColdMilk}
					onCheckedChange={(e) => (supportsColdMilk = e.checked)}
					class="flex items-center justify-between gap-3 rounded-xl bg-surface-200-800/40 px-3 py-2 cursor-pointer"
				>
					<div>
						<Switch.Label class="text-xs font-semibold block">Makes iced / cold milk drinks</Switch.Label>
						<span class="text-[10px] text-surface-600-400">Shows Iced Cappuccino, Iced Latte, etc.</span>
					</div>
					<Switch.Control class="w-10 h-5 shrink-0">
						<Switch.Thumb />
					</Switch.Control>
					<Switch.HiddenInput />
				</Switch>
			{/if}
		</div>
	</div>

	<!-- 3. Milk Container Capacity & Optional Carafe Markings -->
	<div class="rounded-xl border border-surface-200-800 bg-surface-50-950/60 p-3.5 space-y-3">
		<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
			<label class="label space-y-1">
				<span class="label-text text-xs font-semibold">
					{milkSystem === 'intake-tube'
						? 'Milk Jug Capacity (ml)'
						: milkSystem === 'dual-carafe'
							? 'Hot Carafe MAX (ml)'
							: 'Carafe MAX (ml)'}
				</span>
				<input
					type="number"
					min="100"
					max="2000"
					step="5"
					class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums text-sm"
					bind:value={hotMaxMl}
				/>
			</label>
			<label class="label space-y-1">
				<span class="label-text text-xs font-semibold">MIN Intake Floor (ml)</span>
				<input
					type="number"
					min="0"
					max="200"
					step="5"
					class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums text-sm"
					bind:value={hotMinMl}
				/>
			</label>
			<label class="label space-y-1">
				<span class="label-text text-xs font-semibold">Safety Buffer (ml)</span>
				<input
					type="number"
					min="0"
					max="80"
					step="5"
					class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums text-sm"
					bind:value={bufferMl}
				/>
			</label>
		</div>

		{#if milkSystem === 'dual-carafe'}
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-surface-200-800/60">
				<Switch
					checked={separateCoolSize}
					onCheckedChange={(e) => (separateCoolSize = e.checked)}
					class="flex items-center gap-2.5 cursor-pointer"
				>
					<Switch.Control class="w-9 h-5 shrink-0">
						<Switch.Thumb />
					</Switch.Control>
					<Switch.Label class="text-xs font-semibold">Cool carafe has a different MAX size</Switch.Label>
					<Switch.HiddenInput />
				</Switch>
				{#if separateCoolSize}
					<label class="flex items-center gap-2 text-xs font-semibold">
						<span>Cool MAX (ml)</span>
						<input
							type="number"
							min="100"
							max="2000"
							step="5"
							class="input w-24 py-1 bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums text-sm"
							bind:value={coolMaxMl}
						/>
					</label>
				{/if}
			</div>
		{/if}

		{#if milkSystem !== 'intake-tube'}
			<div class="pt-1 border-t border-surface-200-800/60 space-y-2">
				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
					<Switch
						checked={hasLines}
						onCheckedChange={(e) => (hasLines = e.checked)}
						class="flex items-center gap-2.5 cursor-pointer"
					>
						<Switch.Control class="w-9 h-5 shrink-0">
							<Switch.Thumb />
						</Switch.Control>
						<Switch.Label class="text-xs font-semibold">Carafe has numbered markings on the side</Switch.Label>
						<Switch.HiddenInput />
					</Switch>

					{#if hasLines}
						<div class="flex items-center gap-1.5 text-xs">
							<span class="text-surface-600-400 font-semibold">Lines before MAX:</span>
							{#each [2, 3, 4, 5, 6] as n (n)}
								<button
									type="button"
									class="btn btn-xs px-2 tabular-nums font-bold {lineCount === n
										? 'preset-filled-primary-500'
										: 'preset-tonal-surface'}"
									onclick={() => (lineCount = n)}
								>
									{n}
								</button>
							{/each}
						</div>
					{/if}
				</div>

				{#if hasLines && hotNotchesPreview.length > 0}
					<p class="text-[11px] text-surface-600-400 tabular-nums">
						Auto-spaced lines: {hotNotchesPreview.map((v, i) => `Line ${i + 1} ≈ ${v} ml`).join(' · ')} · MAX = {hotMaxMl} ml
					</p>
				{/if}
			</div>
		{/if}
	</div>

	<!-- 4. Grinder Dial Range -->
	<div class="rounded-xl border border-surface-200-800 bg-surface-50-950/60 p-3.5 space-y-3">
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
			<span class="text-xs font-semibold inline-flex items-center gap-1.5">
				<Gauge class="h-3.5 w-3.5 text-primary-500" />
				<span>Grinder Dial Settings</span>
			</span>
			<Switch
				checked={grinderElectronic}
				onCheckedChange={(e) => (grinderElectronic = e.checked)}
				class="flex items-center gap-2 cursor-pointer"
			>
				<Switch.Control class="w-9 h-5 shrink-0">
					<Switch.Thumb />
				</Switch.Control>
				<Switch.Label class="text-[11px] font-semibold">Electronic auto-adjusting grinder</Switch.Label>
				<Switch.HiddenInput />
			</Switch>
		</div>

		<div class="flex flex-wrap items-center gap-1.5 text-[11px]">
			<span class="text-surface-600-400 font-semibold mr-1">Common dials:</span>
			{#each [
				{ label: '1–5 (1.0)', max: 5, step: 1 as const },
				{ label: '1–6 (1.0)', max: 6, step: 1 as const },
				{ label: '1–7 (0.5)', max: 7, step: 0.5 as const },
				{ label: '1–12 (1.0)', max: 12, step: 1 as const }
			] as quick (quick.label)}
				<button
					type="button"
					class="badge cursor-pointer font-semibold transition-colors {grinderMax === quick.max &&
					grinderStep === quick.step &&
					grinderMin === 1
						? 'preset-filled-primary-500'
						: 'preset-tonal-surface hover:bg-surface-200-800'}"
					onclick={() => {
						grinderMin = 1;
						grinderMax = quick.max;
						grinderStep = quick.step;
					}}
				>
					{quick.label}
				</button>
			{/each}
		</div>

		<div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
			<label class="label space-y-1">
				<span class="label-text text-[11px] font-semibold">Finest (Min)</span>
				<input
					type="number"
					min="0"
					max="10"
					class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums text-sm"
					bind:value={grinderMin}
				/>
			</label>
			<label class="label space-y-1">
				<span class="label-text text-[11px] font-semibold">Coarsest (Max)</span>
				<input
					type="number"
					min="2"
					max="30"
					class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums text-sm"
					bind:value={grinderMax}
				/>
			</label>
			<div class="space-y-1">
				<span class="label-text text-[11px] font-semibold block">Step Size</span>
				<div class="grid grid-cols-2 gap-1">
					<button
						type="button"
						class="btn btn-sm text-xs font-semibold {grinderStep === 0.5
							? 'preset-filled-primary-500'
							: 'preset-tonal-surface'}"
						onclick={() => (grinderStep = 0.5)}
					>
						0.5
					</button>
					<button
						type="button"
						class="btn btn-sm text-xs font-semibold {grinderStep === 1
							? 'preset-filled-primary-500'
							: 'preset-tonal-surface'}"
						onclick={() => (grinderStep = 1)}
					>
						1.0
					</button>
				</div>
			</div>
			<label class="label space-y-1">
				<span class="label-text text-[11px] font-semibold">Settling Brews</span>
				<input
					type="number"
					min="1"
					max="5"
					class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums text-sm"
					bind:value={settlingBrews}
				/>
			</label>
		</div>
	</div>

	<!-- 5. Supported Milk Drinks Picker -->
	<div class="space-y-2">
		<div class="flex items-center justify-between gap-2 flex-wrap">
			<span class="text-xs font-semibold inline-flex items-center gap-1.5">
				<Coffee class="h-3.5 w-3.5 text-primary-500" />
				<span>Milk Drinks Your Machine Serves</span>
			</span>
			<div class="flex items-center gap-2 text-[11px]">
				<button
					type="button"
					class="text-primary-500 hover:underline font-semibold cursor-pointer"
					onclick={selectCoreDrinks}
				>
					Core
				</button>
				<span class="text-surface-400">·</span>
				<button
					type="button"
					class="text-primary-500 hover:underline font-semibold cursor-pointer"
					onclick={selectAllVisibleDrinks}
				>
					Select All
				</button>
			</div>
		</div>

		<div class="flex flex-wrap gap-1.5">
			{#each availableDrinks as drink (drink.id)}
				{@const isOn = selectedDrinkIds.includes(drink.id)}
				<button
					type="button"
					class="badge px-2.5 py-1.5 text-xs font-semibold gap-1.5 cursor-pointer transition-all border {isOn
						? drink.carafe === 'hot'
							? 'preset-filled-primary-500 border-primary-500'
							: 'preset-filled-secondary-500 border-secondary-500'
						: 'preset-tonal-surface border-surface-200-800 opacity-75 hover:opacity-100'}"
					onclick={() => toggleDrink(drink.id)}
					aria-pressed={isOn}
				>
					{#if drink.carafe === 'cool'}
						<Snowflake class="h-3 w-3" />
					{:else}
						<Flame class="h-3 w-3" />
					{/if}
					<span>{drink.name}</span>
					{#if isOn}
						<Check class="h-3 w-3" />
					{/if}
				</button>
			{/each}
		</div>
	</div>

	<!-- 6. Optional Capacities & Notes -->
	<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
		<label class="label space-y-1">
			<span class="label-text text-[11px] font-semibold">Water Tank (L, optional)</span>
			<input
				type="number"
				min="0.5"
				max="5"
				step="0.1"
				class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
				placeholder="e.g., 1.8"
				bind:value={waterTankLiters}
			/>
		</label>
		<label class="label space-y-1">
			<span class="label-text text-[11px] font-semibold">Bean Hopper (g, optional)</span>
			<input
				type="number"
				min="50"
				max="1000"
				step="10"
				class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
				placeholder="e.g., 250"
				bind:value={beanHopperGrams}
			/>
		</label>
		<label class="label space-y-1">
			<span class="label-text text-[11px] font-semibold">Milk Care Note (optional)</span>
			<input
				type="text"
				class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
				placeholder="e.g., Steam rinse after pouring"
				bind:value={milkNotes}
			/>
		</label>
	</div>

	{#if !inline}
		<div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-surface-200-800">
			{#if onexport}
				<button
					type="button"
					class="btn btn-sm preset-tonal-surface text-xs font-semibold"
					onclick={() => onexport?.(builtDraft)}
				>
					<Download class="h-3.5 w-3.5" />
					<span>Export JSON</span>
				</button>
			{:else}
				<span></span>
			{/if}

			<div class="flex items-center gap-2">
				{#if oncancel}
					<button type="button" class="btn btn-sm preset-tonal-surface font-semibold" onclick={oncancel}>
						<X class="h-4 w-4" />
						<span>Cancel</span>
					</button>
				{/if}
				<button type="submit" class="btn btn-sm preset-filled-primary-500 font-bold">
					<Check class="h-4 w-4" />
					<span>{initial ? 'Save Template' : 'Create & Activate'}</span>
				</button>
			</div>
		</div>
	{/if}
</form>
