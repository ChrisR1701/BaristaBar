<script lang="ts">
	import { Accordion, Dialog, Portal, Progress } from '@skeletonlabs/skeleton-svelte';
	import {
		AlertTriangle,
		BookOpen,
		Check,
		CheckCircle2,
		ChevronDown,
		Clock,
		Edit3,
		Plus,
		Sparkles,
		Trash2,
		Wrench,
		X
	} from 'lucide-svelte';
	import { getMachinePreset } from '$lib/data/machines';
	import { BLACK_COFFEE_SPECS, MILK_COMPATIBILITY_TABLE } from '$lib/data/manualReference';
	import { appStore } from '$lib/stores/appState.svelte';
	import type { MaintenanceCategory, MaintenanceTask } from '$lib/types/domain';
	import { evaluateMaintenanceTask } from '$lib/utils/maintenance';

	let dialogOpen = $state(false);
	let editingTask = $state<MaintenanceTask | null>(null);

	let taskName = $state('');
	let taskCategory = $state<MaintenanceCategory>('custom');
	let intervalDays = $state(14);
	let intervalBrews = $state(0);
	let taskNotes = $state('');

	const activePreset = $derived(getMachinePreset(appStore.state.machine.presetId));

	const evaluatedTasks = $derived(
		appStore.state.maintenanceTasks.map((task) => ({
			task,
			eval: evaluateMaintenanceTask(task)
		}))
	);

	const goodCount = $derived(evaluatedTasks.filter((t) => t.eval.status === 'good').length);

	function openAdd() {
		editingTask = null;
		taskName = '';
		taskCategory = 'custom';
		intervalDays = 14;
		intervalBrews = 0;
		taskNotes = '';
		dialogOpen = true;
	}

	function openEdit(task: MaintenanceTask) {
		editingTask = task;
		taskName = task.name;
		taskCategory = task.category;
		intervalDays = task.intervalDays;
		intervalBrews = task.intervalBrews ?? 0;
		taskNotes = task.notes;
		dialogOpen = true;
	}

	function handleSave(e: SubmitEvent) {
		e.preventDefault();
		if (!taskName.trim()) return;

		appStore.upsertMaintenanceTask({
			id: editingTask?.id ?? `care-${Math.random().toString(36).slice(2, 8)}`,
			name: taskName.trim(),
			category: taskCategory,
			intervalDays: Math.max(1, Math.round(intervalDays)),
			intervalBrews: intervalBrews > 0 ? Math.round(intervalBrews) : undefined,
			brewsSinceLast: editingTask?.brewsSinceLast ?? 0,
			lastCompletedAt: editingTask?.lastCompletedAt ?? new Date().toISOString(),
			notes: taskNotes.trim()
		});

		dialogOpen = false;
	}
</script>

<div class="space-y-5">
	<!-- Header -->
	<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
		<div>
			<h2 class="text-xl font-bold tracking-tight">Machine Care &amp; Maintenance</h2>
			<p class="text-xs sm:text-sm text-surface-600-400">
				Track Hot &amp; Cool carafe washes, brew unit rinses, filter swaps, and descaling cycles.
			</p>
		</div>

		<button type="button" class="btn btn-sm preset-filled-primary-500 font-semibold self-start sm:self-auto" onclick={openAdd}>
			<Plus class="h-4 w-4" />
			<span>Add Care Task</span>
		</button>
	</div>

	<!-- Summary Strip -->
	<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
		<div class="card border border-surface-200-800 bg-surface-100-900/75 p-3.5">
			<p class="text-[11px] uppercase tracking-wider text-surface-600-400 font-semibold">
				Brews Logged
			</p>
			<p class="text-2xl font-extrabold tabular-nums mt-0.5">{appStore.state.totalBrewsLogged}</p>
		</div>
		<div class="card border border-surface-200-800 bg-surface-100-900/75 p-3.5">
			<p class="text-[11px] uppercase tracking-wider text-surface-600-400 font-semibold">Healthy</p>
			<p class="text-2xl font-extrabold tabular-nums text-success-500 mt-0.5">{goodCount}</p>
		</div>
		<div class="card border border-surface-200-800 bg-surface-100-900/75 p-3.5">
			<p class="text-[11px] uppercase tracking-wider text-surface-600-400 font-semibold">
				Due Soon
			</p>
			<p class="text-2xl font-extrabold tabular-nums text-warning-500 mt-0.5">
				{appStore.maintenanceAttention.dueSoon}
			</p>
		</div>
		<div class="card border border-surface-200-800 bg-surface-100-900/75 p-3.5">
			<p class="text-[11px] uppercase tracking-wider text-surface-600-400 font-semibold">Overdue</p>
			<p class="text-2xl font-extrabold tabular-nums text-error-500 mt-0.5">
				{appStore.maintenanceAttention.overdue}
			</p>
		</div>
	</div>

	<!-- Task Cards -->
	<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
		{#each evaluatedTasks as { task, eval: status } (task.id)}
			<article
				class="card border bg-surface-100-900/75 p-4 space-y-3.5 {status.status === 'overdue'
					? 'border-error-500/60'
					: status.status === 'due-soon'
						? 'border-warning-500/50'
						: 'border-surface-200-800'}"
			>
				<div class="flex items-start justify-between gap-2">
					<div class="space-y-1 min-w-0">
						<div class="flex items-center gap-2 flex-wrap">
							<Wrench class="h-4 w-4 text-primary-500 shrink-0" />
							<h3 class="font-bold text-base truncate">{task.name}</h3>
						</div>
						<div class="flex items-center gap-2 text-xs text-surface-600-400 tabular-nums flex-wrap">
							<span>
								Last done: {new Date(task.lastCompletedAt).toLocaleDateString()} ({status.daysElapsed}d ago)
							</span>
						</div>
					</div>

					<div class="flex items-center gap-1 shrink-0">
						{#if status.status === 'overdue'}
							<span class="badge preset-filled-error-500 text-[11px] font-semibold gap-1">
								<AlertTriangle class="h-3 w-3" />
								Overdue
							</span>
						{:else if status.status === 'due-soon'}
							<span class="badge preset-tonal-warning text-[11px] font-semibold gap-1">
								<Clock class="h-3 w-3" />
								Due Soon
							</span>
						{:else}
							<span class="badge preset-tonal-success text-[11px] font-semibold gap-1">
								<CheckCircle2 class="h-3 w-3" />
								Good
							</span>
						{/if}
					</div>
				</div>

				<!-- Skeleton Progress Bar -->
				<div class="space-y-1.5">
					<div class="flex items-center justify-between text-xs text-surface-600-400 tabular-nums">
						<span>
							{#if status.daysRemaining >= 0}
								{status.daysRemaining}d remaining (every {task.intervalDays}d)
							{:else}
								{Math.abs(status.daysRemaining)}d past due
							{/if}
						</span>
						{#if task.intervalBrews}
							<span>{task.brewsSinceLast} / {task.intervalBrews} brews</span>
						{/if}
					</div>

					<Progress value={status.progressPercent} min={0} max={100}>
						<Progress.Track class="h-2.5 rounded-full bg-surface-200-800 overflow-hidden">
							<Progress.Range
								class="h-full rounded-full transition-all {status.status === 'overdue'
									? 'bg-error-500'
									: status.status === 'due-soon'
										? 'bg-warning-500'
										: 'bg-success-500'}"
							/>
						</Progress.Track>
					</Progress>
				</div>

				{#if task.notes}
					<p class="text-xs text-surface-600-400 leading-relaxed">{task.notes}</p>
				{/if}

				<div class="flex items-center justify-between gap-2 pt-2 border-t border-surface-200-800/70">
					<div class="flex items-center gap-1">
						<button
							type="button"
							class="btn-icon btn-icon-sm preset-tonal-surface"
							onclick={() => openEdit(task)}
							title="Edit schedule"
							aria-label="Edit {task.name}"
						>
							<Edit3 class="h-3.5 w-3.5" />
						</button>
						<button
							type="button"
							class="btn-icon btn-icon-sm preset-tonal-error"
							onclick={() => appStore.deleteMaintenanceTask(task.id)}
							title="Remove task"
							aria-label="Delete {task.name}"
						>
							<Trash2 class="h-3.5 w-3.5" />
						</button>
					</div>

					<button
						type="button"
						class="btn btn-sm font-semibold {status.status === 'overdue'
							? 'preset-filled-primary-500'
							: 'preset-tonal-primary'}"
						onclick={() => appStore.completeMaintenanceTask(task.id)}
					>
						<Sparkles class="h-3.5 w-3.5" />
						<span>Mark Completed</span>
					</button>
				</div>
			</article>
		{/each}
	</div>

	<!-- Barista Quick Reference -->
	<section class="card border border-surface-200-800 bg-surface-100-900/75 p-4 sm:p-5 space-y-3">
		<div class="flex items-center gap-2">
			<BookOpen class="h-4.5 w-4.5 text-primary-500" />
			<div>
				<h3 class="font-bold text-base leading-tight">Barista Quick Reference</h3>
				<p class="text-xs text-surface-600-400">
					Milk compatibility, carafe care, grinder tips, and standard brew volumes.
				</p>
			</div>
		</div>

		<Accordion multiple defaultValue={['milk-matrix']} class="divide-y divide-surface-200-800">
			<!-- 1. Milk Compatibility Table -->
			<Accordion.Item value="milk-matrix">
				<Accordion.ItemTrigger
					class="w-full py-3 flex items-center justify-between gap-2 text-left text-sm font-bold cursor-pointer hover:text-primary-500 transition-colors"
				>
					<span>Milk Compatibility — Hot Carafe vs. Cool Carafe</span>
					<Accordion.ItemIndicator class="transition-transform data-[state=open]:rotate-180">
						<ChevronDown class="h-4 w-4 text-surface-500" />
					</Accordion.ItemIndicator>
				</Accordion.ItemTrigger>
				<Accordion.ItemContent class="pb-3.5 space-y-2.5">
					<p class="text-xs text-surface-600-400">
						Always start with fridge-cold milk (<strong>~5°C</strong>). For plant-based drinks, <strong>Barista</strong> editions froth best.
					</p>
					<div class="overflow-x-auto rounded-xl border border-surface-200-800">
						<table class="w-full text-left text-xs">
							<thead class="bg-surface-200-800/70 text-[11px] uppercase tracking-wider text-surface-600-400">
								<tr>
									<th class="px-3 py-2 font-bold">Milk / Drink</th>
									<th class="px-3 py-2 font-bold text-center">Hot (Black)</th>
									<th class="px-3 py-2 font-bold text-center">Cool (White)</th>
									<th class="px-3 py-2 font-bold hidden sm:table-cell">Manual Note</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-surface-200-800/70">
								{#each MILK_COMPATIBILITY_TABLE as row (row.type)}
									<tr class="bg-surface-50-950/40">
										<td class="px-3 py-2">
											<p class="font-semibold">{row.type}</p>
											<p class="text-[11px] text-surface-600-400">{row.detail}</p>
										</td>
										<td class="px-3 py-2 text-center">
											{#if row.hotOk}
												<span class="badge preset-tonal-success text-[10px] font-bold gap-0.5">
													<Check class="h-3 w-3" /> Yes
												</span>
											{:else}
												<span class="badge preset-tonal-error text-[10px] font-bold">No</span>
											{/if}
										</td>
										<td class="px-3 py-2 text-center">
											{#if row.coolOk}
												<span class="badge preset-tonal-success text-[10px] font-bold gap-0.5">
													<Check class="h-3 w-3" /> Yes
												</span>
											{:else}
												<span class="badge preset-tonal-error text-[10px] font-bold gap-0.5">
													<X class="h-3 w-3" /> Avoid
												</span>
											{/if}
										</td>
										<td class="px-3 py-2 text-surface-600-400 hidden sm:table-cell">{row.note}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Accordion.ItemContent>
			</Accordion.Item>

			<!-- 2. Carafe Storage & Dishwasher Rules -->
			<Accordion.Item value="carafe-rules">
				<Accordion.ItemTrigger
					class="w-full py-3 flex items-center justify-between gap-2 text-left text-sm font-bold cursor-pointer hover:text-primary-500 transition-colors"
				>
					<span>
						{appStore.state.machine.milkSystem === 'intake-tube'
							? 'Intake Tube Hygiene, Milk Storage & Rinse Rules'
							: 'Carafe Storage, CLEAN Cycle & Dishwasher Rules'}
					</span>
					<Accordion.ItemIndicator class="transition-transform data-[state=open]:rotate-180">
						<ChevronDown class="h-4 w-4 text-surface-500" />
					</Accordion.ItemIndicator>
				</Accordion.ItemTrigger>
				<Accordion.ItemContent class="pb-3.5 text-xs text-surface-700-300 space-y-2 leading-relaxed">
					<div class="rounded-lg border border-primary-500/25 bg-primary-500/5 p-2.5 space-y-1">
						<p><strong>{activePreset.name} Milk System:</strong> {activePreset.milkGuide.mechanism}</p>
						<p><strong>Recommended Clean:</strong> {activePreset.milkGuide.cleaning}</p>
						<p><strong>Tip:</strong> {activePreset.milkGuide.tip}</p>
					</div>
					{#if appStore.state.machine.milkSystem === 'intake-tube'}
						<ul class="list-disc pl-5 space-y-1">
							<li><strong>After Every Session:</strong> Run your machine’s milk-system rinse / steam flush immediately so warm milk does not dry inside the hose or frother nozzle.</li>
							<li><strong>Daily Soak:</strong> Flush the silicone intake hose with warm water and milk-system cleaner daily to prevent residue buildup.</li>
							<li><strong>Fridge Rule:</strong> Return the milk jug or carton straight to the fridge after pouring (never leave milk out &gt;30 minutes).</li>
							<li><strong>Never Dishwasher:</strong> Brewing unit (rinse under running water only, no soap) unless your machine manual explicitly states otherwise.</li>
						</ul>
					{:else}
						<ul class="list-disc pl-5 space-y-1">
							<li><strong>30-Minute Rule:</strong> Never leave a milk carafe out of the refrigerator for more than 30 minutes. If exceeded, disassemble and thorough-clean before reuse.</li>
							<li><strong>Fridge Limits:</strong> Max <strong>2 days</strong> for Hot Carafe; max <strong>1 day</strong> for Cool Carafe.</li>
							<li><strong>After Every Session:</strong> Run the built-in <strong>CLEAN</strong> cycle on the machine before returning the carafe to the fridge.</li>
							<li><strong>Dishwasher (50°C Eco Standard):</strong> Place the lid <strong>upright in the top rack</strong> and small detachable parts in the cutlery basket. Or hand-soak 30 min in 40–50°C warm soapy water.</li>
							<li><strong>Never Dishwasher:</strong> Brewing unit (rinse under running water only, no soap) and main drip tray / grounds container (only the metal grille is dishwasher-safe).</li>
						</ul>
					{/if}
				</Accordion.ItemContent>
			</Accordion.Item>

			<!-- 3. Grinder, Profiles & My Customisation -->
			<Accordion.Item value="grinder-profiles">
				<Accordion.ItemTrigger
					class="w-full py-3 flex items-center justify-between gap-2 text-left text-sm font-bold cursor-pointer hover:text-primary-500 transition-colors"
				>
					<span>
						{appStore.state.machine.grinderDial.electronic
							? 'Electronic P.R.G. Grinder, Profiles & Custom Volumes'
							: `Grinder (${appStore.state.machine.grinderDial.min}–${appStore.state.machine.grinderDial.max}), Profiles & Custom Volumes`}
					</span>
					<Accordion.ItemIndicator class="transition-transform data-[state=open]:rotate-180">
						<ChevronDown class="h-4 w-4 text-surface-500" />
					</Accordion.ItemIndicator>
				</Accordion.ItemTrigger>
				<Accordion.ItemContent class="pb-3.5 text-xs text-surface-700-300 space-y-1.5 leading-relaxed">
					<ul class="list-disc pl-5 space-y-1">
						<li>
							{#if appStore.state.machine.grinderDial.electronic}
								<strong>Electronic P.R.G. Auto-Grinder:</strong> Automatically shifts grind fineness per drink (finer for hot espresso, coarser for Cold Brew) — adjust fineness directly in your machine’s recipe menu.
							{:else}
								<strong>Grinder Dial ({appStore.state.machine.grinderDial.min} = finest, {appStore.state.machine.grinderDial.max} = coarsest):</strong>
								ONLY turn the dial while the grinder is actively running. Move <strong>1 step at a time</strong> and brew
								<strong>{appStore.state.machine.grinderDial.settlingBrews} coffees</strong> to evaluate before adjusting again.
							{/if}
						</li>
						<li><strong>Grinder Spec:</strong> {activePreset.grinderNote}.</li>
						<li><strong>Multiple Profiles:</strong> Mirror your machine’s user profiles in BaristaBar Settings if multiple people share the machine.</li>
						<li><strong>Custom Brew Volumes:</strong> Note that saved custom volume presets typically apply to hot milk and black coffee drinks.</li>
						{#if appStore.state.machine.waterTankLiters || appStore.state.machine.beanHopperGrams}
							<li>
								<strong>Active Machine Specs ({appStore.state.machine.name}):</strong>
								{#if appStore.state.machine.waterTankLiters}
									Water tank <strong>{appStore.state.machine.waterTankLiters} L</strong>
								{/if}
								{#if appStore.state.machine.waterTankLiters && appStore.state.machine.beanHopperGrams}
									·
								{/if}
								{#if appStore.state.machine.beanHopperGrams}
									Bean hopper <strong>{appStore.state.machine.beanHopperGrams} g</strong>
								{/if}
							</li>
						{/if}
					</ul>
				</Accordion.ItemContent>
			</Accordion.Item>

			<!-- 4. Black Coffee & Hot Water Volumes -->
			<Accordion.Item value="black-drinks">
				<Accordion.ItemTrigger
					class="w-full py-3 flex items-center justify-between gap-2 text-left text-sm font-bold cursor-pointer hover:text-primary-500 transition-colors"
				>
					<span>Black Coffee &amp; Hot Water Default Volumes</span>
					<Accordion.ItemIndicator class="transition-transform data-[state=open]:rotate-180">
						<ChevronDown class="h-4 w-4 text-surface-500" />
					</Accordion.ItemIndicator>
				</Accordion.ItemTrigger>
				<Accordion.ItemContent class="pb-3.5">
					<div class="overflow-x-auto rounded-xl border border-surface-200-800">
						<table class="w-full text-left text-xs">
							<thead class="bg-surface-200-800/70 text-[11px] uppercase tracking-wider text-surface-600-400">
								<tr>
									<th class="px-3 py-2 font-bold">Beverage</th>
									<th class="px-3 py-2 font-bold tabular-nums">Default</th>
									<th class="px-3 py-2 font-bold tabular-nums">Programmable Range</th>
									<th class="px-3 py-2 font-bold hidden sm:table-cell">Notes</th>
								</tr>
							</thead>
							<tbody class="divide-y divide-surface-200-800/70">
								{#each BLACK_COFFEE_SPECS as spec (spec.name)}
									<tr class="bg-surface-50-950/40">
										<td class="px-3 py-2 font-semibold">{spec.name}</td>
										<td class="px-3 py-2 font-bold tabular-nums">{spec.defaultMl} ml</td>
										<td class="px-3 py-2 tabular-nums text-surface-600-400">{spec.rangeMl}</td>
										<td class="px-3 py-2 text-surface-600-400 hidden sm:table-cell">{spec.notes}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				</Accordion.ItemContent>
			</Accordion.Item>
		</Accordion>
	</section>
</div>

<!-- Add/Edit Care Task Dialog -->
<Dialog
	open={dialogOpen}
	onOpenChange={(e) => {
		dialogOpen = e.open;
	}}
>
	<Portal>
		<Dialog.Backdrop class="fixed inset-0 z-40 bg-surface-950/70 backdrop-blur-xs" />
		<Dialog.Positioner class="fixed inset-0 z-50 flex items-center justify-center p-4">
			<Dialog.Content
				class="card w-full max-w-md bg-surface-50-950 border border-surface-200-800 shadow-2xl p-5 space-y-4"
			>
				<div class="flex items-start justify-between gap-2">
					<div>
						<Dialog.Title class="text-lg font-bold">
							{editingTask ? 'Edit Care Task' : 'New Care Task'}
						</Dialog.Title>
						<Dialog.Description class="text-xs text-surface-600-400">
							Set calendar day and optional brew-count thresholds.
						</Dialog.Description>
					</div>
					<Dialog.CloseTrigger class="btn-icon btn-icon-sm preset-tonal-surface">
						<X class="h-4 w-4" />
					</Dialog.CloseTrigger>
				</div>

				<form class="space-y-3.5" onsubmit={handleSave}>
					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Task Name</span>
						<input
							type="text"
							class="input bg-surface-100-900 border-surface-200-800 rounded-lg"
							placeholder="e.g., Wipe steam nozzle"
							bind:value={taskName}
							required
						/>
					</label>

					<div class="grid grid-cols-2 gap-3">
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Every (Days)</span>
							<input
								type="number"
								min="1"
								class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums"
								bind:value={intervalDays}
								required
							/>
						</label>
						<label class="label space-y-1">
							<span class="label-text text-xs font-semibold">Or Every (Brews, 0 = off)</span>
							<input
								type="number"
								min="0"
								class="input bg-surface-100-900 border-surface-200-800 rounded-lg tabular-nums"
								bind:value={intervalBrews}
							/>
						</label>
					</div>

					<label class="label space-y-1">
						<span class="label-text text-xs font-semibold">Instructions / Notes</span>
						<textarea
							rows="2"
							class="textarea bg-surface-100-900 border-surface-200-800 rounded-lg text-sm"
							bind:value={taskNotes}
						></textarea>
					</label>

					<div class="flex justify-end gap-2 pt-2 border-t border-surface-200-800">
						<button type="button" class="btn preset-tonal-surface" onclick={() => (dialogOpen = false)}>
							Cancel
						</button>
						<button type="submit" class="btn preset-filled-primary-500 font-semibold">
							Save Task
						</button>
					</div>
				</form>
			</Dialog.Content>
		</Dialog.Positioner>
	</Portal>
</Dialog>
