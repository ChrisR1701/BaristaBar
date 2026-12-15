<script lang="ts">
	import { Tabs } from '@skeletonlabs/skeleton-svelte';
	import { BookOpen, Coffee, Scale, Settings, Wrench } from 'lucide-svelte';
	import BrewBarView from '$lib/components/BrewBarView.svelte';
	import CalibrationView from '$lib/components/CalibrationView.svelte';
	import MaintenanceView from '$lib/components/MaintenanceView.svelte';
	import RecipesView from '$lib/components/RecipesView.svelte';
	import SettingsView from '$lib/components/SettingsView.svelte';
	import { appStore } from '$lib/stores/appState.svelte';

	const tabIds = ['brew', 'recipes', 'calibrate', 'care', 'settings'] as const;
	type TabId = (typeof tabIds)[number];

	function isTabId(val: string): val is TabId {
		return (tabIds as readonly string[]).includes(val);
	}
</script>

<Tabs
	value={appStore.activeTab}
	onValueChange={(e) => {
		if (isTabId(e.value)) {
			appStore.activeTab = e.value;
		}
	}}
	class="space-y-5"
>
	<Tabs.List
		class="flex overflow-x-auto gap-1 border-b border-surface-200-800 pb-0 no-scrollbar"
	>
		<Tabs.Trigger
			value="brew"
			class="flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer text-surface-950-50"
		>
			<Coffee class="h-4 w-4" />
			<span>Brew Bar</span>
			{#if appStore.carafeSummary.totalDrinks > 0}
				<span class="badge preset-filled-primary-500 text-[10px] font-bold px-1.5 py-0 tabular-nums">
					{appStore.carafeSummary.totalDrinks}
				</span>
			{/if}
		</Tabs.Trigger>

		<Tabs.Trigger
			value="recipes"
			class="flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer text-surface-950-50"
		>
			<BookOpen class="h-4 w-4" />
			<span>Recipes</span>
		</Tabs.Trigger>

		<Tabs.Trigger
			value="calibrate"
			class="flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer text-surface-950-50"
		>
			<Scale class="h-4 w-4" />
			<span>Calibrate</span>
		</Tabs.Trigger>

		<Tabs.Trigger
			value="care"
			class="flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer text-surface-950-50"
		>
			<Wrench class="h-4 w-4" />
			<span>Care</span>
			{#if appStore.maintenanceAttention.overdue > 0}
				<span class="badge preset-filled-error-500 text-[10px] font-bold px-1.5 py-0 tabular-nums">
					{appStore.maintenanceAttention.overdue}
				</span>
			{:else if appStore.maintenanceAttention.dueSoon > 0}
				<span class="badge preset-tonal-warning text-[10px] font-bold px-1.5 py-0 tabular-nums">
					{appStore.maintenanceAttention.dueSoon}
				</span>
			{/if}
		</Tabs.Trigger>

		<Tabs.Trigger
			value="settings"
			class="flex items-center gap-2 px-3.5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer text-surface-950-50"
		>
			<Settings class="h-4 w-4" />
			<span>Settings</span>
		</Tabs.Trigger>

		<Tabs.Indicator class="bg-primary-500 h-0.5" />
	</Tabs.List>

	<Tabs.Content value="brew">
		<BrewBarView />
	</Tabs.Content>

	<Tabs.Content value="recipes">
		<RecipesView />
	</Tabs.Content>

	<Tabs.Content value="calibrate">
		<CalibrationView />
	</Tabs.Content>

	<Tabs.Content value="care">
		<MaintenanceView />
	</Tabs.Content>

	<Tabs.Content value="settings">
		<SettingsView />
	</Tabs.Content>
</Tabs>
