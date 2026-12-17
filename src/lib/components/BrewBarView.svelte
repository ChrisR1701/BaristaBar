<script lang="ts">
	import { SegmentedControl, Switch } from '@skeletonlabs/skeleton-svelte';
	import {
		Check,
		CheckCircle2,
		Flame,
		Minus,
		Plus,
		Scale,
		Search,
		Snowflake,
		Sparkles,
		Star,
		Trash2
	} from 'lucide-svelte';
	import CarafeGauge from '$lib/components/CarafeGauge.svelte';
	import DrinkVisual from '$lib/components/DrinkVisual.svelte';
	import ProfileIcon from '$lib/components/ProfileIcon.svelte';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		DRINK_SIZES,
		FROTH_DIAL_CODES,
		FROTH_LABELS,
		type CarafeId,
		type DrinkSize
	} from '$lib/types/domain';
	import { formatLineAmount, getEffectiveMilkMl } from '$lib/utils/carafe';
	import { formatVolume } from '$lib/utils/units';

	let carafeFilter = $state<'all' | CarafeId>('all');
	let searchQuery = $state('');
	let previewCarafe = $state<CarafeId>('hot');
	let selectedSizes = $state<Record<string, DrinkSize>>({});

	const unit = $derived(appStore.state.settings.unit);
	const displayMode = $derived(appStore.state.settings.displayMode);
	const milkSystem = $derived(appStore.state.machine.milkSystem);
	const isDualCarafe = $derived(milkSystem === 'dual-carafe');
	const isSingleCarafe = $derived(milkSystem === 'single-carafe');
	const isIntakeTube = $derived(milkSystem === 'intake-tube');
	const summary = $derived(appStore.carafeSummary);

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

	function getSelectedSize(drinkId: string, defaultSize: DrinkSize): DrinkSize {
		return selectedSizes[drinkId] ?? defaultSize;
	}

	function setSelectedSize(drinkId: string, size: DrinkSize) {
		selectedSizes = { ...selectedSizes, [drinkId]: size };
	}

	const visibleDrinks = $derived(appStore.visibleDrinks);
	const hasColdDrinks = $derived(visibleDrinks.some((d) => d.carafe === 'cool'));

	const filteredDrinks = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return visibleDrinks.filter((d) => {
			if (hasColdDrinks && carafeFilter !== 'all' && d.carafe !== carafeFilter) return false;
			if (q && !d.name.toLowerCase().includes(q) && !d.notes.toLowerCase().includes(q)) {
				return false;
			}
			return true;
		});
	});

	const resolvedFavorites = $derived.by(() => {
		const map = new Map(visibleDrinks.map((d) => [d.id, d]));
		return appStore.activeProfile.favorites
			.map((fav) => {
				const drink = map.get(fav.drinkId);
				if (!drink) return null;
				const { ml, calibrated } = getEffectiveMilkMl(drink, fav.size, appStore.activeProfile);
				return { ...fav, drink, ml, calibrated };
			})
			.filter((x): x is NonNullable<typeof x> => x !== null);
	});

	const allQueuedItems = $derived([...summary.hot.items, ...summary.cool.items]);
</script>

<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
	<!-- LEFT: Favorites & Drink Catalog Picker -->
	<section class="lg:col-span-7 space-y-5 order-2 lg:order-1">
		<!-- Active Profile Quick Favorites -->
		{#if resolvedFavorites.length > 0}
			<div class="card border border-surface-200-800 bg-surface-100-900/60 p-4">
				<div class="flex items-center justify-between gap-2 mb-2.5">
					<div class="flex items-center gap-2">
						<Star class="h-4 w-4 text-primary-500 fill-primary-500" />
						<h2 class="text-xs font-bold uppercase tracking-wider text-surface-600-400 inline-flex items-center gap-1.5">
							<ProfileIcon icon={appStore.activeProfile.avatarEmoji} class="h-3.5 w-3.5" />
							<span>{appStore.activeProfile.name}’s Quick Pours</span>
						</h2>
					</div>
					<span class="text-[11px] text-surface-500">Tap to queue</span>
				</div>
				<div class="flex flex-wrap gap-2">
					{#each resolvedFavorites as fav (`${fav.drinkId}-${fav.size}`)}
						<button
							type="button"
							class="btn btn-sm border transition-all {fav.drink.carafe === 'hot'
								? 'preset-tonal-primary border-primary-500/30'
								: 'preset-tonal-secondary border-secondary-500/30'}"
							onclick={() => appStore.addToQueue(fav.drinkId, fav.size)}
						>
							<Plus class="h-3.5 w-3.5" />
							<span class="font-semibold">{fav.drink.name}</span>
							<span class="badge preset-filled-surface-800-200 text-[10px] px-1.5 py-0">
								{fav.size}
							</span>
							<span class="text-xs opacity-80 tabular-nums">
								{fav.calibrated || isIntakeTube ? formatAmount(fav.ml, fav.drink.carafe) : 'MAX'}
							</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}

		<!-- Filter & Search Toolbar -->
		<div class="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
			{#if hasColdDrinks}
				<SegmentedControl
					value={carafeFilter}
					onValueChange={(e) => {
						if (e.value === 'all' || e.value === 'hot' || e.value === 'cool') {
							carafeFilter = e.value;
						}
					}}
					aria-label="Filter drinks by hot or cold"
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
							<SegmentedControl.ItemText>Hot{#if isDualCarafe}<span class="hidden sm:inline"> ({appStore.state.carafes.hot.lidLabel})</span>{/if}</SegmentedControl.ItemText>
							<SegmentedControl.ItemHiddenInput />
						</SegmentedControl.Item>
						<SegmentedControl.Item value="cool" class="px-2 sm:px-3 py-1.5 text-xs font-semibold cursor-pointer text-center">
							<SegmentedControl.ItemText>{isDualCarafe ? 'Cool' : 'Iced'}{#if isDualCarafe}<span class="hidden sm:inline"> ({appStore.state.carafes.cool.lidLabel})</span>{/if}</SegmentedControl.ItemText>
							<SegmentedControl.ItemHiddenInput />
						</SegmentedControl.Item>
					</SegmentedControl.Control>
				</SegmentedControl>
			{:else}
				<p class="text-xs font-bold uppercase tracking-wider text-surface-600-400">
					Drink Catalog ({visibleDrinks.length})
				</p>
			{/if}

			<div class="relative flex-1 sm:max-w-xs">
				<Search class="h-4 w-4 text-surface-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
				<input
					type="search"
					class="input pl-9 py-2 text-sm bg-surface-100-900 border-surface-200-800 rounded-xl w-full"
					placeholder="Filter drinks..."
					bind:value={searchQuery}
				/>
			</div>
		</div>

		<!-- Drink Cards Grid -->
		<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
			{#each filteredDrinks as drink (drink.id)}
				{@const size = getSelectedSize(drink.id, drink.defaultSize)}
				{@const effective = getEffectiveMilkMl(drink, size, appStore.activeProfile)}
				{@const isFav = appStore.isFavorite(drink.id, size)}
				{@const isHot = !isDualCarafe || drink.carafe === 'hot'}
				{@const useLinesForDrink = canUseLines(drink.carafe)}

				<article
					class="card border border-surface-200-800 bg-surface-100-900/75 p-2.5 sm:p-3 flex flex-col justify-between gap-2 hover:border-surface-400-600 transition-colors"
				>
					<!-- Visual + Header + Size selector -->
					<div class="flex items-center gap-2.5">
						<div
							class="rounded-lg bg-surface-200-800/45 border border-surface-200-800/70 p-1 flex items-center justify-center shrink-0"
						>
							<DrinkVisual {drink} {size} class="w-14 h-14 sm:w-16 sm:h-16" />
						</div>

						<div class="min-w-0 flex-1 space-y-1.5">
							<div class="flex items-start justify-between gap-1">
								<div class="min-w-0">
									<div class="flex items-center gap-1 flex-wrap">
										<h3 class="font-bold text-sm leading-tight truncate">{drink.name}</h3>
										{#if isDualCarafe}
											<span
												class="badge text-[9px] font-semibold px-1.5 py-0 gap-0.5 {drink.carafe === 'hot'
													? 'preset-tonal-primary'
													: 'preset-tonal-secondary'}"
											>
												{#if drink.carafe === 'hot'}
													<Flame class="h-2.5 w-2.5" />
													Hot
												{:else}
													<Snowflake class="h-2.5 w-2.5" />
													Cool
												{/if}
											</span>
										{/if}
									</div>
									<div class="flex items-center gap-1 mt-0.5 flex-wrap text-[10px] text-surface-600-400">
										{#if !isIntakeTube}
											<span class="badge preset-tonal-surface text-[9px] font-bold px-1 py-0">
												Dial {FROTH_DIAL_CODES[drink.frothLevel]}
											</span>
										{/if}
										<span class="truncate">{FROTH_LABELS[drink.frothLevel].replace(/^(MIN|MED|MAX):\s/, '')}</span>
										{#if drink.iceGrams}
											<span>· Ice</span>
										{/if}
									</div>
								</div>

								<div class="flex items-center gap-0.5 shrink-0">
									<button
										type="button"
										class="btn-icon btn-icon-xs preset-tonal-surface"
										onclick={() => appStore.toggleFavorite(drink.id, size)}
										title={isFav ? 'Remove from profile quick pours' : 'Pin to profile quick pours'}
										aria-label="Toggle favorite"
									>
										<Star
											class="h-3 w-3 {isFav ? 'text-primary-500 fill-primary-500' : 'text-surface-500'}"
										/>
									</button>
									<button
										type="button"
										class="btn-icon btn-icon-xs preset-tonal-surface"
										onclick={() => appStore.openCalibrationFor(drink.id, size)}
										title="Calibrate this drink & size"
										aria-label="Calibrate {drink.name} {size}"
									>
										<Scale class="h-3 w-3 text-surface-600-400" />
									</button>
								</div>
							</div>

							<!-- Compact Size selector using Skeleton SegmentedControl -->
							<SegmentedControl
								value={size}
								onValueChange={(e) => {
									if (e.value && DRINK_SIZES.includes(e.value as DrinkSize)) {
										setSelectedSize(drink.id, e.value as DrinkSize);
									}
								}}
								aria-label="{drink.name} size"
							>
								<SegmentedControl.Control
									class="grid grid-cols-4 bg-surface-200-800/60 p-0.5 rounded-md w-full"
								>
									<SegmentedControl.Indicator
										class="{isHot ? 'preset-filled-primary-500' : 'preset-filled-secondary-500'} rounded"
									/>
									{#each DRINK_SIZES as sz (sz)}
										<SegmentedControl.Item
											value={sz}
											class="py-0.5 text-center text-[11px] font-bold cursor-pointer"
										>
											<SegmentedControl.ItemText>{sz}</SegmentedControl.ItemText>
											<SegmentedControl.ItemHiddenInput />
										</SegmentedControl.Item>
									{/each}
								</SegmentedControl.Control>
							</SegmentedControl>
						</div>
					</div>

					<!-- Compact Bottom readout + Add button -->
					<div class="flex items-center justify-between gap-2 pt-1.5 border-t border-surface-200-800/70">
						<div class="flex items-center gap-1.5 flex-wrap min-w-0">
							{#if effective.calibrated || isIntakeTube}
								<span class="text-sm sm:text-base font-extrabold tabular-nums">
									{formatAmount(effective.ml, drink.carafe)}
								</span>
								{#if useLinesForDrink}
									<span class="text-[10px] text-surface-500 tabular-nums">
										(~{formatVolume(effective.ml, unit)})
									</span>
								{/if}
								{#if effective.isProfileOverride}
									<span class="badge preset-tonal-tertiary text-[9px] font-semibold px-1.5 py-0">Custom</span>
								{:else if effective.calibrated}
									<span class="badge preset-tonal-success text-[9px] font-semibold px-1.5 py-0 gap-0.5">
										<Check class="h-2.5 w-2.5" />
										Verified
									</span>
								{:else}
									<span class="badge preset-tonal-warning text-[9px] font-semibold px-1.5 py-0">Unverified</span>
								{/if}
							{:else}
								<span class="text-sm sm:text-base font-extrabold">
									Fill to MAX
								</span>
								<span class="badge preset-tonal-warning text-[9px] font-semibold px-1.5 py-0">
									Unverified
								</span>
							{/if}
						</div>

						<button
							type="button"
							class="btn btn-xs px-2.5 py-1 text-xs font-semibold shrink-0 {isHot
								? 'preset-filled-primary-500'
								: 'preset-filled-secondary-500'}"
							onclick={() => appStore.addToQueue(drink.id, size)}
						>
							<Plus class="h-3.5 w-3.5" />
							<span>Add</span>
						</button>
					</div>
				</article>
			{/each}
		</div>

		{#if filteredDrinks.length === 0}
			<div class="card border border-dashed border-surface-300-700 p-8 text-center space-y-2">
				<p class="font-semibold">No drinks match “{searchQuery}”.</p>
				<p class="text-xs text-surface-600-400">
					Try clearing your search or add a custom drink in the Recipes tab.
				</p>
			</div>
		{/if}
	</section>

	<!-- RIGHT: Sticky Carafe / Milk Jug Gauge & Order Queue -->
	<aside class="lg:col-span-5 space-y-4 lg:sticky lg:top-20 order-1 lg:order-2">
		<!-- Carafe / Milk Gauge Display -->
		{#if summary.totalDrinks === 0}
			<div class="space-y-3">
				<div class="flex items-center justify-between gap-2">
					<h2 class="text-xs font-bold uppercase tracking-wider text-surface-600-400">
						{isIntakeTube ? 'Milk System Preview' : 'Carafe Preview'}
					</h2>
					{#if isDualCarafe}
						<SegmentedControl
							value={previewCarafe}
							onValueChange={(e) => {
								if (e.value === 'hot' || e.value === 'cool') previewCarafe = e.value;
							}}
							aria-label="Preview carafe"
						>
							<SegmentedControl.Control class="bg-surface-100-900 border border-surface-200-800 p-0.5 rounded-lg">
								<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
								<SegmentedControl.Item value="hot" class="px-2.5 py-1 text-xs font-semibold cursor-pointer">
									<SegmentedControl.ItemText>Hot</SegmentedControl.ItemText>
									<SegmentedControl.ItemHiddenInput />
								</SegmentedControl.Item>
								<SegmentedControl.Item value="cool" class="px-2.5 py-1 text-xs font-semibold cursor-pointer">
									<SegmentedControl.ItemText>Cool</SegmentedControl.ItemText>
									<SegmentedControl.ItemHiddenInput />
								</SegmentedControl.Item>
							</SegmentedControl.Control>
						</SegmentedControl>
					{/if}
				</div>
				<CarafeGauge plan={isDualCarafe && previewCarafe === 'cool' ? summary.cool : summary.hot} {unit} />
			</div>
		{:else}
			{#if summary.hot.drinkCount > 0}
				<CarafeGauge plan={summary.hot} {unit} />
			{/if}
			{#if isDualCarafe && summary.cool.drinkCount > 0}
				<CarafeGauge plan={summary.cool} {unit} />
			{/if}
		{/if}

		<!-- Active Order Queue Card -->
		<div class="card border border-surface-200-800 bg-surface-100-900/80 p-4 space-y-3.5">
			<div class="flex items-center justify-between gap-2">
				<div class="flex items-center gap-2">
					<Sparkles class="h-4 w-4 text-primary-500" />
					<h3 class="font-bold text-sm">Brew Queue</h3>
					<span class="badge preset-tonal-primary text-xs font-bold tabular-nums">
						{summary.totalDrinks}
					</span>
				</div>

				<!-- Intake Tube Buffer Switch -->
				<Switch
					checked={appStore.state.settings.includeBuffer}
					onCheckedChange={(e) => appStore.setIncludeBuffer(e.checked)}
					class="flex items-center gap-2 cursor-pointer"
				>
					<Switch.Label class="text-xs text-surface-600-400">
						Intake buffer
					</Switch.Label>
					<Switch.Control class="w-9 h-5">
						<Switch.Thumb />
					</Switch.Control>
					<Switch.HiddenInput />
				</Switch>
			</div>

			{#if allQueuedItems.length === 0}
				<p class="text-xs text-surface-600-400 py-3 text-center">
					Tap <strong>+ Add</strong> on any drink to calculate exact milk levels.
				</p>
			{:else}
				<ul class="divide-y divide-surface-200-800/70">
					{#each allQueuedItems as item (item.queueItemId)}
						{@const useLinesForItem = canUseLines(item.drink.carafe)}
						<li class="py-2.5 flex items-center justify-between gap-2">
							<div class="min-w-0">
								<div class="flex items-center gap-1.5">
									<span
										class="h-2 w-2 rounded-full shrink-0 {!isDualCarafe || item.drink.carafe === 'hot'
											? 'bg-primary-500'
											: 'bg-secondary-500'}"
									></span>
									<p class="font-semibold text-sm truncate">
										{item.drink.name}
										<span class="text-xs font-normal text-surface-600-400">({item.size})</span>
									</p>
								</div>
								<p class="text-xs text-surface-600-400 tabular-nums pl-3.5">
									{#if !item.calibrated && !isIntakeTube}
										<strong>Fill to MAX</strong>
										<span class="text-warning-500 font-semibold">· Unverified</span>
									{:else if useLinesForItem}
										{#if item.quantity === 1}
											<strong>{formatAmount(item.totalMl, item.drink.carafe)}</strong>
										{:else}
											{item.quantity}× → <strong>{formatAmount(item.totalMl, item.drink.carafe)}</strong>
										{/if}
									{:else}
										{formatVolume(item.unitMl, unit)} × {item.quantity} =
										<strong>{formatVolume(item.totalMl, unit)}</strong>
									{/if}
									{#if !isIntakeTube}
										<span class="opacity-80">· Dial {FROTH_DIAL_CODES[item.drink.frothLevel]}</span>
									{/if}
								</p>
							</div>

							<div class="flex items-center gap-1 shrink-0">
								<button
									type="button"
									class="btn-icon btn-icon-xs preset-tonal-surface"
									onclick={() => appStore.updateQueueQty(item.queueItemId, -1)}
									aria-label="Decrease quantity"
								>
									<Minus class="h-3.5 w-3.5" />
								</button>
								<span class="w-6 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
								<button
									type="button"
									class="btn-icon btn-icon-xs preset-tonal-surface"
									onclick={() => appStore.updateQueueQty(item.queueItemId, 1)}
									aria-label="Increase quantity"
								>
									<Plus class="h-3.5 w-3.5" />
								</button>
								<button
									type="button"
									class="btn-icon btn-icon-xs preset-tonal-surface ml-1"
									onclick={() => appStore.openCalibrationFor(item.drink.id, item.size)}
									title="Calibrate after brewing"
									aria-label="Calibrate {item.drink.name}"
								>
									<Scale class="h-3.5 w-3.5" />
								</button>
							</div>
						</li>
					{/each}
				</ul>

				<div class="pt-2 flex flex-wrap gap-2">
					<button
						type="button"
						class="btn preset-filled-primary-500 flex-1 font-semibold"
						onclick={() => appStore.markQueueBrewed()}
					>
						<CheckCircle2 class="h-4 w-4" />
						<span>Mark Brewed</span>
					</button>
					<button
						type="button"
						class="btn preset-tonal-surface"
						onclick={() => appStore.clearQueue()}
						title="Clear queue"
					>
						<Trash2 class="h-4 w-4" />
						<span>Clear</span>
					</button>
				</div>
			{/if}
		</div>
	</aside>
</div>
