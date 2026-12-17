<script lang="ts">
	import { Check, ExternalLink, Sparkles } from 'lucide-svelte';
	import { appStore } from '$lib/stores/appState.svelte';
	import {
		FROTH_DIAL_CODES,
		type CarafeConfig,
		type DrinkRecipe,
		type DrinkSize
	} from '$lib/types/domain';
	import { getSortedNotches } from '$lib/utils/carafe';
	import {
		buildCommunityPayload,
		getFinishLineOptions,
		submitCommunityReport,
		type CommunityMilkType
	} from '$lib/utils/communityCalibration';
	import { formatVolume } from '$lib/utils/units';

	interface Props {
		drink: DrinkRecipe;
		size: DrinkSize;
		carafe: CarafeConfig;
		onSaved?: (info: { drinkName: string; size: DrinkSize; summary: string; shareUrl?: string }) => void;
	}

	let { drink, size, carafe, onSaved }: Props = $props();

	const unit = $derived(appStore.state.settings.unit);
	const isHot = $derived(carafe.id === 'hot');
	const notches = $derived(getSortedNotches(carafe));
	const maxLine = $derived(notches.length + 1);
	const options = $derived(getFinishLineOptions(carafe));

	let selectedEndLine = $state<number | null>(null);
	let milkType = $state<CommunityMilkType>('dairy');
	let frothDial = $state<'MIN' | 'MED' | 'MAX'>('MED');
	let savedPayloadUrl = $state<string | null>(null);
	let savedSummary = $state<string | null>(null);

	// Reset selection cleanly when target drink or size changes
	$effect(() => {
		const _drinkId = drink.id;
		const _size = size;
		void _drinkId;
		void _size;
		selectedEndLine = null;
		savedPayloadUrl = null;
		savedSummary = null;
		frothDial = FROTH_DIAL_CODES[drink.frothLevel];
	});

	const selectedOption = $derived(
		selectedEndLine === null
			? null
			: (options.find((opt) => opt.endLine === selectedEndLine) ?? null)
	);

	// Visual drop bar percentages (0..100%)
	const finishPercent = $derived(
		selectedEndLine === null ? 100 : Math.max(0, Math.min(100, (selectedEndLine / maxLine) * 100))
	);

	async function saveMeasurement(alsoShare: boolean) {
		if (!selectedOption) return;

		const payload = buildCommunityPayload({
			machine: appStore.state.machine,
			carafe,
			drink,
			size,
			endLine: selectedOption.endLine,
			frothDial,
			milkType
		});

		const finishText =
			selectedOption.endLine === 0 ? 'Empty' : `Line ${selectedOption.shortLabel}`;

		appStore.applyCalibration(
			drink.id,
			size,
			payload.usedMl,
			'lines',
			'replace',
			`MAX to ${finishText} (${payload.usedLines} lines, ${frothDial}, ${milkType})`
		);

		const res = await submitCommunityReport(payload);
		const summary = `${payload.usedLines} ${payload.usedLines === 1 ? 'line' : 'lines'} (~${formatVolume(payload.usedMl, unit)})`;
		savedSummary = summary;

		if (alsoShare && res.url && typeof window !== 'undefined') {
			window.open(res.url, '_blank', 'noopener,noreferrer');
		} else if (res.url) {
			savedPayloadUrl = res.url;
		}

		onSaved?.({
			drinkName: drink.name,
			size,
			summary,
			shareUrl: alsoShare ? undefined : res.url
		});
	}
</script>

<div
	class="rounded-xl border p-3 sm:p-3.5 space-y-3 {isHot
		? 'border-primary-500/40 bg-primary-500/5'
		: 'border-secondary-500/40 bg-secondary-500/5'}"
>
	<!-- Compact Visual Header -->
	<div class="flex items-center justify-between gap-2">
		<div class="flex items-center gap-1.5 min-w-0">
			<Sparkles class="h-4 w-4 shrink-0 {isHot ? 'text-primary-500' : 'text-secondary-500'}" />
			<p class="text-xs font-bold truncate">
				Brewed {drink.name} ({size}) from MAX?
			</p>
		</div>
		<span class="badge preset-tonal-surface text-[10px] font-semibold shrink-0">Tap finish line</span>
	</div>

	{#if savedSummary && savedPayloadUrl}
		<!-- Post-save 1-tap community share prompt -->
		<div class="rounded-lg bg-surface-100-900/90 border border-success-500/40 p-2.5 flex items-center justify-between gap-2 flex-wrap">
			<div class="flex items-center gap-2 text-xs">
				<span class="flex h-5 w-5 items-center justify-center rounded-full preset-filled-success-500 shrink-0">
					<Check class="h-3 w-3" />
				</span>
				<span>
					Saved <strong>{savedSummary}</strong>! Share with community?
				</span>
			</div>
			<a
				href={savedPayloadUrl}
				target="_blank"
				rel="noopener noreferrer"
				class="btn btn-xs preset-filled-primary-500 font-semibold"
			>
				<ExternalLink class="h-3 w-3" />
				<span>Send Report</span>
			</a>
		</div>
	{:else}
		<!-- Visual Carafe Drop Meter + Tap Grid -->
		<div class="flex items-stretch gap-3">
			<!-- Live Mini Carafe Drop Bar -->
			<div
				class="w-7 shrink-0 rounded-lg border border-surface-300-700 bg-surface-50-950/70 p-0.5 flex flex-col justify-end relative overflow-hidden"
				aria-hidden="true"
			>
				<!-- Used milk highlight (top -> finish) -->
				{#if selectedOption}
					<div
						class="absolute inset-x-0.5 top-0.5 rounded-t-md transition-all duration-200 {isHot
							? 'bg-primary-500/35 border-b-2 border-primary-500'
							: 'bg-secondary-500/35 border-b-2 border-secondary-500'}"
						style="height: calc({100 - finishPercent}% - 2px);"
					></div>
				{/if}
				<!-- Remaining milk -->
				<div
					class="w-full rounded-b-md transition-all duration-200 {selectedOption
						? 'bg-surface-300-700/70'
						: isHot
							? 'bg-primary-500/45'
							: 'bg-secondary-500/45'}"
					style="height: {finishPercent}%;"
				></div>
			</div>

			<!-- Tactile Finishing Line Buttons -->
			<div class="flex-1 min-w-0 space-y-2">
				<div class="grid grid-cols-4 sm:grid-cols-6 gap-1">
					{#each options as opt (opt.endLine)}
						{@const isSelected = selectedEndLine === opt.endLine}
						<button
							type="button"
							class="rounded-md py-1.5 px-1 text-center text-[11px] font-bold tabular-nums cursor-pointer border transition-all {isSelected
								? isHot
									? 'preset-filled-primary-500 border-primary-500 shadow-sm'
									: 'preset-filled-secondary-500 border-secondary-500 shadow-sm'
								: Number.isInteger(opt.endLine)
									? 'bg-surface-100-900 border-surface-300-700 text-surface-950-50 hover:border-primary-500/60'
									: 'bg-surface-50-950/70 border-surface-200-800 text-surface-600-400 hover:border-primary-500/50'}"
							onclick={() => (selectedEndLine = opt.endLine)}
							title="Finished at {opt.label} (used {opt.usedLines} lines)"
						>
							{opt.shortLabel}
						</button>
					{/each}
				</div>

				<!-- Instant Live Readout + 1-Tap Chips -->
				{#if selectedOption}
					<div class="flex items-center justify-between gap-2 flex-wrap pt-0.5">
						<div class="text-xs tabular-nums">
							<span class="text-surface-600-400">Used:</span>
							<strong class="{isHot ? 'text-primary-600-400' : 'text-secondary-600-400'}">
								{selectedOption.usedLines} {selectedOption.usedLines === 1 ? 'line' : 'lines'}
							</strong>
							<span class="text-surface-500">(~{formatVolume(selectedOption.usedMl, unit)})</span>
						</div>

						<!-- Compact 1-tap Milk & Dial Chips -->
						<div class="flex items-center gap-1 flex-wrap">
							<button
								type="button"
								class="badge text-[10px] font-semibold px-2 py-0.5 cursor-pointer {milkType === 'dairy'
									? 'preset-filled-surface-800-200'
									: 'preset-tonal-surface'}"
								onclick={() => (milkType = 'dairy')}
							>
								Dairy
							</button>
							<button
								type="button"
								class="badge text-[10px] font-semibold px-2 py-0.5 cursor-pointer {milkType === 'plant'
									? 'preset-filled-surface-800-200'
									: 'preset-tonal-surface'}"
								onclick={() => (milkType = 'plant')}
							>
								Plant
							</button>
							<span class="text-surface-400 text-[10px] px-0.5">·</span>
							{#each ['MIN', 'MED', 'MAX'] as const as dialCode (dialCode)}
								<button
									type="button"
									class="badge text-[10px] font-bold px-1.5 py-0.5 cursor-pointer {frothDial === dialCode
										? isHot
											? 'preset-tonal-primary ring-1 ring-primary-500/50'
											: 'preset-tonal-secondary ring-1 ring-secondary-500/50'
										: 'preset-tonal-surface'}"
									onclick={() => (frothDial = dialCode)}
								>
									{dialCode}
								</button>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		</div>

		<!-- Action Buttons (active once a finishing line is tapped) -->
		{#if selectedOption}
			<div class="grid grid-cols-2 gap-2 pt-1">
				<button
					type="button"
					class="btn btn-sm font-semibold {isHot
						? 'preset-filled-primary-500'
						: 'preset-filled-secondary-500'}"
					onclick={() => saveMeasurement(false)}
				>
					<Check class="h-3.5 w-3.5" />
					<span>Save for Me</span>
				</button>
				<button
					type="button"
					class="btn btn-sm preset-tonal-surface border border-surface-300-700 font-semibold"
					onclick={() => saveMeasurement(true)}
					title="Save locally and open a pre-filled community report on GitHub"
				>
					<ExternalLink class="h-3.5 w-3.5" />
					<span>Save &amp; Share</span>
				</button>
			</div>
		{/if}
	{/if}
</div>
