<script lang="ts">
	import { SegmentedControl, Steps, Switch } from '@skeletonlabs/skeleton-svelte';
	import {
		ArrowLeft,
		ArrowRight,
		Check,
		Coffee,
		Cpu,
		Flame,
		Gauge,
		Milk,
		Minus,
		Moon,
		Plus,
		Scale,
		Snowflake,
		Sparkles,
		Star,
		Sun,
		Wrench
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
		isDrinkSupportedByPreset,
		MACHINE_BRANDS,
		MILK_SYSTEM_LABELS,
		type MachineBrandId
	} from '$lib/data/machines';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		DRINK_SIZES,
		ROAST_LEVEL_OPTIONS,
		type DrinkSize,
		type FavoritePreset,
		type GrinderDialSpec,
		type MilkSystemType,
		type RoastLevel,
		type ThemeMode
	} from '$lib/types/domain';
	import {
		clampGrinderSetting,
		formatGrinderSetting,
		getDialStops,
		getRoastPreset,
		getRoastSuggestedDial
	} from '$lib/utils/grinder';
	import { formatLineAmount } from '$lib/utils/carafe';
	import { formatVolume } from '$lib/utils/units';

	const unit = $derived(appStore.state.settings.unit);

	const setupSteps = [
		{ id: 'welcome', label: 'Welcome' },
		{ id: 'brand', label: 'Brand' },
		{ id: 'machine', label: 'Machine' },
		{ id: 'profile', label: 'Profile' },
		{ id: 'drinks', label: 'Drinks' },
		{ id: 'grinder', label: 'Grinder' }
	] as const;

	// 0-indexed step for Skeleton's Steps control
	let step = $state(0);

	// Step 2 & 3: Brand & Machine Selection
	let selectedPresetId = $state(appStore.state.machine.presetId ?? DEFAULT_MACHINE_PRESET_ID);
	let selectedBrandId = $state<MachineBrandId>(
		getBrandForPreset(appStore.state.machine.presetId ?? DEFAULT_MACHINE_PRESET_ID)
	);
	let customMachineName = $state(
		appStore.state.machine.presetId === 'custom-machine' ? appStore.state.machine.name : ''
	);
	let customMilkSystem = $state<MilkSystemType>(appStore.state.machine.milkSystem);
	let customDirectFromCarton = $state(appStore.state.machine.directFromCarton);
	let customGrinderMax = $state(appStore.state.machine.grinderDial.max);
	let customGrinderStep = $state<0.5 | 1>(appStore.state.machine.grinderDial.step);
	let customContainerMaxMl = $state(appStore.state.carafes.hot.maxMl);

	const activeBrandMeta = $derived(getBrandMeta(selectedBrandId));
	const brandPresets = $derived(getPresetsForBrand(selectedBrandId));
	const activePreset = $derived(getMachinePreset(selectedPresetId));
	const activeMilkSystem = $derived<MilkSystemType>(
		selectedPresetId === 'custom-machine' ? customMilkSystem : activePreset.milkSystem
	);
	const activeDial = $derived<GrinderDialSpec>(
		selectedPresetId === 'custom-machine'
			? {
					min: 1,
					max: Math.max(3, Math.min(20, Math.round(customGrinderMax || 7))),
					step: customGrinderStep,
					settlingBrews: 3
				}
			: activePreset.grinderDial
	);
	const activeCarafes = $derived(activePreset.carafes);
	const activeUseLines = $derived(
		selectedPresetId !== 'custom-machine' &&
			activePreset.defaultDisplayMode === 'lines' &&
			activePreset.carafes.hot.notchesMl.length > 0
	);

	function selectBrand(brandId: MachineBrandId) {
		selectedBrandId = brandId;
		const presets = getPresetsForBrand(brandId);
		if (presets.length > 0 && !presets.some((p) => p.id === selectedPresetId)) {
			selectPreset(presets[0].id);
		}
	}

	function selectPreset(presetId: string) {
		selectedPresetId = presetId;
		const preset = getMachinePreset(presetId);
		selectedBrandId = preset.brandId;
		const nextDial: GrinderDialSpec =
			presetId === 'custom-machine'
				? {
						min: 1,
						max: Math.max(3, Math.min(20, Math.round(customGrinderMax || 7))),
						step: customGrinderStep,
						settlingBrews: 3
					}
				: preset.grinderDial;
		grinderSetting = getRoastSuggestedDial(roastLevel, nextDial);
		if (presetId === 'custom-machine') {
			customMilkSystem = 'single-carafe';
			customDirectFromCarton = false;
			customGrinderMax = 7;
			customGrinderStep = 0.5;
			customContainerMaxMl = 350;
		}
	}

	// Step 3: Profile & Appearance
	let profileName = $state(
		appStore.activeProfile.name === 'Home Barista' ? '' : appStore.activeProfile.name
	);
	let avatarIcon = $state<ProfileIconKey>(
		(PROFILE_ICON_KEYS as readonly string[]).includes(appStore.activeProfile.avatarEmoji)
			? (appStore.activeProfile.avatarEmoji as ProfileIconKey)
			: 'coffee'
	);
	let themeMode = $state<ThemeMode>(appStore.state.settings.themeMode);

	// Step 4: Favorite Quick Pours
	let defaultSize = $state<DrinkSize>('M');
	let selectedMap = $state<Record<string, DrinkSize>>(
		Object.fromEntries(appStore.activeProfile.favorites.map((f) => [f.drinkId, f.size]))
	);

	const visibleSetupDrinks = $derived(
		appStore.state.drinks.filter((d) =>
			isDrinkSupportedByPreset(d, selectedPresetId, customMilkSystem)
		)
	);

	const selectedFavorites = $derived<FavoritePreset[]>(
		visibleSetupDrinks
			.filter((d) => selectedMap[d.id] !== undefined)
			.map((d) => ({ drinkId: d.id, size: selectedMap[d.id] }))
	);

	function toggleDrinkFavorite(drinkId: string) {
		if (selectedMap[drinkId]) {
			const next = { ...selectedMap };
			delete next[drinkId];
			selectedMap = next;
		} else {
			selectedMap = { ...selectedMap, [drinkId]: defaultSize };
		}
	}

	function setDrinkFavoriteSize(drinkId: string, size: DrinkSize) {
		selectedMap = { ...selectedMap, [drinkId]: size };
	}

	function applyDefaultSizeToAll(size: DrinkSize) {
		defaultSize = size;
		const next: Record<string, DrinkSize> = {};
		for (const key of Object.keys(selectedMap)) {
			next[key] = size;
		}
		selectedMap = next;
	}

	// Step 5: Current Beans & Grinder Starting Point
	let beanName = $state(
		appStore.activeBean.name === 'House Espresso Beans' ? '' : appStore.activeBean.name
	);
	let beanRoaster = $state(appStore.activeBean.roaster);
	let roastLevel = $state<RoastLevel>(appStore.activeBean.roastLevel);
	let grinderSetting = $state<number>(appStore.activeBean.grinderSetting);
	let aromaLevel = $state<1 | 2 | 3 | 4 | 5>(appStore.activeBean.aromaLevel);

	const currentRoastPreset = $derived(getRoastPreset(roastLevel));
	const dialStops = $derived(getDialStops(activeDial));
	const dialMid = $derived(Math.round((activeDial.min + activeDial.max) / 2));
	const dialGridClass = $derived(
		dialStops.length === 5
			? 'grid-cols-5'
			: dialStops.length === 6
				? 'grid-cols-6'
				: dialStops.length === 7
					? 'grid-cols-7'
					: 'grid-cols-6'
	);

	const activeStepMeta = $derived(setupSteps[Math.min(step, setupSteps.length - 1)]);

	function selectTheme(mode: ThemeMode) {
		themeMode = mode;
		appStore.applyThemeToDocument(mode);
	}

	function selectRoast(roast: RoastLevel) {
		roastLevel = roast;
		const preset = getRoastPreset(roast);
		grinderSetting = getRoastSuggestedDial(roast, activeDial);
		aromaLevel = preset.suggestedAroma;
	}

	function handleStepChange(nextStep: number) {
		step = nextStep;
		if (typeof window !== 'undefined') {
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
	}

	function handleFinish() {
		appStore.completeOnboarding({
			machinePresetId: selectedPresetId,
			customMachine:
				selectedPresetId === 'custom-machine'
					? {
							name: customMachineName,
							milkSystem: customMilkSystem,
							directFromCarton: customDirectFromCarton,
							grinderMax: customGrinderMax,
							grinderStep: customGrinderStep,
							containerMaxMl: customContainerMaxMl
						}
					: undefined,
			profileName: profileName.trim() || 'Home Barista',
			avatarEmoji: avatarIcon,
			themeMode,
			favorites: selectedFavorites,
			beanName: beanName.trim() || 'House Espresso Beans',
			beanRoaster,
			roastLevel,
			grinderSetting: clampGrinderSetting(grinderSetting, activeDial),
			aromaLevel
		});
	}
</script>

<Steps
	{step}
	count={setupSteps.length}
	onStepChange={(details) => handleStepChange(details.step)}
	onStepComplete={handleFinish}
	class="min-h-dvh w-full max-w-full overflow-x-clip flex flex-col !gap-0 bg-surface-50-950 text-surface-950-50"
>
	<!-- Top Safe-Area Header with Skeleton Steps.List -->
	<header
		class="sticky top-0 z-20 pwa-header-safe border-b border-surface-200-800 bg-surface-50-950/90 backdrop-blur-md"
	>
		<div class="mx-auto w-full max-w-2xl px-4 py-3 flex items-center justify-between gap-3">
			<div class="flex items-center gap-2.5">
				<div
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl preset-filled-primary-500 shadow-sm"
				>
					<Coffee class="h-5 w-5" />
				</div>
				<div>
					<span class="block font-bold text-base tracking-tight leading-tight">BaristaBar</span>
					<span class="text-[11px] text-surface-600-400">
						Guided Setup · Step {Math.min(step + 1, setupSteps.length)} of {setupSteps.length} · {activeStepMeta.label}
					</span>
				</div>
			</div>
		</div>

		<!-- Skeleton Steps Indicator Bar (future steps locked) -->
		<div class="mx-auto w-full max-w-2xl px-4 pb-3">
			<Steps.List class="w-full">
				{#each setupSteps as item, index (item.id)}
					{@const isFuture = index > step}
					<Steps.Item {index}>
						<Steps.Trigger>
							{#snippet element(attributes)}
								<button
									{...attributes}
									disabled={isFuture}
									aria-disabled={isFuture ? 'true' : undefined}
									class="flex items-center gap-1.5 transition-opacity {isFuture
										? 'cursor-not-allowed opacity-45'
										: 'cursor-pointer group'}"
								>
									<Steps.Indicator class="text-xs font-bold tabular-nums transition-colors">
										{#if index < step}
											<Check class="h-4 w-4" />
										{:else}
											{index + 1}
										{/if}
									</Steps.Indicator>
									<span
										class="text-xs font-semibold hidden md:inline transition-colors {index === step
											? 'text-surface-950-50'
											: isFuture
												? 'text-surface-500'
												: 'text-surface-600-400 group-hover:text-surface-950-50'}"
									>
										{item.label}
									</span>
								</button>
							{/snippet}
						</Steps.Trigger>
						{#if index < setupSteps.length - 1}
							<Steps.Separator />
						{/if}
					</Steps.Item>
				{/each}
			</Steps.List>
		</div>
	</header>

	<!-- Step Content Panels -->
	<main class="flex-1 mx-auto w-full max-w-2xl px-4 py-6 sm:py-8 flex flex-col">
		<!-- STEP 1: Animated Brand Welcome Screen -->
		<Steps.Content
			index={0}
			class="step-panel data-[state=closed]:hidden flex-1 flex flex-col justify-center py-4 sm:py-8 space-y-8"
		>
			<div class="flex flex-col items-center text-center space-y-5">
				<!-- Animated BaristaBar Logo Emblem -->
				<div class="relative flex items-center justify-center welcome-logo-enter">
					<div
						class="welcome-aura absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-primary-500/35 via-secondary-400/25 to-primary-600/30 blur-xl"
						aria-hidden="true"
					></div>
					<div
						class="relative h-24 w-24 sm:h-28 sm:w-28 rounded-[1.75rem] shadow-2xl shadow-primary-500/25 ring-1 ring-white/20 overflow-hidden"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 64 64"
							class="h-full w-full"
							role="img"
							aria-label="BaristaBar logo"
						>
							<defs>
								<linearGradient id="welcome-brand-bg" x1="0" y1="0" x2="1" y2="1">
									<stop offset="0%" stop-color="#2563eb" />
									<stop offset="100%" stop-color="#0ea5e9" />
								</linearGradient>
								<linearGradient id="welcome-shine" x1="0" y1="0" x2="0" y2="1">
									<stop offset="0%" stop-color="#ffffff" stop-opacity="0.28" />
									<stop offset="55%" stop-color="#ffffff" stop-opacity="0" />
								</linearGradient>
							</defs>
							<rect width="64" height="64" rx="16" fill="url(#welcome-brand-bg)" />
							<rect width="64" height="32" rx="16" fill="url(#welcome-shine)" />
							<g
								transform="translate(10, 10) scale(1.8333)"
								fill="none"
								stroke="#f8fafc"
								stroke-width="1.9"
								stroke-linecap="round"
								stroke-linejoin="round"
							>
								<path class="welcome-steam steam-1" d="M6 2.5v2.2" />
								<path class="welcome-steam steam-2" d="M10 1.8v2.6" />
								<path class="welcome-steam steam-3" d="M14 2.5v2.2" />
								<path
									d="M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"
								/>
							</g>
						</svg>
					</div>
				</div>

				<div class="space-y-3 max-w-lg welcome-fade-up" style="animation-delay: 120ms;">
					<span class="badge preset-tonal-primary text-xs font-bold gap-1.5 px-3 py-1">
						<Sparkles class="h-3.5 w-3.5" />
						Home Espresso Companion
					</span>
					<h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
						Welcome to BaristaBar
					</h1>
					<p class="text-sm sm:text-base text-surface-600-400 leading-relaxed">
						Pour the exact milk you need, dial in your grinder for every bag of beans, and stay ahead of machine care — tailored to your espresso machine.
					</p>
				</div>
			</div>

			<!-- 3 Animated Feature Highlight Cards -->
			<div class="grid grid-cols-1 sm:grid-cols-3 gap-3 welcome-fade-up" style="animation-delay: 240ms;">
				<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4 space-y-1.5">
					<div class="flex h-9 w-9 items-center justify-center rounded-xl preset-tonal-primary">
						<Scale class="h-4.5 w-4.5" />
					</div>
					<p class="text-sm font-bold">Zero-Waste Milk</p>
					<p class="text-xs text-surface-600-400 leading-snug">
						Exact carafe lines, milk jug ml, or direct-from-carton estimates for every round.
					</p>
				</div>
				<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4 space-y-1.5">
					<div class="flex h-9 w-9 items-center justify-center rounded-xl preset-tonal-primary">
						<Gauge class="h-4.5 w-4.5" />
					</div>
					<p class="text-sm font-bold">Grinder Dial-In</p>
					<p class="text-xs text-surface-600-400 leading-snug">
						Shot timer and dial recommendations matched to your machine’s burr range.
					</p>
				</div>
				<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4 space-y-1.5">
					<div class="flex h-9 w-9 items-center justify-center rounded-xl preset-tonal-primary">
						<Wrench class="h-4.5 w-4.5" />
					</div>
					<p class="text-sm font-bold">Smart Care Logs</p>
					<p class="text-xs text-surface-600-400 leading-snug">
						Timely reminders for carafe &amp; milk-tube cleans, filters, and descaling.
					</p>
				</div>
			</div>

			<p
				class="text-center text-xs text-surface-500 welcome-fade-up"
				style="animation-delay: 340ms;"
			>
				Guided setup · Takes ~30 seconds · Saved privately offline on your device
			</p>
		</Steps.Content>

		<!-- STEP 2: Visual Brand Selection -->
		<Steps.Content index={1} class="step-panel space-y-6">
			<div class="space-y-1.5">
				<span class="badge preset-tonal-primary text-xs font-bold gap-1">
					<Cpu class="h-3.5 w-3.5" />
					Brand
				</span>
				<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
					Choose your coffee brand
				</h1>
				<p class="text-sm text-surface-600-400">
					Tap your machine’s brand to see matching models.
				</p>
			</div>

			<!-- Visual Brand Cards Grid -->
			<div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
				{#each MACHINE_BRANDS as brand (brand.id)}
					{@const isSelected = selectedBrandId === brand.id}
					{@const modelCount = getPresetsForBrand(brand.id).length}
					<button
						type="button"
						class="card border p-2.5 text-left space-y-2.5 cursor-pointer transition-all overflow-hidden {isSelected
							? 'border-primary-500 bg-primary-500/10 ring-2 ring-primary-500/50 shadow-md'
							: 'border-surface-200-800 bg-surface-100-900/75 hover:border-surface-400-600'}"
						onclick={() => selectBrand(brand.id)}
					>
						<div class="relative rounded-xl overflow-hidden">
							<BrandVisual brandId={brand.id} class="w-full h-auto block" />
							{#if isSelected}
								<span
									class="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full preset-filled-primary-500 shadow-md ring-2 ring-white/80"
								>
									<Check class="h-3.5 w-3.5" />
								</span>
							{/if}
						</div>
						<div class="px-1 space-y-0.5">
							<div class="flex items-center justify-between gap-1">
								<h3 class="font-bold text-sm truncate">{brand.name}</h3>
								<span class="badge preset-tonal-surface text-[10px] font-semibold shrink-0">
									{brand.id === 'custom' ? 'Any' : `${modelCount}`}
								</span>
							</div>
							<p class="text-[11px] text-surface-600-400 truncate">{brand.tagline}</p>
						</div>
					</button>
				{/each}
			</div>
		</Steps.Content>

		<!-- STEP 3: Visual Machine Selection (filtered to selected brand) -->
		<Steps.Content index={2} class="step-panel space-y-6">
			<div class="space-y-1.5">
				<span class="badge preset-tonal-primary text-xs font-bold gap-1">
					<Cpu class="h-3.5 w-3.5" />
					{activeBrandMeta.name}
				</span>
				<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
					{selectedBrandId === 'custom' ? 'Configure your machine' : 'Pick your machine'}
				</h1>
				<p class="text-sm text-surface-600-400">
					{selectedBrandId === 'custom'
						? 'Choose your milk system and grinder dial range.'
						: 'Select the model closest to yours — you can tweak any setting later.'}
				</p>
			</div>

			{#if selectedBrandId !== 'custom'}
				<!-- Visual Machine Preset Cards -->
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
					{#each brandPresets as preset (preset.id)}
						{@const isSelected = selectedPresetId === preset.id}
						<button
							type="button"
							class="card border p-3 text-left space-y-3 cursor-pointer transition-all {isSelected
								? 'border-primary-500 bg-primary-500/10 ring-2 ring-primary-500/50 shadow-md'
								: 'border-surface-200-800 bg-surface-100-900/75 hover:border-surface-400-600'}"
							onclick={() => selectPreset(preset.id)}
						>
							<div class="relative rounded-xl overflow-hidden">
								<MachineVisual presetId={preset.id} milkSystem={preset.milkSystem} class="w-full h-auto block" />
								{#if isSelected}
									<span
										class="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full preset-filled-primary-500 shadow-md ring-2 ring-white/80"
									>
										<Check class="h-3.5 w-3.5" />
									</span>
								{/if}
							</div>
							<div class="px-0.5 space-y-1">
								<h3 class="font-bold text-base leading-snug">{preset.name}</h3>
								<p class="text-xs font-semibold text-primary-600-400">{preset.shortTag}</p>
							</div>
						</button>
					{/each}
				</div>

				<!-- Compact Selected Machine Guide (Milk System & Drinks) -->
				<div class="card border border-primary-500/30 bg-surface-100-900/75 p-4 space-y-3">
					<div class="flex items-center justify-between gap-2 flex-wrap">
						<span class="text-xs font-bold inline-flex items-center gap-1.5">
							<Milk class="h-3.5 w-3.5 text-primary-500" />
							<span>{activePreset.name} · Milk System &amp; Drinks</span>
						</span>
						<span class="badge preset-tonal-primary text-[10px] font-bold">
							{visibleSetupDrinks.length} milk drinks
						</span>
					</div>

					<div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-surface-700-300">
						<div class="rounded-lg bg-surface-50-950/70 border border-surface-200-800/70 p-2.5 space-y-0.5">
							<span class="text-[10px] font-bold uppercase tracking-wider text-primary-600-400 block">
								How It Works
							</span>
							<p class="leading-snug">{activePreset.milkGuide.mechanism}</p>
						</div>
						<div class="rounded-lg bg-surface-50-950/70 border border-surface-200-800/70 p-2.5 space-y-0.5">
							<span class="text-[10px] font-bold uppercase tracking-wider text-primary-600-400 block">
								Cleaning &amp; Tip
							</span>
							<p class="leading-snug">{activePreset.milkGuide.cleaning}</p>
						</div>
					</div>

					<div class="flex flex-wrap gap-1.5 pt-0.5">
						{#each visibleSetupDrinks as drink (drink.id)}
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
			{:else}
				<!-- Live Visual Custom Machine Configurator -->
				<section class="card border border-primary-500/40 bg-surface-100-900/80 p-4 space-y-4">
					<div class="max-w-xs mx-auto">
						<MachineVisual presetId="custom-machine" milkSystem={customMilkSystem} class="w-full h-auto rounded-xl" />
					</div>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Machine Name</span>
						<input
							type="text"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
							placeholder="e.g., Sage Barista, Gaggia Magenta, Krups..."
							bind:value={customMachineName}
						/>
					</label>

					<div class="space-y-1.5">
						<span class="label-text text-xs font-semibold block">Milk System</span>
						<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
							{#each (['dual-carafe', 'single-carafe', 'intake-tube'] as const) as sys (sys)}
								<button
									type="button"
									class="rounded-xl border p-2.5 text-left cursor-pointer transition-all {customMilkSystem === sys
										? 'border-primary-500 bg-primary-500/12 ring-1 ring-primary-500/50'
										: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
									onclick={() => {
										customMilkSystem = sys;
										if (sys === 'intake-tube') {
											customContainerMaxMl = 500;
											customDirectFromCarton = true;
										}
									}}
								>
									<p class="text-xs font-bold">{MILK_SYSTEM_LABELS[sys].title}</p>
									<p class="text-[10px] text-surface-600-400 mt-0.5 leading-snug">
										{MILK_SYSTEM_LABELS[sys].subtitle}
									</p>
								</button>
							{/each}
						</div>
					</div>

					{#if customMilkSystem === 'intake-tube'}
						<Switch
							checked={customDirectFromCarton}
							onCheckedChange={(e) => (customDirectFromCarton = e.checked)}
							class="flex items-center justify-between gap-3 py-1 cursor-pointer"
						>
							<div>
								<Switch.Label class="text-xs font-semibold block">Draw direct from milk carton</Switch.Label>
								<span class="text-[11px] text-surface-600-400">
									No jug overflow cap — toggle anytime on the Brew Bar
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
								{customMilkSystem === 'intake-tube' ? 'Jug Capacity (ml)' : 'Carafe MAX (ml)'}
							</span>
							<input
								type="number"
								min="100"
								max="1500"
								step="10"
								class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
								bind:value={customContainerMaxMl}
							/>
						</label>
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Grinder Dial Max (1–N)</span>
							<input
								type="number"
								min="3"
								max="20"
								step="1"
								class="input bg-surface-50-950 border-surface-200-800 rounded-lg tabular-nums text-sm"
								bind:value={customGrinderMax}
							/>
						</label>
						<div class="space-y-1">
							<span class="label-text text-xs font-semibold block">Dial Increments</span>
							<div class="grid grid-cols-2 gap-1">
								<button
									type="button"
									class="btn btn-sm text-xs font-semibold {customGrinderStep === 0.5
										? 'preset-filled-primary-500'
										: 'preset-tonal-surface'}"
									onclick={() => (customGrinderStep = 0.5)}
								>
									0.5 steps
								</button>
								<button
									type="button"
									class="btn btn-sm text-xs font-semibold {customGrinderStep === 1
										? 'preset-filled-primary-500'
										: 'preset-tonal-surface'}"
									onclick={() => (customGrinderStep = 1)}
								>
									1.0 steps
								</button>
							</div>
						</div>
					</div>
				</section>
			{/if}
		</Steps.Content>

		<Steps.Content index={3} class="step-panel space-y-6">
			<!-- STEP 4: Profile & Appearance -->
			<div class="space-y-2">
				<span class="badge preset-tonal-primary text-xs font-bold gap-1">
					<Coffee class="h-3.5 w-3.5" />
					Your Barista Profile
				</span>
				<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
					Personalize your bar
				</h1>
				<p class="text-sm text-surface-600-400 leading-relaxed">
					Set up your profile name, icon, and preferred theme. You can add household profiles anytime in Settings — all stored privately on your device.
				</p>
			</div>

			<section class="card border border-surface-200-800 bg-surface-100-900/80 p-4 sm:p-5 space-y-5">
				<div class="flex items-center gap-3">
					<div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl preset-tonal-primary">
						<ProfileIcon icon={avatarIcon} class="h-6 w-6" />
					</div>
					<label class="label flex-1 space-y-1">
						<span class="label-text text-xs font-semibold">Your Name or Profile</span>
						<input
							type="text"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm font-semibold"
							placeholder="e.g., Chris, Alex, Morning Barista"
							bind:value={profileName}
						/>
					</label>
				</div>

				<div class="space-y-2">
					<span class="label-text text-xs font-semibold block">Pick a Profile Icon</span>
					<div
						class="grid grid-cols-5 sm:grid-cols-10 gap-1.5"
						role="radiogroup"
						aria-label="Choose profile icon"
					>
						{#each PROFILE_ICON_KEYS as iconKey (iconKey)}
							<button
								type="button"
								class="btn-icon btn-icon-sm transition-all {avatarIcon === iconKey
									? 'preset-filled-primary-500 shadow-sm'
									: 'preset-tonal-surface'}"
								onclick={() => (avatarIcon = iconKey)}
								aria-label="Select {iconKey} icon"
								aria-pressed={avatarIcon === iconKey}
							>
								<ProfileIcon icon={iconKey} class="h-4 w-4" />
							</button>
						{/each}
					</div>
				</div>

				<div class="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-surface-200-800/70">
					<div>
						<span class="text-xs font-semibold block">Theme</span>
						<span class="text-[11px] text-surface-600-400">Preview live — switch anytime in the top bar</span>
					</div>
					<SegmentedControl
						value={themeMode}
						onValueChange={(e) => {
							if (e.value === 'dark' || e.value === 'light') {
								selectTheme(e.value);
							}
						}}
						aria-label="Theme mode"
					>
						<SegmentedControl.Control class="bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg">
							<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
							<SegmentedControl.Item value="dark" class="px-3 py-1.5 text-xs font-semibold cursor-pointer">
								<SegmentedControl.ItemText class="inline-flex items-center gap-1.5">
									<Moon class="h-3.5 w-3.5" />
									Dark
								</SegmentedControl.ItemText>
								<SegmentedControl.ItemHiddenInput />
							</SegmentedControl.Item>
							<SegmentedControl.Item value="light" class="px-3 py-1.5 text-xs font-semibold cursor-pointer">
								<SegmentedControl.ItemText class="inline-flex items-center gap-1.5">
									<Sun class="h-3.5 w-3.5" />
									Light
								</SegmentedControl.ItemText>
								<SegmentedControl.ItemHiddenInput />
							</SegmentedControl.Item>
						</SegmentedControl.Control>
					</SegmentedControl>
				</div>
			</section>
		</Steps.Content>

		<Steps.Content index={4} class="step-panel space-y-6">
			<!-- STEP 5: Pin Favorite Quick Pours & Default Size -->
			<div class="space-y-2">
				<span class="badge preset-tonal-primary text-xs font-bold gap-1">
					<Star class="h-3.5 w-3.5 fill-current" />
					Quick Pours
				</span>
				<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
					Pin your favorite drinks
				</h1>
				<p class="text-sm text-surface-600-400 leading-relaxed">
					Selected drinks appear right at the top of your Brew Bar for one-tap queuing. Pick your usual cup size or customize each drink below.
				</p>
			</div>

			<!-- Usual Cup Size Toolbar -->
			<div
				class="card border border-surface-200-800 bg-surface-100-900/80 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
			>
				<div class="flex items-center gap-2">
					<span class="text-xs font-semibold">Usual Cup Size</span>
					<span class="badge preset-tonal-primary text-[11px] font-bold tabular-nums">
						{selectedFavorites.length} pinned
					</span>
				</div>

				<SegmentedControl
					value={defaultSize}
					onValueChange={(e) => {
						if (e.value && DRINK_SIZES.includes(e.value as DrinkSize)) {
							applyDefaultSizeToAll(e.value as DrinkSize);
						}
					}}
					aria-label="Default favorite drink size"
				>
					<SegmentedControl.Control
						class="grid grid-cols-4 bg-surface-50-950 border border-surface-200-800 p-0.5 rounded-lg w-full sm:w-52"
					>
						<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
						{#each DRINK_SIZES as sz (sz)}
							<SegmentedControl.Item value={sz} class="py-1 text-xs font-bold cursor-pointer text-center">
								<SegmentedControl.ItemText>{sz}</SegmentedControl.ItemText>
								<SegmentedControl.ItemHiddenInput />
							</SegmentedControl.Item>
						{/each}
					</SegmentedControl.Control>
				</SegmentedControl>
			</div>

			<!-- Drink Selection Grid -->
			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				{#each visibleSetupDrinks as drink (drink.id)}
					{@const pinnedSize = selectedMap[drink.id]}
					{@const isPinned = pinnedSize !== undefined}
					{@const displaySize = pinnedSize ?? defaultSize}
					{@const isHot = activeMilkSystem !== 'dual-carafe' || drink.carafe === 'hot'}

					<div
						class="card border p-3.5 space-y-2.5 transition-all {isPinned
							? isHot
								? 'border-primary-500 bg-primary-500/10 ring-1 ring-primary-500/40'
								: 'border-secondary-500 bg-secondary-500/10 ring-1 ring-secondary-500/40'
							: 'border-surface-200-800 bg-surface-100-900/70 hover:border-surface-400-600'}"
					>
						<button
							type="button"
							class="w-full flex items-start justify-between gap-2 text-left cursor-pointer"
							onclick={() => toggleDrinkFavorite(drink.id)}
						>
							<div class="min-w-0">
								<div class="flex items-center gap-1.5 flex-wrap">
									<span class="font-bold text-sm">{drink.name}</span>
									{#if activeMilkSystem === 'dual-carafe'}
										<span
											class="badge text-[10px] font-semibold gap-0.5 {drink.carafe === 'hot'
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
								<p class="text-[11px] text-surface-600-400 tabular-nums mt-0.5">
									Size {displaySize} · {activeUseLines
										? formatLineAmount(drink.sizes[displaySize].ml, activeCarafes[drink.carafe])
										: `~${formatVolume(drink.sizes[displaySize].ml, unit)}`} milk
								</p>
							</div>

							<span
								class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors {isPinned
									? isHot
										? 'preset-filled-primary-500 border-primary-500'
										: 'preset-filled-secondary-500 border-secondary-500'
									: 'border-surface-300-700 bg-surface-50-950'}"
							>
								{#if isPinned}
									<Check class="h-3.5 w-3.5" />
								{/if}
							</span>
						</button>

						{#if isPinned}
							<div class="grid grid-cols-4 gap-1 pt-1 border-t border-surface-200-800/60">
								{#each DRINK_SIZES as sz (sz)}
									<button
										type="button"
										class="rounded-md py-1 text-[11px] font-bold cursor-pointer transition-colors {pinnedSize === sz
											? isHot
												? 'preset-filled-primary-500'
												: 'preset-filled-secondary-500'
											: 'bg-surface-50-950/70 text-surface-700-300 hover:bg-surface-200-800'}"
										onclick={() => setDrinkFavoriteSize(drink.id, sz)}
									>
										{sz}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{/each}
			</div>
		</Steps.Content>

		<Steps.Content index={5} class="step-panel space-y-6">
			<!-- STEP 6: Current Coffee Beans & Starting Grinder Dial -->
			<div class="space-y-2">
				<span class="badge preset-tonal-primary text-xs font-bold gap-1">
					<Gauge class="h-3.5 w-3.5" />
					Grinder Starting Point
				</span>
				<h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight">
					What beans are in your hopper?
				</h1>
				<p class="text-sm text-surface-600-400 leading-relaxed">
					Pick your roast level to get a smart starting position on your {activeDial.min}–{activeDial.max} grinder, or set whatever your machine is currently dialed to.
				</p>
			</div>

			<section class="card border border-surface-200-800 bg-surface-100-900/80 p-4 sm:p-5 space-y-5">
				<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Bean / Blend Name</span>
						<input
							type="text"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
							placeholder="e.g., House Espresso Blend"
							bind:value={beanName}
						/>
					</label>
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Roaster (optional)</span>
						<input
							type="text"
							class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
							placeholder="e.g., Local Roastery"
							bind:value={beanRoaster}
						/>
					</label>
				</div>

				<!-- Roast Level Picker -->
				<div class="space-y-2">
					<span class="label-text text-xs font-semibold block">Roast Level</span>
					<div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
						{#each ROAST_LEVEL_OPTIONS as opt (opt.id)}
							{@const suggested = getRoastSuggestedDial(opt.id, activeDial)}
							<button
								type="button"
								class="rounded-xl border p-2.5 text-left cursor-pointer transition-all {roastLevel === opt.id
									? 'border-primary-500 bg-primary-500/12 ring-1 ring-primary-500/50'
									: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
								onclick={() => selectRoast(opt.id)}
							>
								<p class="text-xs font-bold">{opt.label}</p>
								<p class="text-[11px] text-surface-600-400 tabular-nums mt-0.5">
									Suggested dial: #{formatGrinderSetting(suggested, activeDial)}
								</p>
							</button>
						{/each}
					</div>
					<p class="text-xs text-surface-600-400 rounded-lg bg-surface-200-800/50 px-3 py-2">
						{currentRoastPreset.tip}
					</p>
				</div>

				<!-- Grinder Dial Selector -->
				<div class="space-y-2">
					<div class="flex items-center justify-between gap-2 text-xs">
						<span class="font-semibold">Starting Grinder Dial ({activeDial.min}–{activeDial.max})</span>
						<div class="flex items-center gap-1.5">
							<button
								type="button"
								class="btn-icon btn-icon-xs preset-tonal-surface"
								onclick={() =>
									(grinderSetting = clampGrinderSetting(grinderSetting - activeDial.step, activeDial))}
								disabled={grinderSetting <= activeDial.min}
								aria-label="Finer step"
							>
								<Minus class="h-3.5 w-3.5" />
							</button>
							<span class="badge preset-filled-primary-500 text-xs font-extrabold tabular-nums px-2.5">
								Setting {formatGrinderSetting(grinderSetting, activeDial)} / {activeDial.max}
							</span>
							<button
								type="button"
								class="btn-icon btn-icon-xs preset-tonal-surface"
								onclick={() =>
									(grinderSetting = clampGrinderSetting(grinderSetting + activeDial.step, activeDial))}
								disabled={grinderSetting >= activeDial.max}
								aria-label="Coarser step"
							>
								<Plus class="h-3.5 w-3.5" />
							</button>
						</div>
					</div>

					<div class="grid {dialGridClass} gap-1.5">
						{#each dialStops as stop (stop)}
							{@const isExact = grinderSetting === stop}
							{@const isHalfAbove = activeDial.step === 0.5 && grinderSetting === stop + 0.5}
							<button
								type="button"
								class="relative rounded-lg border py-2 text-center text-xs font-bold tabular-nums cursor-pointer transition-all {isExact
									? 'preset-filled-primary-500 border-primary-500 shadow-sm'
									: 'bg-surface-50-950 border-surface-200-800 hover:border-primary-500/50'}"
								onclick={() => (grinderSetting = stop)}
							>
								{stop}
								{#if isHalfAbove}
									<span
										class="absolute -right-1.5 top-1/2 -translate-y-1/2 z-10 h-3.5 w-2 rounded-full bg-primary-500 ring-2 ring-surface-100-900"
									></span>
								{/if}
							</button>
						{/each}
					</div>
					<div class="flex items-center justify-between text-[11px] text-surface-600-400">
						<span>{activeDial.min} · Finest</span>
						<span>{dialMid} · Middle</span>
						<span>{activeDial.max} · Coarsest</span>
					</div>
				</div>

				<!-- Aroma Intensity -->
				<div class="space-y-2 pt-1 border-t border-surface-200-800/70">
					<div class="flex items-center justify-between text-xs font-semibold">
						<span class="inline-flex items-center gap-1.5">
							<Coffee class="h-3.5 w-3.5 text-primary-500" />
							Preferred Coffee Aroma
						</span>
						<span class="tabular-nums">{aromaLevel} / 5 beans</span>
					</div>
					<div class="grid grid-cols-5 gap-1.5">
						{#each [1, 2, 3, 4, 5] as lvl (lvl)}
							<button
								type="button"
								class="rounded-lg py-1.5 text-xs font-bold tabular-nums cursor-pointer transition-colors {aromaLevel === lvl
									? 'preset-filled-primary-500'
									: 'bg-surface-50-950 border border-surface-200-800 hover:border-primary-500/50'}"
								onclick={() => (aromaLevel = lvl as 1 | 2 | 3 | 4 | 5)}
							>
								{lvl}
							</button>
						{/each}
					</div>
				</div>

				<p class="text-[11px] text-surface-600-400 leading-snug">
					{#if activeDial.electronic}
						<strong>Electronic Auto-Grinder (P.R.G.):</strong> Your machine automatically shifts grind fineness per hot or Cold Brew drink in its menu — use this scale to track your preferred baseline per bean.
					{:else}
						Tip: Only turn your machine’s grinder dial while the grinder is actively running, and pull {activeDial.settlingBrews} shots before judging an adjustment. You can dial in shots anytime under <strong>Calibrate → Grinder Dial-In</strong>.
					{/if}
				</p>
			</section>
		</Steps.Content>
	</main>

	<!-- Sticky Bottom Action Bar (Skeleton Steps Prev / Next Triggers) -->
	<footer
		class="sticky bottom-0 z-20 border-t border-surface-200-800 bg-surface-100-900/95 backdrop-blur-md px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
	>
		<div
			class="mx-auto w-full max-w-2xl flex items-center gap-3 {step === 0
				? 'justify-center'
				: 'justify-between'}"
		>
			{#if step > 0}
				<Steps.PrevTrigger class="btn preset-tonal-surface text-sm font-semibold">
					<ArrowLeft class="h-4 w-4" />
					<span>Back</span>
				</Steps.PrevTrigger>
			{/if}

			<Steps.NextTrigger
				class="btn preset-filled-primary-500 text-sm font-bold {step === 0
					? 'w-full sm:w-auto sm:min-w-[220px] py-2.5 text-base shadow-lg shadow-primary-500/20'
					: ''}"
			>
				{#if step === 0}
					<span>Get Started</span>
					<ArrowRight class="h-4 w-4" />
				{:else if step < setupSteps.length - 1}
					<span>Continue</span>
					<ArrowRight class="h-4 w-4" />
				{:else}
					<Sparkles class="h-4 w-4" />
					<span>Start Brewing</span>
				{/if}
			</Steps.NextTrigger>
		</div>
	</footer>
</Steps>

<style>
	.welcome-logo-enter {
		animation: welcomeLogoPop 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.welcome-aura {
		animation: welcomeAuraPulse 3.8s ease-in-out infinite;
	}

	.welcome-fade-up {
		animation: welcomeFadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	.welcome-steam {
		transform-origin: center;
		animation: steamRise 2.4s ease-in-out infinite;
	}

	.steam-1 {
		animation-delay: 0s;
	}

	.steam-2 {
		animation-delay: 0.45s;
	}

	.steam-3 {
		animation-delay: 0.9s;
	}

	:global(.step-panel[data-state='open']) {
		animation: stepPanelEnter 0.28s cubic-bezier(0.16, 1, 0.3, 1) both;
	}

	@keyframes welcomeLogoPop {
		0% {
			opacity: 0;
			transform: translateY(14px) scale(0.86);
		}
		100% {
			opacity: 1;
			transform: translateY(0) scale(1);
		}
	}

	@keyframes welcomeAuraPulse {
		0%,
		100% {
			opacity: 0.55;
			transform: scale(0.96);
		}
		50% {
			opacity: 0.95;
			transform: scale(1.06);
		}
	}

	@keyframes welcomeFadeUp {
		0% {
			opacity: 0;
			transform: translateY(14px);
		}
		100% {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes steamRise {
		0%,
		100% {
			opacity: 0.45;
			transform: translateY(0.8px);
		}
		50% {
			opacity: 1;
			transform: translateY(-1.3px);
		}
	}

	@keyframes stepPanelEnter {
		0% {
			opacity: 0;
			transform: translateY(8px);
		}
		100% {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.welcome-logo-enter,
		.welcome-aura,
		.welcome-fade-up,
		.welcome-steam,
		:global(.step-panel[data-state='open']) {
			animation: none !important;
		}
	}
</style>
