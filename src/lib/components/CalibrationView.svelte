<script lang="ts">
	import { Accordion, SegmentedControl } from '@skeletonlabs/skeleton-svelte';
	import {
		ArrowRight,
		Beaker,
		CheckCircle2,
		ChevronDown,
		Flame,
		History,
		Ruler,
		Scale,
		Snowflake
	} from 'lucide-svelte';
	import DrinkVisual from '$lib/components/DrinkVisual.svelte';
	import GrinderDialInView from '$lib/components/GrinderDialInView.svelte';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		DRINK_SIZES,
		MILK_DENSITY_PRESETS,
		type CalibrationMergeMode,
		type CalibrationMethod,
		type DrinkSize
	} from '$lib/types/domain';
	import {
		computeLineCalibration,
		computeVolumeCalibration,
		computeWeightCalibration,
		mergeCalibration
	} from '$lib/utils/calibration';
	import { formatCarafeLineLabel, formatLineAmount, getSortedNotches } from '$lib/utils/carafe';
	import { formatShortUnit, formatVolume, fromDisplayVolume, toDisplayVolume } from '$lib/utils/units';

	const unit = $derived(appStore.state.settings.unit);
	const displayMode = $derived(appStore.state.settings.displayMode);
	const machine = $derived(appStore.state.machine);
	const dial = $derived(machine.grinderDial);
	const isDualCarafe = $derived(machine.milkSystem === 'dual-carafe');
	const isSingleCarafe = $derived(machine.milkSystem === 'single-carafe');
	const isIntakeTube = $derived(machine.milkSystem === 'intake-tube');

	let selectedDrinkId = $state(appStore.state.drinks[0]?.id ?? 'cappuccino');
	let selectedSize = $state<DrinkSize>('M');
	let method = $state<CalibrationMethod>('lines');
	let mergeMode = $state<CalibrationMergeMode>('average');

	// Carafe Line inputs (1..5, MAX = 6)
	let startLine = $state(4);
	let endLine = $state(1.5);

	// Volume inputs (in active display unit)
	let pouredDisplay = $state(200);
	let leftoverDisplay = $state(75);

	// Weight inputs (always in grams)
	let beforeGrams = $state(420);
	let afterGrams = $state(295);
	let density = $state(appStore.state.settings.milkDensity);
	let calNotes = $state('');

	// Sync when jumped here from Brew Bar or Recipes
	$effect(() => {
		const target = appStore.calibrateTarget;
		if (target) {
			selectedDrinkId = target.drinkId;
			selectedSize = target.size;
			appStore.calibrateTarget = null;
		}
	});

	// Keep default poured value sensible when unit toggles
	let lastUnit = $state(appStore.state.settings.unit);
	$effect(() => {
		if (unit !== lastUnit) {
			const pouredMl = fromDisplayVolume(pouredDisplay, lastUnit);
			const leftMl = fromDisplayVolume(leftoverDisplay, lastUnit);
			pouredDisplay = toDisplayVolume(pouredMl, unit);
			leftoverDisplay = toDisplayVolume(leftMl, unit);
			lastUnit = unit;
		}
	});

	const visibleDrinks = $derived(appStore.visibleDrinks);

	const selectedDrink = $derived(
		visibleDrinks.find((d) => d.id === selectedDrinkId) ?? visibleDrinks[0] ?? appStore.state.drinks[0]
	);

	const currentEntry = $derived(selectedDrink?.sizes[selectedSize]);
	const carafe = $derived(
		selectedDrink
			? appStore.state.carafes[isDualCarafe ? selectedDrink.carafe : 'hot']
			: appStore.state.carafes.hot
	);

	const sortedNotches = $derived(getSortedNotches(carafe));
	const hasNotches = $derived(!isIntakeTube && sortedNotches.length > 0);
	const useLines = $derived(displayMode === 'lines' && hasNotches);
	const maxLineNumber = $derived(sortedNotches.length + 1);

	$effect(() => {
		if (!hasNotches && method === 'lines') {
			method = 'volume';
		}
	});

	const calculation = $derived.by(() => {
		if (method === 'lines' && hasNotches) {
			return computeLineCalibration(Number(startLine), Number(endLine), carafe);
		}
		if (method === 'volume' || method === 'lines') {
			const pouredMl = fromDisplayVolume(Number(pouredDisplay), unit);
			const leftoverMl = fromDisplayVolume(Number(leftoverDisplay), unit);
			return computeVolumeCalibration(pouredMl, leftoverMl);
		}
		return computeWeightCalibration(Number(beforeGrams), Number(afterGrams), Number(density));
	});

	const previewMerged = $derived(
		calculation.valid && currentEntry
			? mergeCalibration(currentEntry, calculation.measuredMl, mergeMode)
			: null
	);

	const deltaMl = $derived(
		calculation.valid && currentEntry ? calculation.measuredMl - currentEntry.ml : 0
	);

	function handleSave() {
		if (!selectedDrink || !calculation.valid) return;
		appStore.applyCalibration(
			selectedDrink.id,
			selectedSize,
			calculation.measuredMl,
			method,
			mergeMode,
			calNotes
		);
		calNotes = '';
	}
</script>

<div class="space-y-5">
	<!-- Calibrate Mode Header & Switcher -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
		<div>
			<h2 class="text-xl font-bold tracking-tight">
				{appStore.calibrateSubTab === 'milk' ? 'Milk Calibration Wizard' : 'Grinder Dial-In Helper'}
			</h2>
			<p class="text-xs sm:text-sm text-surface-600-400">
				{#if appStore.calibrateSubTab === 'milk'}
					Measure one brew on your espresso machine and let BaristaPilot dial in exact milk usage automatically.
				{:else}
					Time and diagnose espresso shots to find the ideal {dial.min}–{dial.max} burr setting for each bag of beans.
				{/if}
			</p>
		</div>

		<SegmentedControl
			value={appStore.calibrateSubTab}
			onValueChange={(e) => {
				if (e.value === 'milk' || e.value === 'grinder') {
					appStore.calibrateSubTab = e.value;
				}
			}}
			aria-label="Calibration mode"
		>
			<SegmentedControl.Control
				class="grid grid-cols-2 sm:inline-flex bg-surface-100-900 border border-surface-200-800 p-1 rounded-xl w-full sm:w-auto"
			>
				<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-lg" />
				<SegmentedControl.Item value="milk" class="px-3 py-1.5 text-xs font-semibold cursor-pointer text-center">
					<SegmentedControl.ItemText>Milk Volumes</SegmentedControl.ItemText>
					<SegmentedControl.ItemHiddenInput />
				</SegmentedControl.Item>
				<SegmentedControl.Item value="grinder" class="px-3 py-1.5 text-xs font-semibold cursor-pointer text-center">
					<SegmentedControl.ItemText>
						Grinder Dial-In{#if appStore.activeBean.settlingBrewsRemaining > 0} ({appStore.activeBean.settlingBrewsRemaining}){/if}
					</SegmentedControl.ItemText>
					<SegmentedControl.ItemHiddenInput />
				</SegmentedControl.Item>
			</SegmentedControl.Control>
		</SegmentedControl>
	</div>

	{#if appStore.calibrateSubTab === 'grinder'}
		<GrinderDialInView />
	{:else}
		<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
			<!-- LEFT: Guided 3-Step Calibration Wizard -->
			<section class="lg:col-span-7 space-y-5">

		<!-- Step 1: Select Drink & Size -->
		<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-4">
			<div class="flex items-center gap-2">
				<span class="badge preset-filled-primary-500 text-xs font-bold">Step 1</span>
				<h3 class="font-bold text-sm sm:text-base">Choose Drink &amp; Size</h3>
			</div>

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
				<label class="label space-y-1">
					<span class="label-text text-xs font-semibold">Drink Recipe</span>
					<select
						class="select bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
						bind:value={selectedDrinkId}
					>
						{#each visibleDrinks as d (d.id)}
							<option value={d.id}>
								{d.name}{isDualCarafe ? ` (${d.carafe === 'hot' ? 'Hot' : 'Cool'})` : ''}
							</option>
						{/each}
					</select>
				</label>

				<div class="space-y-1">
					<span class="label-text text-xs font-semibold block">Machine Drink Size</span>
					<SegmentedControl
						value={selectedSize}
						onValueChange={(e) => {
							if (e.value && DRINK_SIZES.includes(e.value as DrinkSize)) {
								selectedSize = e.value as DrinkSize;
							}
						}}
					>
						<SegmentedControl.Control
							class="grid grid-cols-4 bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg w-full"
						>
							<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
							{#each DRINK_SIZES as sz (sz)}
								<SegmentedControl.Item value={sz} class="py-1.5 text-xs font-bold cursor-pointer text-center">
									<SegmentedControl.ItemText>{sz}</SegmentedControl.ItemText>
									<SegmentedControl.ItemHiddenInput />
								</SegmentedControl.Item>
							{/each}
						</SegmentedControl.Control>
					</SegmentedControl>
				</div>
			</div>

			{#if selectedDrink && currentEntry}
				<div
					class="rounded-xl bg-surface-200-800/50 border border-surface-300-700/50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
				>
					<div class="flex items-center gap-3 min-w-0">
						<div
							class="rounded-lg bg-surface-100-900/75 border border-surface-300-700/50 p-1 flex items-center justify-center shrink-0"
						>
							<DrinkVisual drink={selectedDrink} size={selectedSize} class="w-14 h-14 sm:w-16 sm:h-16" />
						</div>
						<div class="flex items-center gap-2 min-w-0">
							{#if !isDualCarafe || selectedDrink.carafe === 'hot'}
								<Flame class="h-4 w-4 text-primary-500 shrink-0" />
							{:else}
								<Snowflake class="h-4 w-4 text-secondary-500 shrink-0" />
							{/if}
							<span>
								Current stored value for <strong>{selectedDrink.name} ({selectedSize})</strong>:
							</span>
						</div>
					</div>
					<div class="flex items-center gap-2">
						{#if currentEntry.calibrated}
							<span class="font-bold text-sm tabular-nums">
								{useLines
									? formatLineAmount(currentEntry.ml, carafe)
									: formatVolume(currentEntry.ml, unit)}
							</span>
							{#if useLines}
								<span class="text-xs text-surface-500 tabular-nums">
									(~{formatVolume(currentEntry.ml, unit)})
								</span>
							{/if}
							<span class="badge preset-tonal-success text-[10px] font-semibold">
								Verified ({currentEntry.calibrationCount}×)
							</span>
						{:else}
							<span class="font-bold text-sm">Fill to MAX</span>
							<span class="badge preset-tonal-warning text-[10px] font-semibold">Unverified</span>
						{/if}
					</div>
				</div>
			{/if}
		</div>

		<!-- Step 2: Measurement Input -->
		<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-4">
			<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
				<div class="flex items-center gap-2">
					<span class="badge preset-filled-primary-500 text-xs font-bold">Step 2</span>
					<h3 class="font-bold text-sm sm:text-base">Enter Measurement</h3>
				</div>

				<SegmentedControl
					value={method}
					onValueChange={(e) => {
						if (e.value === 'lines' || e.value === 'volume' || e.value === 'weight') method = e.value;
					}}
				>
					<SegmentedControl.Control class="bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg">
						<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
						{#if hasNotches}
							<SegmentedControl.Item value="lines" class="px-2.5 py-1 text-xs font-semibold cursor-pointer">
								<SegmentedControl.ItemText>Carafe Lines</SegmentedControl.ItemText>
								<SegmentedControl.ItemHiddenInput />
							</SegmentedControl.Item>
						{/if}
						<SegmentedControl.Item value="volume" class="px-2.5 py-1 text-xs font-semibold cursor-pointer">
							<SegmentedControl.ItemText>Volume ({formatShortUnit(unit)})</SegmentedControl.ItemText>
							<SegmentedControl.ItemHiddenInput />
						</SegmentedControl.Item>
						<SegmentedControl.Item value="weight" class="px-2.5 py-1 text-xs font-semibold cursor-pointer">
							<SegmentedControl.ItemText>Scale (g)</SegmentedControl.ItemText>
							<SegmentedControl.ItemHiddenInput />
						</SegmentedControl.Item>
					</SegmentedControl.Control>
				</SegmentedControl>
			</div>

			{#if method === 'lines' && hasNotches}
				<p class="text-xs text-surface-600-400">
					No measuring cup needed! Fill your {carafe.name} to a numbered line (1–{maxLineNumber - 1}, or {maxLineNumber} for MAX), brew the drink, and enter the nearest ½ line it dropped to.
				</p>
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">
							Filled To (Line 1–{maxLineNumber - 1}, MAX = {maxLineNumber})
						</span>
						<input
							type="number"
							min="0.5"
							max={maxLineNumber}
							step="0.5"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-base font-semibold"
							bind:value={startLine}
						/>
					</label>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">
							Leftover Level After Brew (0–{maxLineNumber})
						</span>
						<input
							type="number"
							min="0"
							max={maxLineNumber}
							step="0.5"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-base font-semibold"
							bind:value={endLine}
						/>
					</label>
				</div>
			{:else if method === 'volume' || method === 'lines'}
				<p class="text-xs text-surface-600-400">
					Pour a known amount into your {isIntakeTube ? 'milk jug' : 'carafe'}, brew the drink, then measure what’s left.
				</p>
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">
							Starting Milk Poured ({formatShortUnit(unit)})
						</span>
						<input
							type="number"
							min="1"
							step={unit === 'oz' ? '0.1' : '1'}
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-base font-semibold"
							bind:value={pouredDisplay}
						/>
					</label>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">
							Leftover Milk Remaining ({formatShortUnit(unit)})
						</span>
						<input
							type="number"
							min="0"
							step={unit === 'oz' ? '0.1' : '1'}
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-base font-semibold"
							bind:value={leftoverDisplay}
						/>
					</label>
				</div>
			{:else}
				<p class="text-xs text-surface-600-400">
					Weigh the milk {isIntakeTube ? 'jug or carton' : carafe.name} before and after brewing. Subtracting cancels out the container weight automatically.
				</p>
				<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Weight Before (g)</span>
						<input
							type="number"
							min="1"
							step="1"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-base font-semibold"
							bind:value={beforeGrams}
						/>
					</label>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Weight After (g)</span>
						<input
							type="number"
							min="0"
							step="1"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-base font-semibold"
							bind:value={afterGrams}
						/>
					</label>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Milk Type Density</span>
						<select
							class="select bg-surface-50-950 border-surface-200-800 rounded-lg text-xs py-2.5"
							bind:value={density}
						>
							{#each MILK_DENSITY_PRESETS as preset (preset.id)}
								<option value={preset.density}>{preset.label}</option>
							{/each}
						</select>
					</label>
				</div>
			{/if}

			<label class="label space-y-1">
				<span class="label-text text-xs font-semibold">Optional Note</span>
				<input
					type="text"
					class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
					placeholder="e.g., Whole milk, froth dial on Dense"
					bind:value={calNotes}
				/>
			</label>
		</div>
	</section>

	<!-- RIGHT: Step 3 Live Preview & Calibration History -->
	<aside class="lg:col-span-5 space-y-5">
		<div class="card border border-primary-500/40 bg-surface-100-900/80 p-5 space-y-4">
			<div class="flex items-center gap-2">
				<span class="badge preset-filled-primary-500 text-xs font-bold">Step 3</span>
				<h3 class="font-bold text-base">Review &amp; Apply</h3>
			</div>

			{#if calculation.valid && previewMerged && currentEntry}
				<div class="rounded-xl bg-surface-200-800/60 p-4 space-y-3">
					<div class="flex items-center justify-between gap-2">
						<div>
							<p class="text-[11px] uppercase tracking-wider text-surface-600-400 font-semibold">
								Measured Used
							</p>
							<p class="text-3xl font-extrabold tabular-nums text-primary-600-400">
								{useLines
									? formatLineAmount(calculation.measuredMl, carafe)
									: formatVolume(calculation.measuredMl, unit)}
							</p>
							{#if hasNotches}
								<p class="text-xs font-semibold text-surface-600-400 tabular-nums">
									{#if useLines}
										≈ {formatVolume(calculation.measuredMl, unit)} on {carafe.name}
									{:else}
										≈ {formatCarafeLineLabel(calculation.measuredMl, carafe)} on {carafe.name}
									{/if}
								</p>
							{/if}
						</div>

						<div class="text-right">
							<p class="text-[11px] uppercase tracking-wider text-surface-600-400 font-semibold">
								vs Current
							</p>
							<span
								class="badge text-xs font-bold tabular-nums {deltaMl === 0
									? 'preset-tonal-success'
									: 'preset-tonal-primary'}"
							>
								{deltaMl > 0 ? '+' : ''}{formatVolume(deltaMl, unit)}
							</span>
						</div>
					</div>

					<div class="flex items-center justify-between text-xs pt-2 border-t border-surface-300-700/60 tabular-nums">
						<span class="text-surface-600-400">Saved result:</span>
						<span class="flex items-center gap-1.5 font-bold">
							<span>
								{useLines
									? formatLineAmount(currentEntry.ml, carafe)
									: formatVolume(currentEntry.ml, unit)}
							</span>
							<ArrowRight class="h-3.5 w-3.5 text-primary-500" />
							<span class="text-success-600-400">
								{useLines
									? formatLineAmount(previewMerged.ml, carafe)
									: formatVolume(previewMerged.ml, unit)}
							</span>
						</span>
					</div>
				</div>

				{#if currentEntry.calibrated}
					<div class="space-y-1.5">
						<span class="text-xs font-semibold text-surface-600-400 block">
							Combine with previous {currentEntry.calibrationCount}× calibration(s)
						</span>
						<SegmentedControl
							value={mergeMode}
							onValueChange={(e) => {
								if (e.value === 'average' || e.value === 'replace') mergeMode = e.value;
							}}
						>
							<SegmentedControl.Control
								class="grid grid-cols-2 bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg w-full"
							>
								<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
								<SegmentedControl.Item value="average" class="py-1.5 text-xs font-semibold cursor-pointer text-center">
									<SegmentedControl.ItemText>Rolling Average</SegmentedControl.ItemText>
									<SegmentedControl.ItemHiddenInput />
								</SegmentedControl.Item>
								<SegmentedControl.Item value="replace" class="py-1.5 text-xs font-semibold cursor-pointer text-center">
									<SegmentedControl.ItemText>Replace Exactly</SegmentedControl.ItemText>
									<SegmentedControl.ItemHiddenInput />
								</SegmentedControl.Item>
							</SegmentedControl.Control>
						</SegmentedControl>
					</div>
				{/if}

				<button
					type="button"
					class="btn preset-filled-primary-500 w-full font-bold"
					onclick={handleSave}
				>
					<CheckCircle2 class="h-4 w-4" />
					<span>Save Calibrated Volume</span>
				</button>
			{:else}
				<div class="rounded-xl preset-tonal-warning p-4 text-xs font-medium">
					{calculation.error ?? 'Enter your before and after amounts to compute milk usage.'}
				</div>
			{/if}
		</div>

		<!-- Calibration History Accordion -->
		<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4">
			<Accordion collapsible defaultValue={appStore.state.calibrationLog.length > 0 ? ['history'] : []}>
				<Accordion.Item value="history">
					<Accordion.ItemTrigger
						class="w-full flex items-center justify-between gap-2 py-1 font-bold text-sm cursor-pointer"
					>
						<span class="flex items-center gap-2">
							<History class="h-4 w-4 text-primary-500" />
							<span>Calibration History ({appStore.state.calibrationLog.length})</span>
						</span>
						<Accordion.ItemIndicator>
							<ChevronDown class="h-4 w-4 transition-transform" />
						</Accordion.ItemIndicator>
					</Accordion.ItemTrigger>
					<Accordion.ItemContent class="pt-3">
						{#if appStore.state.calibrationLog.length === 0}
							<p class="text-xs text-surface-600-400">
								No calibrations logged yet. Your verified measurements will appear here.
							</p>
						{:else}
							<ul class="divide-y divide-surface-200-800/70 max-h-72 overflow-y-auto pr-1">
								{#each appStore.state.calibrationLog as entry (entry.id)}
									<li class="py-2.5 text-xs space-y-1">
										<div class="flex items-center justify-between gap-2">
											<span class="font-bold">
												{entry.drinkName} ({entry.size})
											</span>
											<span class="badge preset-tonal-success tabular-nums font-semibold">
												{formatVolume(entry.appliedMl, unit)}
											</span>
										</div>
										<div class="flex items-center justify-between text-[11px] text-surface-600-400">
											<span class="inline-flex items-center gap-1">
												{#if entry.method === 'weight'}
													<Scale class="h-3 w-3" /> Scale
												{:else if entry.method === 'lines'}
													<Ruler class="h-3 w-3" /> Lines
												{:else}
													<Beaker class="h-3 w-3" /> Volume
												{/if}
												· Measured {formatVolume(entry.measuredMl, unit)}
											</span>
											<span>{new Date(entry.timestamp).toLocaleDateString()}</span>
										</div>
										{#if entry.notes}
											<p class="text-[11px] italic text-surface-500">“{entry.notes}”</p>
										{/if}
									</li>
								{/each}
							</ul>
						{/if}
					</Accordion.ItemContent>
				</Accordion.Item>
			</Accordion>
		</div>
	</aside>
		</div>
	{/if}
</div>
