<script lang="ts">
	import { Dialog, Portal, SegmentedControl, Switch, Tabs } from '@skeletonlabs/skeleton-svelte';
	import {
		AlertTriangle,
		ArrowLeft,
		BookOpen,
		Check,
		ChevronDown,
		Download,
		Edit3,
		Flame,
		Milk,
		Plus,
		RotateCcw,
		SlidersHorizontal,
		Snowflake,
		Sparkles,
		Trash2,
		Upload,
		Users,
		X
	} from 'lucide-svelte';
	import BrandVisual from '$lib/components/BrandVisual.svelte';
	import MachineVisual from '$lib/components/MachineVisual.svelte';
	import ProfileIcon, {
		PROFILE_ICON_KEYS,
		type ProfileIconKey
	} from '$lib/components/ProfileIcon.svelte';
	import {
		DEFAULT_MACHINE_PRESET_ID,
		getBrandForPreset,
		getBrandMeta,
		getMachinePreset,
		getPresetsForBrand,
		MACHINE_BRANDS,
		MILK_SYSTEM_LABELS,
		type MachineBrandId
	} from '$lib/data/machines';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		MILK_DENSITY_PRESETS,
		type CarafeId,
		type MilkSystemType,
		type ThemeMode,
		type VolumeDisplayMode
	} from '$lib/types/domain';

	let newProfileName = $state('');
	let newProfileIcon = $state<ProfileIconKey>('user');
	let editingProfileId = $state<string | null>(null);
	let editProfileName = $state('');
	let editProfileIcon = $state<ProfileIconKey>('user');
	let resetDialogOpen = $state(false);
	let importError = $state('');

	let machineTab = $state<'brand' | 'machine'>('brand');
	let browseBrandId = $state<MachineBrandId>(
		getBrandForPreset(appStore.state.machine.presetId ?? DEFAULT_MACHINE_PRESET_ID)
	);
	let showMachineGuide = $state(false);
	let showFineTuneSpecs = $state(appStore.state.machine.presetId === 'custom-machine');
	let hotNotchesText = $state(appStore.state.carafes.hot.notchesMl.join(', '));
	let coolNotchesText = $state(appStore.state.carafes.cool.notchesMl.join(', '));

	const machine = $derived(appStore.state.machine);
	const activePreset = $derived(getMachinePreset(machine.presetId ?? DEFAULT_MACHINE_PRESET_ID));
	const activeBrandId = $derived<MachineBrandId>(
		getBrandForPreset(machine.presetId ?? DEFAULT_MACHINE_PRESET_ID)
	);
	const browseBrandMeta = $derived(getBrandMeta(browseBrandId));
	const browseBrandPresets = $derived(getPresetsForBrand(browseBrandId));
	const isDualCarafe = $derived(machine.milkSystem === 'dual-carafe');
	const isIntakeTube = $derived(machine.milkSystem === 'intake-tube');
	const visibleCarafeIds = $derived<readonly CarafeId[]>(
		isDualCarafe ? (['hot', 'cool'] as const) : (['hot'] as const)
	);
	const hasCarafeNotches = $derived(!isIntakeTube && appStore.state.carafes.hot.notchesMl.length > 0);

	$effect(() => {
		hotNotchesText = appStore.state.carafes.hot.notchesMl.join(', ');
		coolNotchesText = appStore.state.carafes.cool.notchesMl.join(', ');
	});

	function handleSelectBrand(brandId: MachineBrandId) {
		browseBrandId = brandId;
		machineTab = 'machine';
		if (brandId === 'custom') {
			showFineTuneSpecs = true;
		}
	}

	function handleSelectMachinePreset(presetId: string) {
		if (machine.presetId !== presetId) {
			appStore.selectMachinePreset(presetId);
		}
		if (presetId === 'custom-machine') {
			showFineTuneSpecs = true;
		}
	}

	function parseNotches(raw: string, maxMl: number): number[] {
		return raw
			.split(',')
			.map((s) => Math.round(Number(s.trim())))
			.filter((n) => Number.isFinite(n) && n > 0 && n < maxMl)
			.sort((a, b) => a - b);
	}

	function updateCarafeField(id: CarafeId, field: 'maxMl' | 'minMl' | 'bufferMl', raw: string) {
		const num = Math.round(Number(raw));
		if (!Number.isFinite(num) || num < 0) return;
		if (field === 'maxMl' && num < 50) return;
		appStore.updateCarafe(id, { [field]: num });
	}

	function saveNotches(id: CarafeId) {
		const raw = id === 'hot' ? hotNotchesText : coolNotchesText;
		const parsed = parseNotches(raw, appStore.state.carafes[id].maxMl);
		appStore.updateCarafe(id, { notchesMl: parsed });
		appStore.notify('Carafe markings updated', `${appStore.state.carafes[id].name} lines saved.`, 'success');
	}

	function autoSpaceFiveLines(id: CarafeId) {
		const maxMl = appStore.state.carafes[id].maxMl;
		const step = maxMl / 6;
		const notches = [1, 2, 3, 4, 5].map((i) => Math.round(step * i));
		appStore.updateCarafe(id, { notchesMl: notches, minMl: notches[0] });
		appStore.notify(
			'Auto-spaced Lines 1–5',
			`${appStore.state.carafes[id].name} lines set to ${notches.join(', ')} ml.`,
			'success'
		);
	}

	function updateDialField(field: 'min' | 'max' | 'settlingBrews', raw: string) {
		const num = Math.round(Number(raw));
		if (!Number.isFinite(num)) return;
		appStore.updateMachineProfile({
			grinderDial: {
				...appStore.state.machine.grinderDial,
				[field]: num
			}
		});
	}

	function handleAddProfile(e: SubmitEvent) {
		e.preventDefault();
		if (!newProfileName.trim()) return;
		appStore.addProfile(newProfileName, newProfileIcon);
		newProfileName = '';
		newProfileIcon = 'user';
	}

	function startEditProfile(profile: { id: string; name: string; avatarEmoji: string }) {
		editingProfileId = profile.id;
		editProfileName = profile.name;
		editProfileIcon = (PROFILE_ICON_KEYS as readonly string[]).includes(profile.avatarEmoji)
			? (profile.avatarEmoji as ProfileIconKey)
			: 'user';
	}

	function saveEditProfile(e: SubmitEvent) {
		e.preventDefault();
		if (!editingProfileId || !editProfileName.trim()) return;
		appStore.renameProfile(editingProfileId, editProfileName, editProfileIcon);
		editingProfileId = null;
	}

	function handleExport() {
		const json = appStore.getBackupJson();
		const blob = new Blob([json], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		const stamp = new Date().toISOString().slice(0, 10);
		a.href = url;
		a.download = `baristabar-backup-${stamp}.json`;
		a.click();
		URL.revokeObjectURL(url);
		appStore.notify(
			'Backup exported',
			`Downloaded baristabar-backup-${stamp}.json`,
			'success'
		);
	}

	async function handleImport(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		importError = '';
		const text = await file.text();
		const result = appStore.importBackupJson(text);
		if (!result.ok) {
			importError = result.error ?? 'Import failed.';
		}
		input.value = '';
	}
</script>

<div class="space-y-6">
	<div>
		<h2 class="text-xl font-bold tracking-tight">Machine, Milk System &amp; Profiles</h2>
		<p class="text-xs sm:text-sm text-surface-600-400">
			Pick your brand and machine visually, fine-tune carafe or milk jug settings, manage household profiles, and export offline backups.
		</p>
	</div>

	<!-- Coffee Machine Profile Card (Visual Brand -> Machine Tabs) -->
	<section class="card border border-primary-500/35 bg-surface-100-900/80 p-4 sm:p-5 space-y-5">
		<!-- Active Machine Visual Banner -->
		<div class="flex items-center gap-3.5 sm:gap-4">
			<div class="w-24 sm:w-28 shrink-0 rounded-xl overflow-hidden border border-surface-200-800 shadow-xs">
				<MachineVisual
					presetId={machine.presetId}
					milkSystem={machine.milkSystem}
					class="w-full h-auto block"
				/>
			</div>
			<div class="min-w-0 flex-1 space-y-1">
				<span class="badge preset-tonal-primary text-[10px] font-bold uppercase tracking-wider">
					Active Machine
				</span>
				<h3 class="font-extrabold text-base sm:text-lg leading-tight truncate">
					{machine.brand === 'Custom' || machine.brand === 'Universal'
						? machine.name
						: `${machine.brand} ${machine.name}`}
				</h3>
				<div class="flex flex-wrap items-center gap-1.5 pt-0.5">
					<span class="badge preset-tonal-surface text-[11px] font-semibold">
						{MILK_SYSTEM_LABELS[machine.milkSystem].title}
					</span>
					<span class="badge preset-tonal-surface text-[11px] font-semibold tabular-nums">
						{machine.grinderDial.electronic
							? 'Auto P.R.G. Grinder'
							: `Grinder ${machine.grinderDial.min}–${machine.grinderDial.max}`}
					</span>
					<span class="badge preset-tonal-primary text-[11px] font-semibold tabular-nums">
						{appStore.visibleDrinks.length} drinks
					</span>
				</div>
			</div>
		</div>

		<!-- Visual 2-Step Tabs: 1. Brand -> 2. Machine -->
		<Tabs
			value={machineTab}
			onValueChange={(e) => {
				if (e.value === 'brand' || e.value === 'machine') {
					machineTab = e.value;
				}
			}}
			class="space-y-4"
		>
			<Tabs.List class="grid grid-cols-2 gap-2.5 !border-0 !p-0">
				<Tabs.Trigger
					value="brand"
					class="flex items-center gap-2.5 sm:gap-3 rounded-xl border p-2 sm:p-2.5 text-left transition-all cursor-pointer !border-b-[1px] {machineTab ===
					'brand'
						? 'border-primary-500 bg-primary-500/12 ring-1 ring-primary-500/45 shadow-sm'
						: 'border-surface-200-800 bg-surface-50-950/70 hover:border-surface-400-600 opacity-85 hover:opacity-100'}"
				>
					<div class="w-14 sm:w-20 shrink-0 rounded-lg overflow-hidden shadow-xs">
						<BrandVisual brandId={browseBrandId} class="w-full h-auto block" />
					</div>
					<div class="min-w-0 flex-1">
						<span class="block text-[10px] font-bold uppercase tracking-wider text-primary-600-400">
							1. Brand
						</span>
						<span class="block text-xs sm:text-sm font-bold truncate">
							{browseBrandMeta.name}
						</span>
					</div>
				</Tabs.Trigger>

				<Tabs.Trigger
					value="machine"
					class="flex items-center gap-2.5 sm:gap-3 rounded-xl border p-2 sm:p-2.5 text-left transition-all cursor-pointer !border-b-[1px] {machineTab ===
					'machine'
						? 'border-primary-500 bg-primary-500/12 ring-1 ring-primary-500/45 shadow-sm'
						: 'border-surface-200-800 bg-surface-50-950/70 hover:border-surface-400-600 opacity-85 hover:opacity-100'}"
				>
					<div class="w-14 sm:w-20 shrink-0 rounded-lg overflow-hidden shadow-xs">
						<MachineVisual
							presetId={machine.presetId}
							milkSystem={machine.milkSystem}
							class="w-full h-auto block"
						/>
					</div>
					<div class="min-w-0 flex-1">
						<span class="block text-[10px] font-bold uppercase tracking-wider text-primary-600-400">
							2. Machine
						</span>
						<span class="block text-xs sm:text-sm font-bold truncate">
							{machine.name}
						</span>
					</div>
				</Tabs.Trigger>
			</Tabs.List>

			<!-- Page 1: Visual Brand Grid -->
			<Tabs.Content value="brand" class="space-y-3 data-[state=closed]:hidden">
				<div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
					{#each MACHINE_BRANDS as brand (brand.id)}
						{@const isActiveBrand = activeBrandId === brand.id}
						{@const isBrowsing = browseBrandId === brand.id}
						{@const modelCount = getPresetsForBrand(brand.id).length}
						<button
							type="button"
							class="card border p-2 text-left space-y-2 cursor-pointer transition-all overflow-hidden {isActiveBrand
								? 'border-primary-500 bg-primary-500/10 ring-2 ring-primary-500/45 shadow-sm'
								: isBrowsing
									? 'border-primary-500/60 bg-surface-50-950/90'
									: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
							onclick={() => handleSelectBrand(brand.id)}
						>
							<div class="relative rounded-lg overflow-hidden">
								<BrandVisual brandId={brand.id} class="w-full h-auto block" />
								{#if isActiveBrand}
									<span
										class="absolute top-1.5 right-1.5 flex h-5.5 w-5.5 items-center justify-center rounded-full preset-filled-primary-500 shadow-sm ring-2 ring-white/80"
										title="Active brand"
									>
										<Check class="h-3 w-3" />
									</span>
								{/if}
							</div>
							<div class="px-0.5 flex items-center justify-between gap-1">
								<span class="font-bold text-xs sm:text-sm truncate">{brand.name}</span>
								<span class="badge preset-tonal-surface text-[10px] font-semibold shrink-0">
									{brand.id === 'custom' ? 'Any' : `${modelCount}`}
								</span>
							</div>
						</button>
					{/each}
				</div>
			</Tabs.Content>

			<!-- Page 2: Visual Machine Grid (filtered to selected brand) -->
			<Tabs.Content value="machine" class="space-y-3 data-[state=closed]:hidden">
				<div class="flex items-center justify-between gap-2">
					<button
						type="button"
						class="btn btn-sm preset-tonal-surface text-xs font-semibold"
						onclick={() => (machineTab = 'brand')}
					>
						<ArrowLeft class="h-3.5 w-3.5" />
						<span>All Brands</span>
					</button>
					<span class="text-xs font-semibold text-surface-600-400">
						{browseBrandMeta.name} · Tap to apply
					</span>
				</div>

				<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
					{#each browseBrandPresets as preset (preset.id)}
						{@const isSelected = machine.presetId === preset.id}
						<button
							type="button"
							class="card border p-2.5 text-left space-y-2.5 cursor-pointer transition-all {isSelected
								? 'border-primary-500 bg-primary-500/10 ring-2 ring-primary-500/45 shadow-sm'
								: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
							onclick={() => handleSelectMachinePreset(preset.id)}
						>
							<div class="relative rounded-lg overflow-hidden">
								<MachineVisual
									presetId={preset.id}
									milkSystem={preset.milkSystem}
									class="w-full h-auto block"
								/>
								{#if isSelected}
									<span
										class="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full preset-filled-primary-500 shadow-sm ring-2 ring-white/80"
										title="Active machine"
									>
										<Check class="h-3.5 w-3.5" />
									</span>
								{/if}
							</div>
							<div class="px-0.5 space-y-0.5">
								<p class="font-bold text-sm leading-snug truncate">{preset.name}</p>
								<p class="text-[11px] font-semibold text-primary-600-400 truncate">
									{preset.shortTag}
								</p>
							</div>
						</button>
					{/each}
				</div>
			</Tabs.Content>
		</Tabs>

		<!-- Collapsible Milk System & Drinks Guide -->
		<div class="pt-2 border-t border-surface-200-800/70 space-y-3">
			<button
				type="button"
				class="w-full flex items-center justify-between gap-2 text-xs font-semibold text-surface-700-300 hover:text-surface-950-50 cursor-pointer py-1"
				onclick={() => (showMachineGuide = !showMachineGuide)}
				aria-expanded={showMachineGuide}
			>
				<span class="inline-flex items-center gap-2">
					<BookOpen class="h-3.5 w-3.5 text-primary-500" />
					<span>Milk System &amp; Supported Drinks Guide</span>
				</span>
				<ChevronDown
					class="h-4 w-4 transition-transform duration-200 {showMachineGuide ? 'rotate-180' : ''}"
				/>
			</button>

			{#if showMachineGuide}
				<div class="space-y-3 pt-0.5">
					<div class="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
						<div class="rounded-xl bg-surface-50-950/75 border border-surface-200-800 p-3 space-y-1">
							<span class="text-[10px] font-bold uppercase tracking-wider text-primary-600-400 block">
								Milk System
							</span>
							<p class="text-surface-700-300 leading-snug">{activePreset.milkGuide.mechanism}</p>
						</div>
						<div class="rounded-xl bg-surface-50-950/75 border border-surface-200-800 p-3 space-y-1">
							<span class="text-[10px] font-bold uppercase tracking-wider text-primary-600-400 block">
								Cleaning &amp; Care
							</span>
							<p class="text-surface-700-300 leading-snug">{activePreset.milkGuide.cleaning}</p>
						</div>
						<div class="rounded-xl bg-surface-50-950/75 border border-surface-200-800 p-3 space-y-1">
							<span class="text-[10px] font-bold uppercase tracking-wider text-primary-600-400 block">
								Grinder &amp; Tip
							</span>
							<p class="text-surface-700-300 leading-snug">
								<strong>{activePreset.grinderNote}.</strong> {activePreset.milkGuide.tip}
							</p>
						</div>
					</div>

					<div class="space-y-1.5">
						<span class="text-[10px] font-bold uppercase tracking-wider text-surface-600-400 block">
							Supported Milk Drinks ({appStore.visibleDrinks.length})
						</span>
						<div class="flex flex-wrap gap-1.5">
							{#each appStore.visibleDrinks as drink (drink.id)}
								<span
									class="badge text-[10px] font-semibold gap-1 {drink.carafe === 'hot'
										? 'preset-tonal-primary'
										: 'preset-tonal-secondary'}"
								>
									{#if drink.carafe === 'cool'}
										<Snowflake class="h-2.5 w-2.5" />
									{:else}
										<Flame class="h-2.5 w-2.5" />
									{/if}
									{drink.name}
								</span>
							{/each}
						</div>
					</div>
				</div>
			{/if}
		</div>

		<!-- Collapsible Fine-Tune Machine Specs -->
		<div class="pt-2 border-t border-surface-200-800/70 space-y-3.5">
			<button
				type="button"
				class="w-full flex items-center justify-between gap-2 text-xs font-semibold text-surface-700-300 hover:text-surface-950-50 cursor-pointer py-1"
				onclick={() => (showFineTuneSpecs = !showFineTuneSpecs)}
				aria-expanded={showFineTuneSpecs}
			>
				<span class="inline-flex items-center gap-2">
					<SlidersHorizontal class="h-3.5 w-3.5 text-primary-500" />
					<span>Fine-Tune Machine Specs</span>
				</span>
				<ChevronDown
					class="h-4 w-4 transition-transform duration-200 {showFineTuneSpecs ? 'rotate-180' : ''}"
				/>
			</button>

			{#if showFineTuneSpecs}
				<div class="space-y-3.5 pt-1">
					<div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Custom Display Name</span>
							<input
								type="text"
								class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
								value={machine.name}
								onchange={(e) =>
									appStore.updateMachineProfile({ name: e.currentTarget.value.trim() || machine.name })}
							/>
						</label>

						<div class="space-y-1">
							<span class="label-text text-xs font-semibold block">Milk System Type</span>
							<SegmentedControl
								value={machine.milkSystem}
								onValueChange={(e) => {
									if (
										e.value === 'dual-carafe' ||
										e.value === 'single-carafe' ||
										e.value === 'intake-tube'
									) {
										appStore.updateMachineProfile({ milkSystem: e.value as MilkSystemType });
									}
								}}
							>
								<SegmentedControl.Control
									class="grid grid-cols-3 bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg w-full"
								>
									<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
									<SegmentedControl.Item
										value="dual-carafe"
										class="py-1.5 text-[11px] font-semibold cursor-pointer text-center"
									>
										<SegmentedControl.ItemText>Dual Carafe</SegmentedControl.ItemText>
										<SegmentedControl.ItemHiddenInput />
									</SegmentedControl.Item>
									<SegmentedControl.Item
										value="single-carafe"
										class="py-1.5 text-[11px] font-semibold cursor-pointer text-center"
									>
										<SegmentedControl.ItemText>Single Carafe</SegmentedControl.ItemText>
										<SegmentedControl.ItemHiddenInput />
									</SegmentedControl.Item>
									<SegmentedControl.Item
										value="intake-tube"
										class="py-1.5 text-[11px] font-semibold cursor-pointer text-center"
									>
										<SegmentedControl.ItemText>Intake Tube</SegmentedControl.ItemText>
										<SegmentedControl.ItemHiddenInput />
									</SegmentedControl.Item>
								</SegmentedControl.Control>
							</SegmentedControl>
						</div>
					</div>

					<!-- Grinder Dial Spec -->
					<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Grinder Min</span>
							<input
								type="number"
								min="0"
								max="10"
								class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
								value={machine.grinderDial.min}
								onchange={(e) => updateDialField('min', e.currentTarget.value)}
							/>
						</label>
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Grinder Max</span>
							<input
								type="number"
								min="2"
								max="30"
								class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
								value={machine.grinderDial.max}
								onchange={(e) => updateDialField('max', e.currentTarget.value)}
							/>
						</label>
						<div class="space-y-1">
							<span class="label-text text-xs font-semibold block">Dial Step</span>
							<div class="grid grid-cols-2 gap-1">
								<button
									type="button"
									class="btn btn-sm py-2 text-xs font-semibold {machine.grinderDial.step === 0.5
										? 'preset-filled-primary-500'
										: 'preset-tonal-surface'}"
									onclick={() =>
										appStore.updateMachineProfile({
											grinderDial: { ...machine.grinderDial, step: 0.5 }
										})}
								>
									0.5
								</button>
								<button
									type="button"
									class="btn btn-sm py-2 text-xs font-semibold {machine.grinderDial.step === 1
										? 'preset-filled-primary-500'
										: 'preset-tonal-surface'}"
									onclick={() =>
										appStore.updateMachineProfile({
											grinderDial: { ...machine.grinderDial, step: 1 }
										})}
								>
									1.0
								</button>
							</div>
						</div>
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Settling Brews</span>
							<input
								type="number"
								min="1"
								max="5"
								class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
								value={machine.grinderDial.settlingBrews}
								onchange={(e) => updateDialField('settlingBrews', e.currentTarget.value)}
							/>
						</label>
					</div>
				</div>
			{/if}
		</div>
	</section>

	<!-- Milk Container / Carafe Configuration -->
	<div class="grid grid-cols-1 {isDualCarafe ? 'md:grid-cols-2' : ''} gap-4">
		{#each visibleCarafeIds as cid (cid)}
			{@const cfg = appStore.state.carafes[cid]}
			{@const isHot = cid === 'hot'}
			<section
				class="card border bg-surface-100-900/75 p-4 sm:p-5 space-y-4 {isHot
					? 'border-primary-500/30'
					: 'border-secondary-500/35'}"
			>
				<div class="flex items-center justify-between gap-2.5 flex-wrap">
					<div class="flex items-center gap-2.5">
						<div
							class="flex h-9 w-9 items-center justify-center rounded-xl {isHot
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
						<div>
							<h3 class="font-bold text-base">
								{isIntakeTube ? 'Milk Jug / Intake Tube' : cfg.name}
							</h3>
							<p class="text-xs text-surface-600-400">
								{isIntakeTube
									? 'Configure pitcher capacity or direct-from-carton mode'
									: `${cfg.lidLabel} · Geometry & Carafe Lines`}
							</p>
						</div>
					</div>
				</div>

				{#if isIntakeTube}
					<Switch
						checked={machine.directFromCarton}
						onCheckedChange={(e) => appStore.setDirectFromCarton(e.checked)}
						class="flex items-center justify-between gap-3 py-1 cursor-pointer rounded-xl bg-surface-200-800/40 px-3"
					>
						<div>
							<Switch.Label class="text-xs font-semibold block">
								Direct from Milk Carton Mode
							</Switch.Label>
							<span class="text-[11px] text-surface-600-400">
								Shows total ml drawn with no jug overflow cap
							</span>
						</div>
						<Switch.Control class="w-10 h-5 shrink-0">
							<Switch.Thumb />
						</Switch.Control>
						<Switch.HiddenInput />
					</Switch>
				{/if}

				<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">
							{isIntakeTube ? 'Milk Jug Capacity (ml)' : 'MAX Capacity (ml)'}
						</span>
						<input
							type="number"
							min="100"
							max="1500"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
							value={cfg.maxMl}
							onchange={(e) => updateCarafeField(cid, 'maxMl', e.currentTarget.value)}
						/>
					</label>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">MIN Intake Floor (ml)</span>
						<input
							type="number"
							min="0"
							max="200"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
							value={cfg.minMl}
							onchange={(e) => updateCarafeField(cid, 'minMl', e.currentTarget.value)}
						/>
					</label>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Safety Buffer (ml)</span>
						<input
							type="number"
							min="0"
							max="100"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
							value={cfg.bufferMl}
							onchange={(e) => updateCarafeField(cid, 'bufferMl', e.currentTarget.value)}
						/>
					</label>
				</div>

				{#if !isIntakeTube}
					<div class="space-y-1.5">
						<div class="flex items-center justify-between gap-2">
							<span class="label-text text-xs font-semibold block">
								Numbered Carafe Lines 1–5 (ml, leave blank for ml-only)
							</span>
							<button
								type="button"
								class="text-[11px] font-semibold text-primary-500 hover:underline cursor-pointer"
								onclick={() => autoSpaceFiveLines(cid)}
							>
								Auto-space 1–5
							</button>
						</div>
						<div class="flex gap-2">
							{#if isHot}
								<input
									type="text"
									class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm flex-1"
									placeholder="e.g., 58, 115, 173, 230, 288"
									bind:value={hotNotchesText}
								/>
							{:else}
								<input
									type="text"
									class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm flex-1"
									placeholder="e.g., 58, 115, 173, 230, 288"
									bind:value={coolNotchesText}
								/>
							{/if}
							<button type="button" class="btn btn-sm preset-tonal-primary" onclick={() => saveNotches(cid)}>
								Apply
							</button>
						</div>
					</div>
				{/if}
			</section>
		{/each}
	</div>

	<!-- Profiles & Preferences -->
	<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
		<!-- Household Profiles -->
		<section class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-4">
			<div class="flex items-center gap-2">
				<Users class="h-4.5 w-4.5 text-primary-500" />
				<h3 class="font-bold text-base">Household Profiles</h3>
			</div>

			<ul class="space-y-2">
				{#each appStore.state.profiles as profile (profile.id)}
					<li
						class="rounded-xl border px-3 py-2.5 {profile.id === appStore.state.activeProfileId
							? 'border-primary-500/60 bg-surface-200-800/50'
							: 'border-surface-200-800 bg-surface-50-950/40'}"
					>
						{#if editingProfileId === profile.id}
							<form class="space-y-2.5" onsubmit={saveEditProfile}>
								<div
									class="grid grid-cols-5 sm:grid-cols-10 gap-1.5"
									role="radiogroup"
									aria-label="Edit profile icon"
								>
									{#each PROFILE_ICON_KEYS as iconKey (iconKey)}
										<button
											type="button"
											class="btn-icon btn-icon-xs transition-all {editProfileIcon === iconKey
												? 'preset-filled-primary-500'
												: 'preset-tonal-surface'}"
											onclick={() => (editProfileIcon = iconKey)}
											aria-label="Select {iconKey} icon"
											aria-pressed={editProfileIcon === iconKey}
										>
											<ProfileIcon icon={iconKey} class="h-3.5 w-3.5" />
										</button>
									{/each}
								</div>
								<div class="flex gap-2">
									<input
										type="text"
										class="input bg-surface-50-950 border-surface-200-800 rounded-lg flex-1 text-sm"
										bind:value={editProfileName}
										required
									/>
									<button
										type="submit"
										class="btn-icon btn-icon-sm preset-filled-primary-500"
										aria-label="Save profile"
									>
										<Check class="h-4 w-4" />
									</button>
									<button
										type="button"
										class="btn-icon btn-icon-sm preset-tonal-surface"
										onclick={() => (editingProfileId = null)}
										aria-label="Cancel edit"
									>
										<X class="h-4 w-4" />
									</button>
								</div>
							</form>
						{:else}
							<div class="flex items-center justify-between gap-2">
								<button
									type="button"
									class="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
									onclick={() => appStore.setActiveProfile(profile.id)}
								>
									<span
										class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg preset-tonal-primary"
									>
										<ProfileIcon icon={profile.avatarEmoji} class="h-4 w-4" />
									</span>
									<div class="min-w-0">
										<p class="font-semibold text-sm truncate">{profile.name}</p>
										<p class="text-[11px] text-surface-600-400">
											{profile.favorites.length} pinned quick pours
										</p>
									</div>
								</button>

								<div class="flex items-center gap-1.5 shrink-0">
									{#if profile.id === appStore.state.activeProfileId}
										<span class="badge preset-filled-primary-500 text-[10px] font-semibold">Active</span>
									{/if}
									<button
										type="button"
										class="btn-icon btn-icon-xs preset-tonal-surface"
										onclick={() => startEditProfile(profile)}
										title="Edit profile name & icon"
										aria-label="Edit profile {profile.name}"
									>
										<Edit3 class="h-3.5 w-3.5" />
									</button>
									{#if appStore.state.profiles.length > 1}
										<button
											type="button"
											class="btn-icon btn-icon-xs preset-tonal-error"
											onclick={() => appStore.deleteProfile(profile.id)}
											aria-label="Delete profile {profile.name}"
										>
											<Trash2 class="h-3.5 w-3.5" />
										</button>
									{/if}
								</div>
							</div>
						{/if}
					</li>
				{/each}
			</ul>

			<form class="space-y-2.5" onsubmit={handleAddProfile}>
				<div
					class="grid grid-cols-5 sm:grid-cols-10 gap-1.5"
					role="radiogroup"
					aria-label="Choose profile icon"
				>
					{#each PROFILE_ICON_KEYS as iconKey (iconKey)}
						<button
							type="button"
							class="btn-icon btn-icon-xs transition-all {newProfileIcon === iconKey
								? 'preset-filled-primary-500'
								: 'preset-tonal-surface'}"
							onclick={() => (newProfileIcon = iconKey)}
							aria-label="Select {iconKey} icon"
							aria-pressed={newProfileIcon === iconKey}
						>
							<ProfileIcon icon={iconKey} class="h-3.5 w-3.5" />
						</button>
					{/each}
				</div>
				<div class="flex gap-2">
					<input
						type="text"
						class="input bg-surface-50-950 border-surface-200-800 rounded-lg flex-1 text-sm"
						placeholder="Add profile (e.g., Partner, Guests)"
						bind:value={newProfileName}
					/>
					<button type="submit" class="btn btn-sm preset-filled-primary-500 font-semibold">
						<Plus class="h-4 w-4" />
						<span>Add</span>
					</button>
				</div>
			</form>
		</section>

		<!-- Preferences & Data Portability -->
		<section class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-4">
			<h3 class="font-bold text-base">Preferences &amp; Offline Backup</h3>

			<div class="space-y-3">
				<div class="flex items-center justify-between gap-2 flex-wrap">
					<span class="text-xs font-semibold">Appearance</span>
					<SegmentedControl
						value={appStore.state.settings.themeMode}
						onValueChange={(e) => {
							if (e.value === 'dark' || e.value === 'light') {
								appStore.setThemeMode(e.value as ThemeMode);
							}
						}}
					>
						<SegmentedControl.Control class="bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg">
							<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
							<SegmentedControl.Item value="dark" class="px-3 py-1 text-xs font-semibold cursor-pointer">
								<SegmentedControl.ItemText>Wintry Dark</SegmentedControl.ItemText>
								<SegmentedControl.ItemHiddenInput />
							</SegmentedControl.Item>
							<SegmentedControl.Item value="light" class="px-3 py-1 text-xs font-semibold cursor-pointer">
								<SegmentedControl.ItemText>Wintry Light</SegmentedControl.ItemText>
								<SegmentedControl.ItemHiddenInput />
							</SegmentedControl.Item>
						</SegmentedControl.Control>
					</SegmentedControl>
				</div>

				<div class="flex items-center justify-between gap-2 flex-wrap">
					<div>
						<span class="text-xs font-semibold block">Milk Display</span>
						<span class="text-[11px] text-surface-600-400">
							{#if hasCarafeNotches}
								Round to practical ½ notches on the glass or show ml
							{:else}
								Using ml readout (no numbered carafe notches configured)
							{/if}
						</span>
					</div>
					{#if hasCarafeNotches}
						<SegmentedControl
							value={appStore.state.settings.displayMode}
							onValueChange={(e) => {
								if (e.value === 'lines' || e.value === 'ml') {
									appStore.setDisplayMode(e.value as VolumeDisplayMode);
								}
							}}
						>
							<SegmentedControl.Control class="bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg">
								<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
								<SegmentedControl.Item value="lines" class="px-3 py-1 text-xs font-semibold cursor-pointer">
									<SegmentedControl.ItemText>Carafe Lines</SegmentedControl.ItemText>
									<SegmentedControl.ItemHiddenInput />
								</SegmentedControl.Item>
								<SegmentedControl.Item value="ml" class="px-3 py-1 text-xs font-semibold cursor-pointer">
									<SegmentedControl.ItemText>ml</SegmentedControl.ItemText>
									<SegmentedControl.ItemHiddenInput />
								</SegmentedControl.Item>
							</SegmentedControl.Control>
						</SegmentedControl>
					{:else}
						<span class="badge preset-tonal-primary text-xs font-bold">ml</span>
					{/if}
				</div>

				<Switch
					checked={appStore.state.settings.includeBuffer}
					onCheckedChange={(e) => appStore.setIncludeBuffer(e.checked)}
					class="flex items-center justify-between gap-3 py-1 cursor-pointer"
				>
					<div>
						<Switch.Label class="text-xs font-semibold block">
							Auto-include Intake Buffer
						</Switch.Label>
						<span class="text-[11px] text-surface-600-400">
							Adds +{appStore.state.carafes.hot.bufferMl} ml so milk doesn’t sputter at the end of a pour
						</span>
					</div>
					<Switch.Control class="w-10 h-5 shrink-0">
						<Switch.Thumb />
					</Switch.Control>
					<Switch.HiddenInput />
				</Switch>

				<label class="label space-y-1">
					<span class="label-text text-xs font-semibold">Default Scale Calibration Milk Density</span>
					<select
						class="select bg-surface-50-950 border-surface-200-800 rounded-lg text-xs"
						value={appStore.state.settings.milkDensity}
						onchange={(e) => appStore.setMilkDensity(Number(e.currentTarget.value))}
					>
						{#each MILK_DENSITY_PRESETS as preset (preset.id)}
							<option value={preset.density}>{preset.label}</option>
						{/each}
					</select>
				</label>
			</div>

			<hr class="hr border-surface-200-800" />

			<div class="space-y-3">
				<div class="flex flex-wrap gap-2">
					<button type="button" class="btn btn-sm preset-filled-primary-500 font-semibold" onclick={handleExport}>
						<Download class="h-4 w-4" />
						<span>Export JSON</span>
					</button>

					<label class="btn btn-sm preset-tonal-surface cursor-pointer font-semibold">
						<Upload class="h-4 w-4" />
						<span>Import JSON</span>
						<input type="file" accept="application/json,.json" class="sr-only" onchange={handleImport} />
					</label>

					<button
						type="button"
						class="btn btn-sm preset-tonal-primary font-semibold"
						onclick={() => appStore.openWelcomeSetup()}
					>
						<Sparkles class="h-4 w-4" />
						<span>Run Setup Guide</span>
					</button>
				</div>

				{#if importError}
					<p class="text-xs font-semibold text-error-500">{importError}</p>
				{/if}

				<div
					class="rounded-xl border border-error-500/30 bg-error-500/5 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
				>
					<div class="space-y-0.5">
						<p class="text-xs font-bold text-error-500">Reset Data</p>
						<p class="text-[11px] text-surface-600-400 leading-snug">
							Wipe all locally stored profiles, recipes, calibrations, beans, and care logs, then restart setup.
						</p>
					</div>
					<button
						type="button"
						class="btn btn-sm preset-filled-error-500 font-semibold shrink-0 self-start sm:self-auto"
						onclick={() => (resetDialogOpen = true)}
					>
						<RotateCcw class="h-4 w-4" />
						<span>Reset All Data</span>
					</button>
				</div>
			</div>
		</section>
	</div>
</div>

<!-- Reset All Data Confirmation Dialog -->
<Dialog
	open={resetDialogOpen}
	onOpenChange={(e) => {
		resetDialogOpen = e.open;
	}}
>
	<Portal>
		<Dialog.Backdrop class="fixed inset-0 z-40 bg-surface-950/70 backdrop-blur-xs" />
		<Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4">
			<Dialog.Content
				class="card w-full max-w-md bg-surface-50-950 border border-error-500/40 shadow-2xl p-5 space-y-4"
			>
				<div class="flex items-start justify-between gap-2">
					<div class="flex items-center gap-2 text-error-500">
						<AlertTriangle class="h-5 w-5" />
						<Dialog.Title class="text-lg font-bold">Wipe &amp; Reset All Data?</Dialog.Title>
					</div>
					<Dialog.CloseTrigger class="btn-icon btn-icon-sm preset-tonal-surface">
						<X class="h-4 w-4" />
					</Dialog.CloseTrigger>
				</div>

				<Dialog.Description class="text-sm text-surface-700-300 leading-relaxed">
					This permanently wipes all locally saved data — including your profiles, custom recipes, milk calibrations, bean library, grinder shot logs, and care schedules — and restarts the welcome setup. Export a JSON backup first if you want to keep your data.
				</Dialog.Description>

				<div class="flex justify-end gap-2 pt-2">
					<button type="button" class="btn preset-tonal-surface" onclick={() => (resetDialogOpen = false)}>
						Cancel
					</button>
					<button
						type="button"
						class="btn preset-filled-error-500 font-semibold"
						onclick={() => {
							appStore.resetAllData();
							resetDialogOpen = false;
						}}
					>
						Yes, Wipe &amp; Reset
					</button>
				</div>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>
