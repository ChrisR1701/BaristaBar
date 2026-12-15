<script lang="ts">
	import BrewBarView from '$lib/components/BrewBarView.svelte';
	import CalibrationView from '$lib/components/CalibrationView.svelte';
	import MaintenanceView from '$lib/components/MaintenanceView.svelte';
	import RecipesView from '$lib/components/RecipesView.svelte';
	import SettingsView from '$lib/components/SettingsView.svelte';
	import { appStore } from '$lib/stores/appState.svelte';
</script>

{#if appStore.activeTab === 'brew'}
	<BrewBarView />
{:else if appStore.activeTab === 'recipes'}
	<RecipesView />
{:else if appStore.activeTab === 'calibrate'}
	<CalibrationView />
{:else if appStore.activeTab === 'care'}
	<MaintenanceView />
{:else}
	<SettingsView />
{/if}
