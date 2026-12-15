<script lang="ts">
	import {
		Dialog,
		Portal,
		SegmentedControl,
		Slider,
		Switch
	} from '@skeletonlabs/skeleton-svelte';
	import { X } from 'lucide-svelte';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		DRINK_SIZES,
		type CarafeId,
		type DrinkRecipe,
		type DrinkSize,
		type FrothLevel
	} from '$lib/types/domain';
	import { carafeLineToMl, mlToPourLine } from '$lib/utils/carafe';
	import { formatShortUnit, fromDisplayVolume, toDisplayVolume } from '$lib/utils/units';

	interface Props {
		open: boolean;
		drink: DrinkRecipe | null;
		onClose: () => void;
	}

	let { open, drink, onClose }: Props = $props();

	const unit = $derived(appStore.state.settings.unit);
	const displayMode = $derived(appStore.state.settings.displayMode);
	const isDualCarafe = $derived(appStore.state.machine.milkSystem === 'dual-carafe');
	const isIntakeTube = $derived(appStore.state.machine.milkSystem === 'intake-tube');

	let name = $state('');
	let carafe = $state<CarafeId>('hot');
	let defaultSize = $state<DrinkSize>('M');
	let frothLevel = $state<FrothLevel>('creamy');
	let aromaLevel = $state<number>(3);
	let iceGrams = $state<number>(0);
	let recommendedMugMl = $state<number>(250);
	let notes = $state('');
	let sizeValues = $state<Record<DrinkSize, number>>({ S: 1.5, M: 2.5, L: 3, XL: 3.5 });
	let markCalibrated = $state<Record<DrinkSize, boolean>>({
		S: false,
		M: false,
		L: false,
		XL: false
	});
	let formError = $state('');

	const useLines = $derived.by(() => {
		if (displayMode !== 'lines' || isIntakeTube) return false;
		const cfg = appStore.state.carafes[isDualCarafe ? carafe : 'hot'];
		return cfg.notchesMl.length > 0;
	});

	function toInputAmount(ml: number, carafeId: CarafeId): number {
		const target = appStore.state.carafes[isDualCarafe ? carafeId : 'hot'];
		if (displayMode === 'lines' && !isIntakeTube && target.notchesMl.length > 0) {
			return mlToPourLine(ml, target);
		}
		return toDisplayVolume(ml, unit);
	}

	function fromInputAmount(value: number, carafeId: CarafeId): number {
		const target = appStore.state.carafes[isDualCarafe ? carafeId : 'hot'];
		if (displayMode === 'lines' && !isIntakeTube && target.notchesMl.length > 0) {
			return carafeLineToMl(value, target);
		}
		return fromDisplayVolume(value, unit);
	}

	$effect(() => {
		if (!open) return;
		formError = '';
		if (drink) {
			name = drink.name;
			carafe = isDualCarafe ? drink.carafe : 'hot';
			defaultSize = drink.defaultSize;
			frothLevel = drink.frothLevel;
			aromaLevel = drink.aromaLevel;
			iceGrams = drink.iceGrams ?? 0;
			recommendedMugMl = drink.recommendedMugMl ?? 250;
			notes = drink.notes;
			sizeValues = {
				S: toInputAmount(drink.sizes.S.ml, drink.carafe),
				M: toInputAmount(drink.sizes.M.ml, drink.carafe),
				L: toInputAmount(drink.sizes.L.ml, drink.carafe),
				XL: toInputAmount(drink.sizes.XL.ml, drink.carafe)
			};
			markCalibrated = {
				S: drink.sizes.S.calibrated,
				M: drink.sizes.M.calibrated,
				L: drink.sizes.L.calibrated,
				XL: drink.sizes.XL.calibrated
			};
		} else {
			name = '';
			carafe = 'hot';
			defaultSize = 'M';
			frothLevel = 'creamy';
			aromaLevel = 3;
			iceGrams = 0;
			recommendedMugMl = 250;
			notes = '';
			sizeValues = {
				S: toInputAmount(90, 'hot'),
				M: toInputAmount(130, 'hot'),
				L: toInputAmount(170, 'hot'),
				XL: toInputAmount(210, 'hot')
			};
			markCalibrated = { S: false, M: false, L: false, XL: false };
		}
	});

	function handleSave(e: SubmitEvent) {
		e.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) {
			formError = 'Please enter a drink name.';
			return;
		}

		const nowIso = new Date().toISOString();
		const sizes = {} as DrinkRecipe['sizes'];
		for (const sz of DRINK_SIZES) {
			const ml = fromInputAmount(Number(sizeValues[sz]), carafe);
			if (ml <= 0) {
				formError = `Size ${sz} milk amount must be greater than 0.`;
				return;
			}
			const prev = drink?.sizes[sz];
			sizes[sz] = {
				ml,
				calibrated: markCalibrated[sz],
				calibrationCount: markCalibrated[sz] ? Math.max(1, prev?.calibrationCount ?? 1) : 0,
				lastCalibratedAt: markCalibrated[sz] ? prev?.lastCalibratedAt ?? nowIso : undefined
			};
		}

		const id =
			drink?.id ??
			`custom-${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 6)}`;

		appStore.upsertDrink({
			id,
			name: trimmed,
			carafe: isDualCarafe ? carafe : 'hot',
			defaultSize,
			sizes,
			frothLevel,
			aromaLevel: Math.min(5, Math.max(1, Math.round(aromaLevel))) as 1 | 2 | 3 | 4 | 5,
			iceGrams: carafe === 'cool' && iceGrams > 0 ? Math.round(iceGrams) : undefined,
			recommendedMugMl: recommendedMugMl > 0 ? Math.round(recommendedMugMl) : undefined,
			notes: notes.trim(),
			isCustom: drink ? drink.isCustom : true
		});

		onClose();
	}
</script>

<Dialog
	{open}
	onOpenChange={(e) => {
		if (!e.open) onClose();
	}}
>
	<Portal>
		<Dialog.Backdrop class="fixed inset-0 z-40 bg-surface-950/70 backdrop-blur-xs" />
		<Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
			<Dialog.Content
				class="card w-full max-w-xl bg-surface-50-950 border border-surface-200-800 shadow-2xl p-5 sm:p-6 my-auto max-h-[92vh] overflow-y-auto space-y-4"
			>
				<div class="flex items-start justify-between gap-3">
					<div>
						<Dialog.Title class="text-lg font-bold">
							{drink ? `Edit ${drink.name}` : 'Add Custom Drink'}
						</Dialog.Title>
						<Dialog.Description class="text-xs text-surface-600-400">
							Configure milk amounts ({useLines ? 'carafe lines' : formatShortUnit(unit)}) and barista settings.
						</Dialog.Description>
					</div>
					<Dialog.CloseTrigger class="btn-icon btn-icon-sm preset-tonal-surface">
						<X class="h-4 w-4" />
					</Dialog.CloseTrigger>
				</div>

				<form class="space-y-4" onsubmit={handleSave}>
					<!-- Name & Carafe -->
					<div class="grid grid-cols-1 {isDualCarafe ? 'sm:grid-cols-2' : ''} gap-3">
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Drink Name</span>
							<input
								type="text"
								class="input bg-surface-100-900 border-surface-200-800 rounded-lg"
								placeholder="e.g., Oat Cortado"
								bind:value={name}
								required
							/>
						</label>

						{#if isDualCarafe}
							<div class="space-y-1">
								<span class="label-text text-xs font-semibold block">Carafe System</span>
								<SegmentedControl
									value={carafe}
									onValueChange={(e) => {
										if (e.value === 'hot' || e.value === 'cool') carafe = e.value;
									}}
								>
									<SegmentedControl.Control
										class="grid grid-cols-2 bg-surface-100-900 border border-surface-200-800 p-0.5 rounded-lg w-full"
									>
										<SegmentedControl.Indicator
											class="{carafe === 'hot'
												? 'preset-filled-primary-500'
												: 'preset-filled-secondary-500'} rounded-md"
										/>
										<SegmentedControl.Item value="hot" class="py-1.5 text-xs font-semibold cursor-pointer text-center">
											<SegmentedControl.ItemText>Hot (Black)</SegmentedControl.ItemText>
											<SegmentedControl.ItemHiddenInput />
										</SegmentedControl.Item>
										<SegmentedControl.Item value="cool" class="py-1.5 text-xs font-semibold cursor-pointer text-center">
											<SegmentedControl.ItemText>Cool (White)</SegmentedControl.ItemText>
											<SegmentedControl.ItemHiddenInput />
										</SegmentedControl.Item>
									</SegmentedControl.Control>
								</SegmentedControl>
							</div>
						{/if}
					</div>

					<!-- S / M / L / XL Milk Volumes -->
					<div class="space-y-2">
						<div class="flex items-center justify-between">
							<span class="text-xs font-bold uppercase tracking-wider text-surface-600-400">
								Milk per Size ({useLines ? 'Carafe Lines, 0.5–6' : formatShortUnit(unit)})
							</span>
							<span class="text-[11px] text-surface-500">Toggle verified if measured</span>
						</div>
						<div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
							{#each DRINK_SIZES as sz (sz)}
								<div class="rounded-xl border border-surface-200-800 bg-surface-100-900/70 p-2.5 space-y-2">
									<div class="flex items-center justify-between">
										<span class="font-bold text-xs">{sz}</span>
										<button
											type="button"
											class="badge text-[10px] {defaultSize === sz
												? 'preset-filled-primary-500'
												: 'preset-tonal-surface'}"
											onclick={() => (defaultSize = sz)}
										>
											{defaultSize === sz ? 'Default' : 'Set def'}
										</button>
									</div>
									<input
										type="number"
										min={useLines ? '0.5' : '1'}
										max={useLines ? '6' : undefined}
										step={useLines ? '0.5' : unit === 'oz' ? '0.1' : '1'}
										class="input py-1.5 px-2 text-sm tabular-nums bg-surface-50-950 border-surface-200-800 rounded-lg w-full"
										bind:value={sizeValues[sz]}
										aria-label="Size {sz} milk in {useLines ? 'carafe lines' : formatShortUnit(unit)}"
									/>
									<Switch
										checked={markCalibrated[sz]}
										onCheckedChange={(e) => {
											markCalibrated = { ...markCalibrated, [sz]: e.checked };
										}}
										class="flex items-center justify-between gap-1 cursor-pointer"
									>
										<Switch.Label class="text-[10px] text-surface-600-400">Verified</Switch.Label>
										<Switch.Control class="w-7 h-4">
											<Switch.Thumb />
										</Switch.Control>
										<Switch.HiddenInput />
									</Switch>
								</div>
							{/each}
						</div>
					</div>

					<!-- Froth Dial & Aroma Intensity -->
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div class="space-y-1.5">
							<span class="label-text text-xs font-semibold block">Froth Dial Setting</span>
							<SegmentedControl
								value={frothLevel}
								onValueChange={(e) => {
									if (
										e.value === 'none' ||
										e.value === 'light' ||
										e.value === 'creamy' ||
										e.value === 'dense'
									) {
										frothLevel = e.value;
									}
								}}
							>
								<SegmentedControl.Control
									class="grid grid-cols-4 bg-surface-100-900 border border-surface-200-800 p-0.5 rounded-lg w-full"
								>
									<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
									<SegmentedControl.Item value="none" class="py-1.5 text-[11px] font-semibold cursor-pointer text-center">
										<SegmentedControl.ItemText>MIN Flat</SegmentedControl.ItemText>
										<SegmentedControl.ItemHiddenInput />
									</SegmentedControl.Item>
									<SegmentedControl.Item value="light" class="py-1.5 text-[11px] font-semibold cursor-pointer text-center">
										<SegmentedControl.ItemText>MIN Light</SegmentedControl.ItemText>
										<SegmentedControl.ItemHiddenInput />
									</SegmentedControl.Item>
									<SegmentedControl.Item value="creamy" class="py-1.5 text-[11px] font-semibold cursor-pointer text-center">
										<SegmentedControl.ItemText>MED</SegmentedControl.ItemText>
										<SegmentedControl.ItemHiddenInput />
									</SegmentedControl.Item>
									<SegmentedControl.Item value="dense" class="py-1.5 text-[11px] font-semibold cursor-pointer text-center">
										<SegmentedControl.ItemText>MAX</SegmentedControl.ItemText>
										<SegmentedControl.ItemHiddenInput />
									</SegmentedControl.Item>
								</SegmentedControl.Control>
							</SegmentedControl>
						</div>

						<div class="space-y-2">
							<div class="flex items-center justify-between text-xs font-semibold">
								<span>Coffee Aroma Intensity</span>
								<span class="badge preset-tonal-primary tabular-nums">{aromaLevel} / 5 beans</span>
							</div>
							<Slider
								min={1}
								max={5}
								step={1}
								value={[aromaLevel]}
								onValueChange={(e) => {
									aromaLevel = e.value[0] ?? 3;
								}}
							>
								<Slider.Control class="py-2">
									<Slider.Track class="h-2 rounded-full bg-surface-200-800">
										<Slider.Range class="bg-primary-500 rounded-full" />
									</Slider.Track>
									<Slider.Thumb
										index={0}
										class="h-4.5 w-4.5 rounded-full preset-filled-primary-500 shadow"
									>
										<Slider.HiddenInput />
									</Slider.Thumb>
								</Slider.Control>
							</Slider>
						</div>
					</div>

					<!-- Mug & Ice -->
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Recommended Glass / Mug (ml)</span>
							<input
								type="number"
								min="0"
								step="10"
								class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums"
								bind:value={recommendedMugMl}
							/>
						</label>

						{#if carafe === 'cool'}
							<label class="label space-y-1">
								<span class="label-text text-xs font-semibold">Recommended Ice (grams)</span>
								<input
									type="number"
									min="0"
									step="5"
									class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums"
									bind:value={iceGrams}
								/>
							</label>
						{/if}
					</div>

					<!-- Barista Notes -->
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Barista Notes</span>
						<textarea
							rows="2"
							class="textarea bg-surface-100-900 border-surface-200-800 rounded-lg text-sm"
							placeholder="Milk brand, grind setting, pre-warm glass, syrup order..."
							bind:value={notes}
						></textarea>
					</label>

					{#if formError}
						<p class="text-xs font-semibold text-error-500">{formError}</p>
					{/if}

					<div class="flex items-center justify-end gap-2 pt-2 border-t border-surface-200-800">
						<button type="button" class="btn preset-tonal-surface" onclick={onClose}>
							Cancel
						</button>
						<button type="submit" class="btn preset-filled-primary-500 font-semibold">
							{drink ? 'Save Changes' : 'Add Drink'}
						</button>
					</div>
				</form>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>
