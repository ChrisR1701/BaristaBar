<script lang="ts">
	import { onDestroy } from 'svelte';
	import { Accordion, Dialog, Portal, Slider } from '@skeletonlabs/skeleton-svelte';
	import {
		AlertTriangle,
		ArrowLeft,
		ArrowRight,
		Check,
		CheckCircle2,
		ChevronDown,
		Coffee,
		Edit3,
		Gauge,
		History,
		Minus,
		Pause,
		Play,
		Plus,
		RotateCcw,
		Sparkles,
		Timer,
		Trash2,
		X
	} from 'lucide-svelte';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		ROAST_LEVEL_OPTIONS,
		type BeanProfile,
		type RoastLevel,
		type ShotCrema,
		type ShotFlowSpeed,
		type ShotPuck,
		type ShotTaste
	} from '$lib/types/domain';
	import {
		clampGrinderSetting,
		diagnoseShot,
		evaluateShotTime,
		formatGrinderSetting,
		getDialStops,
		getRoastPreset,
		getRoastSuggestedDial,
		TARGET_SHOT_MAX_SEC,
		TARGET_SHOT_MIN_SEC
	} from '$lib/utils/grinder';

	const dial = $derived(appStore.state.machine.grinderDial);
	const dialStops = $derived(getDialStops(dial));
	const dialMid = $derived(Math.round((dial.min + dial.max) / 2));
	const dialGridClass = $derived(
		dialStops.length === 5
			? 'grid-cols-5'
			: dialStops.length === 6
				? 'grid-cols-6'
				: dialStops.length === 7
					? 'grid-cols-7'
					: 'grid-cols-6'
	);
	const settlingSteps = $derived(
		Array.from({ length: dial.settlingBrews }, (_, i) => i + 1)
	);
	const activeBean = $derived(appStore.activeBean);
	const roastPreset = $derived(getRoastPreset(activeBean.roastLevel));

	// --- Shot Timer State ---
	let timerRunning = $state(false);
	let elapsedMs = $state(0);
	let startedAtMs = $state(0);
	let intervalId: ReturnType<typeof setInterval> | null = null;

	const elapsedSeconds = $derived(Math.round((elapsedMs / 1000) * 10) / 10);
	const timerEval = $derived(elapsedSeconds > 0 ? evaluateShotTime(elapsedSeconds) : null);
	const timerPercent = $derived(Math.min(100, (elapsedSeconds / 40) * 100));

	function startTimer() {
		if (timerRunning) return;
		startedAtMs = Date.now() - elapsedMs;
		timerRunning = true;
		intervalId = setInterval(() => {
			elapsedMs = Date.now() - startedAtMs;
		}, 100);
	}

	function pauseTimer() {
		if (!timerRunning) return;
		elapsedMs = Date.now() - startedAtMs;
		timerRunning = false;
		if (intervalId !== null) {
			clearInterval(intervalId);
			intervalId = null;
		}
	}

	function resetTimer() {
		pauseTimer();
		elapsedMs = 0;
	}

	function handleManualSeconds(raw: string) {
		pauseTimer();
		const num = Number(raw);
		if (!Number.isFinite(num) || num <= 0) {
			elapsedMs = 0;
			return;
		}
		elapsedMs = Math.min(120, Math.round(num * 10) / 10) * 1000;
	}

	onDestroy(() => {
		if (intervalId !== null) clearInterval(intervalId);
	});

	// --- Shot Assessment Cues ---
	let flow = $state<ShotFlowSpeed>('steady');
	let crema = $state<ShotCrema>('hazelnut');
	let taste = $state<ShotTaste>('balanced');
	let puck = $state<ShotPuck>('skip');
	let shotNotes = $state('');

	const diagnosis = $derived(
		diagnoseShot({
			currentSetting: activeBean.grinderSetting,
			aromaLevel: activeBean.aromaLevel,
			flow,
			crema,
			taste,
			puck,
			shotSeconds: elapsedSeconds > 0 ? elapsedSeconds : undefined,
			settlingBrewsRemaining: activeBean.settlingBrewsRemaining,
			dial
		})
	);

	function resetAssessment() {
		resetTimer();
		flow = 'steady';
		crema = 'hazelnut';
		taste = 'balanced';
		puck = 'skip';
		shotNotes = '';
	}

	function handleApplyRecommendation() {
		pauseTimer();
		const isSweetSpot = diagnosis.verdict === 'sweet-spot';
		const canApplyDial =
			!isSweetSpot &&
			diagnosis.verdict !== 'mixed' &&
			!diagnosis.atDialLimit &&
			diagnosis.recommendedSetting !== activeBean.grinderSetting;

		appStore.logGrinderShot({
			shotSeconds: elapsedSeconds > 0 ? elapsedSeconds : undefined,
			flow,
			crema,
			taste,
			puck,
			verdict: diagnosis.verdict,
			recommendedSetting: diagnosis.recommendedSetting,
			applyRecommended: canApplyDial,
			markDialedIn: isSweetSpot,
			notes: shotNotes
		});
		shotNotes = '';
		resetTimer();
	}

	function handleLogOnly() {
		pauseTimer();
		appStore.logGrinderShot({
			shotSeconds: elapsedSeconds > 0 ? elapsedSeconds : undefined,
			flow,
			crema,
			taste,
			puck,
			verdict: diagnosis.verdict,
			recommendedSetting: diagnosis.recommendedSetting,
			applyRecommended: false,
			markDialedIn: false,
			notes: shotNotes
		});
		shotNotes = '';
	}

	// --- Bean Editor Dialog ---
	let beanDialogOpen = $state(false);
	let editingBean = $state<BeanProfile | null>(null);
	let beanName = $state('');
	let beanRoaster = $state('');
	let beanRoastLevel = $state<RoastLevel>('medium');
	let beanDial = $state(3.5);
	let beanAroma = $state<number>(3);
	let beanNotes = $state('');

	function openAddBean() {
		editingBean = null;
		beanName = '';
		beanRoaster = '';
		beanRoastLevel = 'medium';
		const preset = getRoastPreset('medium');
		beanDial = getRoastSuggestedDial('medium', dial);
		beanAroma = preset.suggestedAroma;
		beanNotes = '';
		beanDialogOpen = true;
	}

	function openEditBean(bean: BeanProfile) {
		editingBean = bean;
		beanName = bean.name;
		beanRoaster = bean.roaster;
		beanRoastLevel = bean.roastLevel;
		beanDial = clampGrinderSetting(bean.grinderSetting, dial);
		beanAroma = bean.aromaLevel;
		beanNotes = bean.notes;
		beanDialogOpen = true;
	}

	function selectRoastInDialog(roast: RoastLevel) {
		beanRoastLevel = roast;
		if (!editingBean) {
			const preset = getRoastPreset(roast);
			beanDial = getRoastSuggestedDial(roast, dial);
			beanAroma = preset.suggestedAroma;
		}
	}

	function handleSaveBean(e: SubmitEvent) {
		e.preventDefault();
		if (!beanName.trim()) return;
		appStore.upsertBean({
			id: editingBean?.id,
			name: beanName,
			roaster: beanRoaster,
			roastLevel: beanRoastLevel,
			grinderSetting: beanDial,
			aromaLevel: Math.min(5, Math.max(1, Math.round(beanAroma))) as 1 | 2 | 3 | 4 | 5,
			notes: beanNotes
		});
		beanDialogOpen = false;
	}

	const flowOptions: ReadonlyArray<{ value: ShotFlowSpeed; title: string; desc: string }> = [
		{ value: 'gushing', title: 'Fast / Gushing', desc: 'Rushes out watery or splashing' },
		{ value: 'steady', title: 'Steady Honey', desc: 'Smooth, syrupy stream' },
		{ value: 'slow', title: 'Slow / Drips', desc: 'Struggles or drips slowly' }
	];

	const cremaOptions: ReadonlyArray<{ value: ShotCrema; title: string; desc: string }> = [
		{ value: 'pale-thin', title: 'Pale & Thin', desc: 'Blonde, foamy, fades quickly' },
		{ value: 'hazelnut', title: 'Rich Hazelnut', desc: 'Warm caramel / tiger-striped' },
		{ value: 'dark-hollow', title: 'Dark / Hollow', desc: 'Very dark brown or pale center' }
	];

	const tasteOptions: ReadonlyArray<{ value: ShotTaste; title: string; desc: string }> = [
		{ value: 'sour-watery', title: 'Sour / Watery', desc: 'Sharp, tart, or thin body' },
		{ value: 'balanced', title: 'Balanced & Sweet', desc: 'Smooth, rich, clean finish' },
		{ value: 'bitter-harsh', title: 'Bitter / Harsh', desc: 'Burnt, dry, or astringent' }
	];

	const puckOptions: ReadonlyArray<{ value: ShotPuck; label: string }> = [
		{ value: 'skip', label: 'Skip' },
		{ value: 'dry-crumbly', label: 'Dry / Crumbly' },
		{ value: 'firm', label: 'Firm Puck' },
		{ value: 'muddy', label: 'Muddy / Soupy' }
	];

	function verdictBadgeClass(verdict: string): string {
		if (verdict === 'sweet-spot') return 'preset-tonal-success';
		if (verdict === 'mixed') return 'preset-tonal-warning';
		return 'preset-tonal-primary';
	}

	function verdictShortLabel(verdict: string): string {
		if (verdict === 'sweet-spot') return 'Sweet Spot';
		if (verdict === 'finer') return 'Go Finer';
		if (verdict === 'coarser') return 'Go Coarser';
		return 'Mixed';
	}
</script>

<div class="space-y-5">
	{#if dial.electronic}
		<div class="rounded-xl border border-primary-500/35 bg-primary-500/10 p-3.5 text-xs flex items-start gap-2.5">
			<Sparkles class="h-4 w-4 text-primary-500 shrink-0 mt-0.5" />
			<p class="leading-relaxed text-surface-800-200">
				<strong>{appStore.state.machine.name} Electronic Auto-Grinder (P.R.G.):</strong> Your machine automatically shifts grind fineness between hot espresso and Cold Brew per recipe. Use this tracker to log shot times and your preferred fineness baseline per bean in the drink menu.
			</p>
		</div>
	{/if}

	<!-- Active Bean & Grinder Dial Header Card -->
	<section class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-4">
		<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
			<div class="flex items-start gap-2.5 min-w-0">
				<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl preset-tonal-primary">
					<Gauge class="h-5 w-5" />
				</div>
				<div class="min-w-0">
					<div class="flex items-center gap-2 flex-wrap">
						<h3 class="font-bold text-base truncate">{activeBean.name}</h3>
						<span class="badge preset-tonal-surface text-[10px] font-semibold">
							{roastPreset.label}
						</span>
						{#if activeBean.dialedIn}
							<span class="badge preset-tonal-success text-[10px] font-semibold gap-0.5">
								<Check class="h-3 w-3" />
								Dialed In
							</span>
						{/if}
					</div>
					<p class="text-xs text-surface-600-400 truncate">
						{#if activeBean.roaster}
							{activeBean.roaster} ·
						{/if}
						{roastPreset.tip}
					</p>
				</div>
			</div>

			<div class="flex items-center gap-2 flex-wrap shrink-0">
				{#if appStore.state.grinder.beans.length > 1}
					<select
						class="select bg-surface-50-950 border-surface-200-800 rounded-lg text-xs py-1.5 max-w-[180px]"
						value={activeBean.id}
						onchange={(e) => appStore.setActiveBean(e.currentTarget.value)}
						aria-label="Select active bean bag"
					>
						{#each appStore.state.grinder.beans as bean (bean.id)}
							<option value={bean.id}>
								{bean.name} (#{formatGrinderSetting(bean.grinderSetting, dial)})
							</option>
						{/each}
					</select>
				{/if}
				<button
					type="button"
					class="btn btn-sm preset-tonal-surface"
					onclick={() => openEditBean(activeBean)}
					title="Edit active bean"
				>
					<Edit3 class="h-3.5 w-3.5" />
					<span>Edit</span>
				</button>
				<button type="button" class="btn btn-sm preset-filled-primary-500 font-semibold" onclick={openAddBean}>
					<Plus class="h-4 w-4" />
					<span>New Bean</span>
				</button>
			</div>
		</div>

		<!-- Interactive Grinder Dial Strip + Aroma -->
		<div class="grid grid-cols-1 md:grid-cols-12 gap-4 items-center pt-1">
			<div class="md:col-span-8 space-y-2">
				<div class="flex items-center justify-between gap-2 text-xs">
					<span class="font-semibold text-surface-700-300">
						Current Grinder Dial ({appStore.state.machine.name})
					</span>
					<div class="flex items-center gap-1.5">
						<button
							type="button"
							class="btn-icon btn-icon-xs preset-tonal-surface"
							onclick={() => appStore.adjustActiveBeanDial(activeBean.grinderSetting - dial.step)}
							disabled={activeBean.grinderSetting <= dial.min}
							aria-label="{dial.step} step finer"
							title="{dial.step} step finer"
						>
							<Minus class="h-3.5 w-3.5" />
						</button>
						<span class="badge preset-filled-primary-500 text-xs font-extrabold tabular-nums px-2.5">
							Setting {formatGrinderSetting(activeBean.grinderSetting, dial)} / {dial.max}
						</span>
						<button
							type="button"
							class="btn-icon btn-icon-xs preset-tonal-surface"
							onclick={() => appStore.adjustActiveBeanDial(activeBean.grinderSetting + dial.step)}
							disabled={activeBean.grinderSetting >= dial.max}
							aria-label="{dial.step} step coarser"
							title="{dial.step} step coarser"
						>
							<Plus class="h-3.5 w-3.5" />
						</button>
					</div>
				</div>

				<!-- Interactive Dial Scale -->
				<div class="grid {dialGridClass} gap-1.5">
					{#each dialStops as stop (stop)}
						{@const isExact = activeBean.grinderSetting === stop}
						{@const isHalfAbove = dial.step === 0.5 && activeBean.grinderSetting === stop + 0.5}
						<button
							type="button"
							class="relative rounded-lg border py-2 text-center text-xs font-bold tabular-nums cursor-pointer transition-all {isExact
								? 'preset-filled-primary-500 border-primary-500 shadow-sm'
								: 'bg-surface-50-950 border-surface-200-800 hover:border-primary-500/50'}"
							onclick={() => appStore.adjustActiveBeanDial(stop)}
							aria-label="Set grinder dial to {stop}"
						>
							{stop}
							{#if isHalfAbove}
								<span
									class="absolute -right-1.5 top-1/2 -translate-y-1/2 z-10 h-3.5 w-2 rounded-full bg-primary-500 ring-2 ring-surface-100-900"
									title="Half-click at {stop}.5"
								></span>
							{/if}
						</button>
					{/each}
				</div>
				<div class="flex items-center justify-between text-[11px] text-surface-600-400">
					<span>{dial.min} · Finest (slower, richer)</span>
					<span>{dialMid} · Middle</span>
					<span>{dial.max} · Coarsest (faster, lighter)</span>
				</div>
			</div>

			<!-- Quick Aroma Selector -->
			<div class="md:col-span-4 rounded-xl bg-surface-200-800/50 border border-surface-300-700/50 p-3 space-y-2">
				<div class="flex items-center justify-between text-xs">
					<span class="font-semibold inline-flex items-center gap-1.5">
						<Coffee class="h-3.5 w-3.5 text-primary-500" />
						Coffee Aroma
					</span>
					<span class="font-bold tabular-nums">{activeBean.aromaLevel} / 5 beans</span>
				</div>
				<div class="grid grid-cols-5 gap-1">
					{#each [1, 2, 3, 4, 5] as lvl (lvl)}
						<button
							type="button"
							class="rounded-md py-1.5 text-xs font-bold tabular-nums cursor-pointer transition-colors {activeBean.aromaLevel === lvl
								? 'preset-filled-primary-500'
								: 'bg-surface-50-950 border border-surface-200-800 hover:border-primary-500/50'}"
							onclick={() => appStore.setActiveBeanAroma(lvl as 1 | 2 | 3 | 4 | 5)}
						>
							{lvl}
						</button>
					{/each}
				</div>
				<p class="text-[11px] text-surface-600-400 leading-snug">
					Higher aroma doses more coffee per shot and slows extraction slightly.
				</p>
			</div>
		</div>

		<!-- Grind Retention Settling Banner -->
		{#if activeBean.settlingBrewsRemaining > 0}
			{@const completedSettling = Math.max(0, dial.settlingBrews - activeBean.settlingBrewsRemaining)}
			<div
				class="rounded-xl border border-warning-500/45 bg-warning-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
			>
				<div class="space-y-1.5 min-w-0">
					<div class="flex items-center gap-2 flex-wrap">
						<AlertTriangle class="h-4 w-4 text-warning-500 shrink-0" />
						<p class="text-xs sm:text-sm font-bold">
							Settling Brews: {completedSettling} / {dial.settlingBrews} pulled
							{#if activeBean.lastAdjustedFrom !== undefined}
								<span class="font-normal text-surface-600-400 tabular-nums">
									({formatGrinderSetting(activeBean.lastAdjustedFrom, dial)} → {formatGrinderSetting(activeBean.grinderSetting, dial)})
								</span>
							{/if}
						</p>
					</div>
					<p class="text-xs text-surface-700-300 leading-snug">
						<strong>Only turn the dial while the grinder is actively running.</strong> Pull
						<strong>{activeBean.settlingBrewsRemaining}</strong> more
						{activeBean.settlingBrewsRemaining === 1 ? 'coffee' : 'coffees'} so retained grounds clear the chute before turning again.
					</p>
					<div class="flex items-center gap-1.5 pt-0.5">
						{#each settlingSteps as stepNum (stepNum)}
							<span
								class="h-2 w-10 rounded-full transition-colors {stepNum <= completedSettling
									? 'bg-success-500'
									: 'bg-warning-500/35'}"
							></span>
						{/each}
						<span class="text-[11px] text-surface-600-400 ml-1">
							Brew Bar logs count automatically too
						</span>
					</div>
				</div>

				<div class="flex items-center gap-2 shrink-0">
					<button
						type="button"
						class="btn btn-sm preset-filled-primary-500 font-semibold"
						onclick={() => appStore.recordSettlingBrew(1)}
					>
						<Coffee class="h-3.5 w-3.5" />
						<span>Count 1 Brew</span>
					</button>
					<button
						type="button"
						class="btn btn-sm preset-tonal-surface text-xs"
						onclick={() => appStore.clearSettlingBrews()}
					>
						Ready Now
					</button>
				</div>
			</div>
		{/if}
	</section>

	<!-- Main 2-Column Dial-In Workspace -->
	<div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
		<!-- LEFT: Shot Timer & Visual/Taste Assessment -->
		<section class="lg:col-span-7 space-y-5">
			<!-- Built-in Shot Timer -->
			<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-4">
				<div class="flex items-center justify-between gap-2 flex-wrap">
					<div class="flex items-center gap-2">
						<span class="badge preset-filled-primary-500 text-xs font-bold">Step 1</span>
						<h3 class="font-bold text-sm sm:text-base inline-flex items-center gap-1.5">
							<Timer class="h-4 w-4 text-primary-500" />
							<span>Espresso Shot Timer</span>
							<span class="text-xs font-normal text-surface-500">(optional)</span>
						</h3>
					</div>

					{#if timerEval}
						<span
							class="badge text-[11px] font-semibold {timerEval.zone === 'sweet-spot'
								? 'preset-tonal-success'
								: timerEval.zone === 'slightly-fast' || timerEval.zone === 'slightly-slow'
									? 'preset-tonal-warning'
									: 'preset-tonal-error'}"
						>
							{timerEval.label}
						</span>
					{:else}
						<span class="text-[11px] text-surface-600-400">
							Target: {TARGET_SHOT_MIN_SEC}–{TARGET_SHOT_MAX_SEC} s from first drop
						</span>
					{/if}
				</div>

				<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
					<div class="flex items-baseline gap-3">
						<span class="text-4xl font-extrabold tabular-nums tracking-tight">
							{elapsedSeconds.toFixed(1)}<span class="text-lg font-semibold text-surface-600-400 ml-1">s</span>
						</span>
						<div class="flex items-center gap-1.5">
							{#if timerRunning}
								<button
									type="button"
									class="btn btn-sm preset-filled-warning-500 font-semibold"
									onclick={pauseTimer}
								>
									<Pause class="h-4 w-4" />
									<span>Stop</span>
								</button>
							{:else}
								<button
									type="button"
									class="btn btn-sm preset-filled-primary-500 font-semibold"
									onclick={startTimer}
								>
									<Play class="h-4 w-4" />
									<span>{elapsedMs > 0 ? 'Resume' : 'Start'}</span>
								</button>
							{/if}
							<button
								type="button"
								class="btn btn-sm preset-tonal-surface"
								onclick={resetTimer}
								disabled={elapsedMs === 0 && !timerRunning}
								aria-label="Reset shot timer"
							>
								<RotateCcw class="h-3.5 w-3.5" />
							</button>
						</div>
					</div>

					<label class="flex items-center gap-2 text-xs text-surface-600-400">
						<span>Or enter sec:</span>
						<input
							type="number"
							min="0"
							max="120"
							step="1"
							class="input w-20 py-1 px-2 text-sm tabular-nums bg-surface-50-950 border-surface-200-800 rounded-lg"
							value={elapsedSeconds > 0 ? Math.round(elapsedSeconds) : ''}
							placeholder="22"
							onchange={(e) => handleManualSeconds(e.currentTarget.value)}
						/>
					</label>
				</div>

				<!-- Visual 0–40 s Extraction Sweet-Spot Track -->
				<div class="space-y-1">
					<div class="relative h-3 rounded-full bg-surface-200-800 overflow-hidden">
						<!-- Sweet spot highlight: 18s..26s on a 0..40s scale = 45%..65% -->
						<div
							class="absolute inset-y-0 bg-success-500/35 border-x border-success-500/70"
							style="left: 45%; width: 20%;"
						></div>
						<!-- Live elapsed fill -->
						{#if elapsedSeconds > 0}
							<div
								class="absolute inset-y-0 left-0 transition-all duration-100 rounded-full {timerEval?.zone === 'sweet-spot'
									? 'bg-success-500'
									: timerEval?.zone === 'very-fast' || timerEval?.zone === 'very-slow'
										? 'bg-error-500'
										: 'bg-warning-500'}"
								style="width: {timerPercent}%;"
							></div>
						{/if}
					</div>
					<div class="flex justify-between text-[10px] text-surface-500 tabular-nums">
						<span>0 s</span>
						<span>15 s (Fast)</span>
						<span class="font-bold text-success-600-400">18–26 s Sweet Spot</span>
						<span>32 s+ (Slow)</span>
					</div>
				</div>
				<p class="text-xs text-surface-600-400">
					Brew a single Espresso and tap <strong>Start</strong> as the first dark drops hit your cup; tap <strong>Stop</strong> when the pour finishes.
				</p>
			</div>

			<!-- Step 2: Observable Cues -->
			<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-4">
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<span class="badge preset-filled-primary-500 text-xs font-bold">Step 2</span>
						<h3 class="font-bold text-sm sm:text-base">How Did the Shot Look &amp; Taste?</h3>
					</div>
					<button
						type="button"
						class="text-xs font-semibold text-primary-500 hover:underline cursor-pointer"
						onclick={resetAssessment}
					>
						Reset cues
					</button>
				</div>

				<!-- Flow Speed -->
				<div class="space-y-1.5">
					<span class="text-xs font-semibold text-surface-700-300 block">1. Flow Speed</span>
					<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
						{#each flowOptions as opt (opt.value)}
							<button
								type="button"
								class="rounded-xl border p-3 text-left cursor-pointer transition-all {flow === opt.value
									? 'border-primary-500 bg-primary-500/12 ring-1 ring-primary-500/50'
									: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
								onclick={() => (flow = opt.value)}
							>
								<p class="text-xs font-bold">{opt.title}</p>
								<p class="text-[11px] text-surface-600-400 mt-0.5 leading-snug">{opt.desc}</p>
							</button>
						{/each}
					</div>
				</div>

				<!-- Crema -->
				<div class="space-y-1.5">
					<span class="text-xs font-semibold text-surface-700-300 block">2. Crema Appearance</span>
					<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
						{#each cremaOptions as opt (opt.value)}
							<button
								type="button"
								class="rounded-xl border p-3 text-left cursor-pointer transition-all {crema === opt.value
									? 'border-primary-500 bg-primary-500/12 ring-1 ring-primary-500/50'
									: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
								onclick={() => (crema = opt.value)}
							>
								<p class="text-xs font-bold">{opt.title}</p>
								<p class="text-[11px] text-surface-600-400 mt-0.5 leading-snug">{opt.desc}</p>
							</button>
						{/each}
					</div>
				</div>

				<!-- Taste -->
				<div class="space-y-1.5">
					<span class="text-xs font-semibold text-surface-700-300 block">3. Taste in the Cup</span>
					<div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
						{#each tasteOptions as opt (opt.value)}
							<button
								type="button"
								class="rounded-xl border p-3 text-left cursor-pointer transition-all {taste === opt.value
									? 'border-primary-500 bg-primary-500/12 ring-1 ring-primary-500/50'
									: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
								onclick={() => (taste = opt.value)}
							>
								<p class="text-xs font-bold">{opt.title}</p>
								<p class="text-[11px] text-surface-600-400 mt-0.5 leading-snug">{opt.desc}</p>
							</button>
						{/each}
					</div>
				</div>

				<!-- Optional Puck Check -->
				<div class="space-y-1.5">
					<span class="text-xs font-semibold text-surface-700-300 block">
						4. Spent Coffee Puck <span class="font-normal text-surface-500">(optional — in grounds bin)</span>
					</span>
					<div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
						{#each puckOptions as opt (opt.value)}
							<button
								type="button"
								class="rounded-lg border px-2.5 py-2 text-xs font-semibold cursor-pointer transition-colors {puck === opt.value
									? 'preset-filled-primary-500 border-primary-500'
									: 'border-surface-200-800 bg-surface-50-950/60 hover:border-surface-400-600'}"
								onclick={() => (puck = opt.value)}
							>
								{opt.label}
							</button>
						{/each}
					</div>
				</div>

				<label class="label space-y-1">
					<span class="label-text text-xs font-semibold">Optional Shot Note</span>
					<input
						type="text"
						class="input bg-surface-50-950 border-surface-200-800 rounded-lg text-sm"
						placeholder="e.g., Freshly opened bag, single espresso"
						bind:value={shotNotes}
					/>
				</label>
			</div>
		</section>

		<!-- RIGHT: Step 3 Recommendation, Bean Library & Shot History -->
		<aside class="lg:col-span-5 space-y-5">
			<!-- Recommendation Card -->
			<div
				class="card border bg-surface-100-900/80 p-5 space-y-4 {diagnosis.verdict === 'sweet-spot'
					? 'border-success-500/50'
					: diagnosis.verdict === 'mixed' || diagnosis.atDialLimit
						? 'border-warning-500/50'
						: 'border-primary-500/45'}"
			>
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<span class="badge preset-filled-primary-500 text-xs font-bold">Step 3</span>
						<h3 class="font-bold text-base">Grinder Recommendation</h3>
					</div>
					<span class="badge text-xs font-bold {verdictBadgeClass(diagnosis.verdict)}">
						{verdictShortLabel(diagnosis.verdict)}
					</span>
				</div>

				<div class="rounded-xl bg-surface-200-800/60 p-4 space-y-3">
					<div class="flex items-center justify-between gap-3">
						<div>
							<p class="text-[11px] uppercase tracking-wider text-surface-600-400 font-semibold">
								Suggested Dial
							</p>
							<div class="flex items-center gap-2 mt-0.5">
								<span class="text-2xl sm:text-3xl font-extrabold tabular-nums">
									{formatGrinderSetting(activeBean.grinderSetting, dial)}
								</span>
								{#if diagnosis.deltaClicks !== 0}
									{#if diagnosis.deltaClicks < 0}
										<ArrowLeft class="h-5 w-5 text-primary-500" />
									{:else}
										<ArrowRight class="h-5 w-5 text-primary-500" />
									{/if}
									<span class="text-2xl sm:text-3xl font-extrabold tabular-nums text-primary-600-400">
										{formatGrinderSetting(diagnosis.recommendedSetting, dial)}
									</span>
								{:else if diagnosis.verdict === 'sweet-spot'}
									<CheckCircle2 class="h-6 w-6 text-success-500" />
								{/if}
							</div>
						</div>

						{#if diagnosis.deltaClicks !== 0}
							<span class="badge preset-filled-primary-500 text-xs font-bold tabular-nums">
								{diagnosis.deltaClicks < 0 ? 'Finer' : 'Coarser'} ({diagnosis.deltaClicks > 0 ? '+' : ''}{diagnosis.deltaClicks})
							</span>
						{/if}
					</div>

					<p class="text-sm font-bold leading-snug">{diagnosis.headline}</p>
					<p class="text-xs text-surface-700-300 leading-relaxed">{diagnosis.summary}</p>

					<div class="rounded-lg bg-surface-50-950/70 border border-surface-300-700/60 p-3 text-xs leading-relaxed">
						<p class="font-semibold text-surface-950-50">{diagnosis.actionStep}</p>
						{#if diagnosis.secondaryTip}
							<p class="text-[11px] text-surface-600-400 mt-1.5">{diagnosis.secondaryTip}</p>
						{/if}
					</div>
				</div>

				<div class="space-y-2">
					{#if diagnosis.verdict === 'sweet-spot'}
						<button
							type="button"
							class="btn preset-filled-success-500 w-full font-bold"
							onclick={handleApplyRecommendation}
						>
							<Sparkles class="h-4 w-4" />
							<span>Mark Dialed In at {formatGrinderSetting(activeBean.grinderSetting, dial)} &amp; Log</span>
						</button>
					{:else if diagnosis.deltaClicks !== 0}
						<button
							type="button"
							class="btn preset-filled-primary-500 w-full font-bold"
							onclick={handleApplyRecommendation}
						>
							<CheckCircle2 class="h-4 w-4" />
							<span>
								Apply Setting {formatGrinderSetting(diagnosis.recommendedSetting, dial)} &amp; Start {dial.settlingBrews}-Brew Tracker
							</span>
						</button>
						<button
							type="button"
							class="btn preset-tonal-surface w-full text-xs font-semibold"
							onclick={handleLogOnly}
						>
							Log Shot Without Changing Dial
						</button>
					{:else}
						<button
							type="button"
							class="btn preset-filled-primary-500 w-full font-bold"
							onclick={handleLogOnly}
						>
							<CheckCircle2 class="h-4 w-4" />
							<span>Log Shot at Setting {formatGrinderSetting(activeBean.grinderSetting, dial)}</span>
						</button>
					{/if}
				</div>
			</div>

			<!-- Saved Bean Library Accordion -->
			<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4">
				<Accordion collapsible defaultValue={['beans']}>
					<Accordion.Item value="beans">
						<Accordion.ItemTrigger
							class="w-full flex items-center justify-between gap-2 py-1 font-bold text-sm cursor-pointer"
						>
							<span class="flex items-center gap-2">
								<Coffee class="h-4 w-4 text-primary-500" />
								<span>Saved Bean Library ({appStore.state.grinder.beans.length})</span>
							</span>
							<Accordion.ItemIndicator>
								<ChevronDown class="h-4 w-4 transition-transform" />
							</Accordion.ItemIndicator>
						</Accordion.ItemTrigger>
						<Accordion.ItemContent class="pt-3 space-y-2">
							{#each appStore.state.grinder.beans as bean (bean.id)}
								{@const isActive = bean.id === activeBean.id}
								{@const preset = getRoastPreset(bean.roastLevel)}
								<div
									class="rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 {isActive
										? 'border-primary-500/60 bg-surface-200-800/50'
										: 'border-surface-200-800 bg-surface-50-950/40'}"
								>
									<button
										type="button"
										class="text-left min-w-0 flex-1 cursor-pointer"
										onclick={() => appStore.setActiveBean(bean.id)}
									>
										<div class="flex items-center gap-1.5 flex-wrap">
											<p class="font-bold text-xs sm:text-sm truncate">{bean.name}</p>
											{#if bean.dialedIn}
												<span class="badge preset-tonal-success text-[9px] font-bold">Dialed</span>
											{/if}
										</div>
										<p class="text-[11px] text-surface-600-400 tabular-nums">
											{preset.label} · Dial <strong>#{formatGrinderSetting(bean.grinderSetting, dial)}</strong> · Aroma {bean.aromaLevel}/5
										</p>
									</button>

									<div class="flex items-center gap-1 shrink-0">
										<button
											type="button"
											class="btn-icon btn-icon-xs preset-tonal-surface"
											onclick={() => openEditBean(bean)}
											aria-label="Edit {bean.name}"
										>
											<Edit3 class="h-3.5 w-3.5" />
										</button>
										{#if appStore.state.grinder.beans.length > 1}
											<button
												type="button"
												class="btn-icon btn-icon-xs preset-tonal-error"
												onclick={() => appStore.deleteBean(bean.id)}
												aria-label="Delete {bean.name}"
											>
												<Trash2 class="h-3.5 w-3.5" />
											</button>
										{/if}
									</div>
								</div>
							{/each}

							<button
								type="button"
								class="btn btn-sm preset-tonal-primary w-full font-semibold"
								onclick={openAddBean}
							>
								<Plus class="h-4 w-4" />
								<span>Add Another Coffee Bag</span>
							</button>
						</Accordion.ItemContent>
					</Accordion.Item>
				</Accordion>
			</div>

			<!-- Recent Shot Log Accordion -->
			<div class="card border border-surface-200-800 bg-surface-100-900/75 p-4">
				<Accordion collapsible defaultValue={appStore.state.grinder.shotLog.length > 0 ? ['shots'] : []}>
					<Accordion.Item value="shots">
						<Accordion.ItemTrigger
							class="w-full flex items-center justify-between gap-2 py-1 font-bold text-sm cursor-pointer"
						>
							<span class="flex items-center gap-2">
								<History class="h-4 w-4 text-primary-500" />
								<span>Dial-In Shot Log ({appStore.state.grinder.shotLog.length})</span>
							</span>
							<Accordion.ItemIndicator>
								<ChevronDown class="h-4 w-4 transition-transform" />
							</Accordion.ItemIndicator>
						</Accordion.ItemTrigger>
						<Accordion.ItemContent class="pt-3">
							{#if appStore.state.grinder.shotLog.length === 0}
								<p class="text-xs text-surface-600-400">
									No espresso shots logged yet. Time and rate a shot above to build your dial-in log.
								</p>
							{:else}
								<ul class="divide-y divide-surface-200-800/70 max-h-72 overflow-y-auto pr-1">
									{#each appStore.state.grinder.shotLog as entry (entry.id)}
										<li class="py-2.5 text-xs space-y-1">
											<div class="flex items-center justify-between gap-2">
												<span class="font-bold truncate">{entry.beanName}</span>
												<span class="badge text-[10px] font-bold {verdictBadgeClass(entry.verdict)}">
													{verdictShortLabel(entry.verdict)}
												</span>
											</div>
											<div class="flex items-center justify-between text-[11px] text-surface-600-400 tabular-nums">
												<span>
													Dial #{formatGrinderSetting(entry.grinderSetting, dial)}
													{#if entry.recommendedSetting !== entry.grinderSetting}
														→ #{formatGrinderSetting(entry.recommendedSetting, dial)}
													{/if}
													{#if entry.shotSeconds}
														· {entry.shotSeconds} s
													{/if}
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
</div>

<!-- Add / Edit Bean Profile Dialog -->
<Dialog
	open={beanDialogOpen}
	onOpenChange={(e) => {
		beanDialogOpen = e.open;
	}}
>
	<Portal>
		<Dialog.Backdrop class="fixed inset-0 z-40 bg-surface-950/70 backdrop-blur-xs" />
		<Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
			<Dialog.Content
				class="card w-full max-w-md bg-surface-50-950 border border-surface-200-800 shadow-2xl p-5 space-y-4 my-auto max-h-[92vh] overflow-y-auto"
			>
				<div class="flex items-start justify-between gap-2">
					<div>
						<Dialog.Title class="text-lg font-bold">
							{editingBean ? `Edit ${editingBean.name}` : 'Add Coffee Bean Bag'}
						</Dialog.Title>
						<Dialog.Description class="text-xs text-surface-600-400">
							Save your dialed-in grinder setting so switching bags is effortless.
						</Dialog.Description>
					</div>
					<Dialog.CloseTrigger class="btn-icon btn-icon-sm preset-tonal-surface">
						<X class="h-4 w-4" />
					</Dialog.CloseTrigger>
				</div>

				<form class="space-y-3.5" onsubmit={handleSaveBean}>
					<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Bean / Blend Name</span>
							<input
								type="text"
								class="input bg-surface-100-900 border-surface-200-800 rounded-lg text-sm"
								placeholder="e.g., Monsoon Malabar"
								bind:value={beanName}
								required
							/>
						</label>
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Roaster (optional)</span>
							<input
								type="text"
								class="input bg-surface-100-900 border-surface-200-800 rounded-lg text-sm"
								placeholder="e.g., Square Mile"
								bind:value={beanRoaster}
							/>
						</label>
					</div>

					<div class="space-y-1.5">
						<span class="label-text text-xs font-semibold block">Roast Level</span>
						<div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
							{#each ROAST_LEVEL_OPTIONS as r (r.id)}
								{@const suggested = getRoastSuggestedDial(r.id, dial)}
								<button
									type="button"
									class="rounded-lg border px-2.5 py-2 text-left text-xs cursor-pointer transition-colors {beanRoastLevel === r.id
										? 'preset-filled-primary-500 border-primary-500 font-bold'
										: 'bg-surface-100-900 border-surface-200-800 hover:border-primary-500/50'}"
									onclick={() => selectRoastInDialog(r.id)}
								>
									<span class="block">{r.label}</span>
									<span class="text-[10px] opacity-80">Start ~{formatGrinderSetting(suggested, dial)}</span>
								</button>
							{/each}
						</div>
					</div>

					<div class="space-y-2">
						<div class="flex items-center justify-between text-xs font-semibold">
							<span>Grinder Dial Setting ({dial.min} = Finest, {dial.max} = Coarsest)</span>
							<span class="badge preset-tonal-primary tabular-nums font-bold">
								#{formatGrinderSetting(beanDial, dial)}
							</span>
						</div>
						<Slider
							min={dial.min}
							max={dial.max}
							step={dial.step}
							value={[beanDial]}
							onValueChange={(e) => {
								beanDial = clampGrinderSetting(e.value[0] ?? dialMid, dial);
							}}
						>
							<Slider.Control class="py-2">
								<Slider.Track class="h-2 rounded-full bg-surface-200-800">
									<Slider.Range class="bg-primary-500 rounded-full" />
								</Slider.Track>
								<Slider.Thumb index={0} class="h-4.5 w-4.5 rounded-full preset-filled-primary-500 shadow">
									<Slider.HiddenInput />
								</Slider.Thumb>
							</Slider.Control>
						</Slider>
					</div>

					<div class="space-y-2">
						<div class="flex items-center justify-between text-xs font-semibold">
							<span>Preferred Coffee Aroma</span>
							<span class="badge preset-tonal-primary tabular-nums">{beanAroma} / 5 beans</span>
						</div>
						<Slider
							min={1}
							max={5}
							step={1}
							value={[beanAroma]}
							onValueChange={(e) => {
								beanAroma = e.value[0] ?? 3;
							}}
						>
							<Slider.Control class="py-2">
								<Slider.Track class="h-2 rounded-full bg-surface-200-800">
									<Slider.Range class="bg-primary-500 rounded-full" />
								</Slider.Track>
								<Slider.Thumb index={0} class="h-4.5 w-4.5 rounded-full preset-filled-primary-500 shadow">
									<Slider.HiddenInput />
								</Slider.Thumb>
							</Slider.Control>
						</Slider>
					</div>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Tasting &amp; Dial-In Notes</span>
						<textarea
							rows="2"
							class="textarea bg-surface-100-900 border-surface-200-800 rounded-lg text-sm"
							placeholder="e.g., Chocolatey at setting 3.5, avoid oily batch"
							bind:value={beanNotes}
						></textarea>
					</label>

					<div class="flex justify-end gap-2 pt-2 border-t border-surface-200-800">
						<button type="button" class="btn preset-tonal-surface" onclick={() => (beanDialogOpen = false)}>
							Cancel
						</button>
						<button type="submit" class="btn preset-filled-primary-500 font-semibold">
							{editingBean ? 'Save Bean' : 'Add Bean'}
						</button>
					</div>
				</form>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>
