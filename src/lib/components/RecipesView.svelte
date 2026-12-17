<script lang="ts">
	import { SegmentedControl } from '@skeletonlabs/skeleton-svelte';
	import {
		Check,
		Coffee,
		Edit3,
		Flame,
		Plus,
		RotateCcw,
		Scale,
		Snowflake,
		Trash2
	} from 'lucide-svelte';
	import DrinkEditorDialog from '$lib/components/DrinkEditorDialog.svelte';
	import DrinkVisual from '$lib/components/DrinkVisual.svelte';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		DRINK_SIZES,
		FROTH_LABELS,
		type CarafeId,
		type DrinkRecipe,
		type DrinkSize
	} from '$lib/types/domain';
	import { formatLineAmount } from '$lib/utils/carafe';
	import { formatVolume } from '$lib/utils/units';

	let filter = $state<'all' | CarafeId>('all');
	let editorOpen = $state(false);
	let editingDrink = $state<DrinkRecipe | null>(null);
	let hoveredSizes = $state<Record<string, DrinkSize | undefined>>({});

	const unit = $derived(appStore.state.settings.unit);
	const displayMode = $derived(appStore.state.settings.displayMode);
	const milkSystem = $derived(appStore.state.machine.milkSystem);
	const isDualCarafe = $derived(milkSystem === 'dual-carafe');
	const isSingleCarafe = $derived(milkSystem === 'single-carafe');
	const isIntakeTube = $derived(milkSystem === 'intake-tube');

	function canUseLines(carafeId: CarafeId): boolean {
		if (displayMode !== 'lines' || isIntakeTube) return false;
		const cfg = appStore.state.carafes[isDualCarafe ? carafeId : 'hot'];
		return cfg.notchesMl.length > 0;
	}

	function formatAmount(ml: number, carafeId: CarafeId): string {
		const targetCarafe = appStore.state.carafes[isDualCarafe ? carafeId : 'hot'];
		return canUseLines(carafeId)
			? formatLineAmount(ml, targetCarafe)
			: formatVolume(ml, unit);
	}

	const visibleDrinks = $derived(appStore.visibleDrinks);
	const hasColdDrinks = $derived(visibleDrinks.some((d) => d.carafe === 'cool'));

	const drinks = $derived(
		visibleDrinks.filter((d) => !hasColdDrinks || filter === 'all' || d.carafe === filter)
	);

	function openAdd() {
		editingDrink = null;
		editorOpen = true;
	}

	function openEdit(drink: DrinkRecipe) {
		editingDrink = drink;
		editorOpen = true;
	}
</script>

<div class="space-y-5">
	<!-- Header Toolbar -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Drink Recipes &amp; Milk Matrix</h2>
			<p class="text-xs sm:text-sm text-surface-600-400">
				Tailored to your <strong>{appStore.state.machine.name}</strong>. Edit S / M / L / XL milk usage, froth presets, or add custom recipes.
			</p>
		</div>

		<div class="flex items-center gap-2 flex-wrap">
			<button type="button" class="btn btn-sm preset-tonal-surface" onclick={() => appStore.resetDrinksToDefaults()}>
				<RotateCcw class="h-3.5 w-3.5" />
				<span>Reset Defaults</span>
			</button>
			<button type="button" class="btn btn-sm preset-filled-primary-500 font-semibold" onclick={openAdd}>
				<Plus class="h-4 w-4" />
				<span>New Drink</span>
			</button>
		</div>
	</div>

	<!-- Filter (when machine supports both Hot & Iced milk drinks) -->
	{#if hasColdDrinks}
		<SegmentedControl
			value={filter}
			onValueChange={(e) => {
				if (e.value === 'all' || e.value === 'hot' || e.value === 'cool') filter = e.value;
			}}
		>
			<SegmentedControl.Control
				class="grid grid-cols-3 sm:inline-flex bg-surface-100-900 border border-surface-200-800 p-1 rounded-xl w-full sm:w-auto"
			>
				<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-lg" />
				<SegmentedControl.Item value="all" class="px-2 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer text-center">
					<SegmentedControl.ItemText>All ({visibleDrinks.length})</SegmentedControl.ItemText>
					<SegmentedControl.ItemHiddenInput />
				</SegmentedControl.Item>
				<SegmentedControl.Item value="hot" class="px-2 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer text-center">
					<SegmentedControl.ItemText>Hot Carafe</SegmentedControl.ItemText>
					<SegmentedControl.ItemHiddenInput />
				</SegmentedControl.Item>
				<SegmentedControl.Item value="cool" class="px-2 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer text-center">
					<SegmentedControl.ItemText>Cool Carafe</SegmentedControl.ItemText>
					<SegmentedControl.ItemHiddenInput />
				</SegmentedControl.Item>
			</SegmentedControl.Control>
		</SegmentedControl>
	{/if}

	<!-- Recipe Cards -->
	<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
		{#each drinks as drink (drink.id)}
			{@const isHot = drink.carafe === 'hot'}
			{@const useLinesForDrink = canUseLines(drink.carafe)}
			{@const previewSize = hoveredSizes[drink.id] ?? drink.defaultSize}
			<article class="card border border-surface-200-800 bg-surface-100-900/75 p-3 space-y-2.5">
				<div class="flex items-start justify-between gap-2">
					<div class="flex items-center gap-2.5 min-w-0">
						<div
							class="rounded-lg bg-surface-200-800/45 border border-surface-200-800/70 p-1 flex items-center justify-center shrink-0"
						>
							<DrinkVisual {drink} size={previewSize} class="w-12 h-12 sm:w-14 sm:h-14" />
						</div>

						<div class="space-y-0.5 min-w-0">
							<div class="flex items-center gap-1.5 flex-wrap">
								<h3 class="font-bold text-sm leading-tight">{drink.name}</h3>
								{#if isDualCarafe}
									<span
										class="badge text-[9px] font-semibold px-1.5 py-0 gap-0.5 {isHot
											? 'preset-tonal-primary'
											: 'preset-tonal-secondary'}"
									>
										{#if isHot}
											<Flame class="h-2.5 w-2.5" />
											Hot
										{:else}
											<Snowflake class="h-2.5 w-2.5" />
											Cool
										{/if}
									</span>
								{/if}
								{#if drink.isCustom}
									<span class="badge preset-tonal-tertiary text-[9px] px-1.5 py-0">Custom</span>
								{/if}
							</div>

							<div class="flex items-center gap-2 flex-wrap text-[11px] text-surface-600-400">
								<span><strong>{FROTH_LABELS[drink.frothLevel].replace(/^(MIN|MED|MAX):\s/, '')}</strong></span>
								<span class="inline-flex items-center gap-0.5" title="Aroma intensity">
									<Coffee class="h-3 w-3 text-primary-500" />
									{drink.aromaLevel}/5
								</span>
								{#if drink.iceGrams}
									<span>Ice: {drink.iceGrams}g</span>
								{/if}
								{#if drink.recommendedMugMl}
									<span>{drink.recommendedMugMl} ml</span>
								{/if}
							</div>
						</div>
					</div>

					<div class="flex items-center gap-0.5 shrink-0">
						<button
							type="button"
							class="btn-icon btn-icon-xs preset-tonal-surface"
							onclick={() => openEdit(drink)}
							title="Edit recipe"
							aria-label="Edit {drink.name}"
						>
							<Edit3 class="h-3.5 w-3.5" />
						</button>
						<button
							type="button"
							class="btn-icon btn-icon-xs preset-tonal-surface"
							onclick={() => appStore.openCalibrationFor(drink.id, drink.defaultSize)}
							title="Calibrate milk usage"
							aria-label="Calibrate {drink.name}"
						>
							<Scale class="h-3.5 w-3.5" />
						</button>
						{#if appStore.state.drinks.length > 1}
							<button
								type="button"
								class="btn-icon btn-icon-xs preset-tonal-error"
								onclick={() => appStore.deleteDrink(drink.id)}
								title="Delete drink"
								aria-label="Delete {drink.name}"
							>
								<Trash2 class="h-3.5 w-3.5" />
							</button>
						{/if}
					</div>
				</div>

				<!-- S / M / L / XL Matrix -->
				<div class="grid grid-cols-4 gap-1.5">
					{#each DRINK_SIZES as sz (sz)}
						{@const entry = drink.sizes[sz]}
						<button
							type="button"
							class="rounded-md border px-1.5 py-1.5 text-left transition-colors hover:border-primary-500/60 {drink.defaultSize === sz
								? 'border-primary-500/50 bg-surface-200-800/60'
								: 'border-surface-200-800 bg-surface-50-950/50'}"
							onclick={() => appStore.openCalibrationFor(drink.id, sz)}
							onmouseenter={() => (hoveredSizes = { ...hoveredSizes, [drink.id]: sz })}
							onmouseleave={() => (hoveredSizes = { ...hoveredSizes, [drink.id]: undefined })}
							onfocus={() => (hoveredSizes = { ...hoveredSizes, [drink.id]: sz })}
							onblur={() => (hoveredSizes = { ...hoveredSizes, [drink.id]: undefined })}
							title="Click to calibrate {drink.name} ({sz})"
						>
							<div class="flex items-center justify-between text-[10px]">
								<span class="font-bold">{sz}</span>
								{#if entry.calibrated}
									<Check class="h-2.5 w-2.5 text-success-500" />
								{:else}
									<span class="text-[9px] text-warning-500 font-semibold">MAX</span>
								{/if}
							</div>
							{#if entry.calibrated || isIntakeTube}
								<p class="text-xs font-bold tabular-nums mt-0.5">
									{formatAmount(entry.ml, drink.carafe)}
								</p>
								{#if useLinesForDrink}
									<p class="text-[9px] text-surface-500 tabular-nums">
										~{formatVolume(entry.ml, unit)}
									</p>
								{/if}
							{:else}
								<p class="text-xs font-bold mt-0.5 text-surface-700-300">
									Unverified
								</p>
								<p class="text-[9px] text-surface-500">
									Tap to measure
								</p>
							{/if}
						</button>
					{/each}
				</div>

				{#if drink.notes}
					<p class="text-xs text-surface-600-400 leading-relaxed">{drink.notes}</p>
				{/if}
			</article>
		{/each}
	</div>
</div>

<DrinkEditorDialog open={editorOpen} drink={editingDrink} onClose={() => (editorOpen = false)} />
