<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { AppBar, Menu, Navigation, Portal, Toast } from '@skeletonlabs/skeleton-svelte';
	import {
		BookOpen,
		Check,
		ChevronDown,
		Coffee,
		Download,
		Moon,
		Scale,
		Settings,
		Sun,
		Wrench
	} from 'lucide-svelte';
	import BaristaPilotLogo from '$lib/components/BaristaPilotLogo.svelte';
	import ProfileIcon from '$lib/components/ProfileIcon.svelte';
	import WelcomeSetupView from '$lib/components/WelcomeSetupView.svelte';
	import { appStore, toaster } from '$lib/stores/appState.svelte';

	let { children } = $props();

	interface BeforeInstallPromptEvent extends Event {
		prompt(): Promise<void>;
		userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
	}

	let installPrompt = $state<BeforeInstallPromptEvent | null>(null);

	onMount(() => {
		appStore.hydrate();

		const onBeforeInstall = (e: Event) => {
			e.preventDefault();
			installPrompt = e as BeforeInstallPromptEvent;
		};
		window.addEventListener('beforeinstallprompt', onBeforeInstall);

		return () => {
			window.removeEventListener('beforeinstallprompt', onBeforeInstall);
		};
	});

	async function handleInstall() {
		if (!installPrompt) return;
		await installPrompt.prompt();
		const choice = await installPrompt.userChoice;
		if (choice.outcome === 'accepted') {
			installPrompt = null;
			appStore.notify('App installed', 'BaristaPilot is now ready on your home screen.', 'success');
		}
	}

	function selectTab(tab: typeof appStore.activeTab) {
		appStore.activeTab = tab;
		if (typeof window !== 'undefined') {
			window.scrollTo({ top: 0, behavior: 'instant' });
		}
	}
</script>

{#if appStore.showWelcome}
	<WelcomeSetupView />
{:else}
<div class="min-h-dvh w-full max-w-full overflow-x-clip flex flex-col bg-surface-50-950 text-surface-950-50">
	<!-- Top App Bar (extends cleanly behind iPhone Dynamic Island & status-bar blur fade) -->
	<AppBar
		class="sticky top-0 z-30 px-0 pb-0 pwa-header-safe border-b border-surface-200-800 bg-surface-50-950/90 backdrop-blur-md"
	>
		<AppBar.Toolbar
			class="mx-auto w-full max-w-7xl px-3 sm:px-4 py-2 sm:py-2.5 flex items-center justify-between gap-2 min-w-0"
		>
			<AppBar.Lead class="flex items-center gap-2.5 sm:gap-3 min-w-0 shrink">
				<BaristaPilotLogo class="h-9 w-9 sm:h-10 sm:w-10 shadow-sm" />
				<div class="min-w-0">
					<span class="block font-extrabold text-base sm:text-lg tracking-tight truncate">
						Barista<span class="text-primary-600-400">Pilot</span>
					</span>
					<p class="text-xs text-surface-600-400 truncate hidden sm:block">
						{appStore.state.machine.brand === 'Custom' || appStore.state.machine.brand === 'Universal'
							? appStore.state.machine.name
							: `${appStore.state.machine.brand} ${appStore.state.machine.name}`}
					</p>
				</div>
			</AppBar.Lead>

			<AppBar.Trail class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
				<!-- Profile Switcher (Skeleton Menu) -->
				<Menu onSelect={(e) => appStore.setActiveProfile(e.value)}>
					<Menu.Trigger
						class="btn btn-sm bg-surface-100-900 border border-surface-200-800 text-surface-950-50 gap-1.5 h-8 px-2 sm:px-2.5 text-xs font-semibold cursor-pointer"
						aria-label="Active profile"
					>
						<ProfileIcon
							icon={appStore.activeProfile.avatarEmoji}
							class="h-3.5 w-3.5 text-primary-500 shrink-0"
						/>
						<span class="max-w-[84px] sm:max-w-[120px] truncate">{appStore.activeProfile.name}</span>
						<ChevronDown class="h-3.5 w-3.5 text-surface-500 shrink-0" />
					</Menu.Trigger>
					<Portal>
						<Menu.Positioner class="z-50">
							<Menu.Content
								class="card bg-surface-50-950 border border-surface-200-800 shadow-xl p-1.5 min-w-[180px]"
							>
								{#each appStore.state.profiles as profile (profile.id)}
									<Menu.Item
										value={profile.id}
										class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer text-surface-950-50 hover:bg-surface-200-800/70"
									>
										<Menu.ItemText class="flex items-center gap-2">
											<ProfileIcon
												icon={profile.avatarEmoji}
												class="h-3.5 w-3.5 text-primary-500 shrink-0"
											/>
											<span>{profile.name}</span>
										</Menu.ItemText>
										{#if profile.id === appStore.state.activeProfileId}
											<Check class="h-3.5 w-3.5 text-primary-500 shrink-0" />
										{/if}
									</Menu.Item>
								{/each}
							</Menu.Content>
						</Menu.Positioner>
					</Portal>
				</Menu>

				<!-- Theme Mode Toggle -->
				<button
					type="button"
					class="btn-icon btn-icon-sm preset-tonal-surface border border-surface-200-800 shrink-0"
					onclick={() => appStore.toggleThemeMode()}
					title={appStore.state.settings.themeMode === 'dark'
						? 'Switch to Light mode'
						: 'Switch to Dark mode'}
					aria-label="Toggle color theme"
				>
					{#if appStore.state.settings.themeMode === 'dark'}
						<Sun class="h-4 w-4 text-primary-400" />
					{:else}
						<Moon class="h-4 w-4 text-primary-700" />
					{/if}
				</button>

				{#if installPrompt}
					<button
						type="button"
						class="btn btn-sm preset-filled-primary-500 hidden sm:inline-flex shrink-0"
						onclick={handleInstall}
					>
						<Download class="h-4 w-4" />
						<span>Install</span>
					</button>
				{/if}
			</AppBar.Trail>
		</AppBar.Toolbar>
	</AppBar>

	<!-- Main Content (padded above fixed bottom navigation bar) -->
	<main class="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-6 pt-4 sm:pt-6 pb-24 sm:pb-28 min-w-0">
		{@render children()}
	</main>

	<!-- Bottom Navigation Bar (Skeleton Navigation layout="bar") -->
	<Navigation
		layout="bar"
		class="fixed bottom-0 inset-x-0 z-30 border-t border-surface-200-800 bg-surface-100-900/95 backdrop-blur-md px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]"
	>
		<Navigation.Menu class="mx-auto w-full max-w-2xl grid grid-cols-5 gap-1">
			<Navigation.Trigger
				class="w-full px-1 py-1.5 rounded-xl cursor-pointer transition-colors {appStore.activeTab === 'brew'
					? 'preset-filled-primary-500 font-bold shadow-sm'
					: 'text-surface-700-300 hover:bg-surface-200-800/50'}"
				onclick={() => selectTab('brew')}
				aria-current={appStore.activeTab === 'brew' ? 'page' : undefined}
			>
				<span class="relative inline-flex">
					<Coffee class="h-5 w-5" />
					{#if appStore.carafeSummary.totalDrinks > 0}
						<span
							class="badge text-[9px] font-bold px-1 py-0 leading-tight absolute -top-1.5 -right-2.5 tabular-nums {appStore.activeTab === 'brew'
								? 'bg-surface-950 text-primary-400'
								: 'preset-filled-primary-500'}"
						>
							{appStore.carafeSummary.totalDrinks}
						</span>
					{/if}
				</span>
				<Navigation.TriggerText class="text-[11px] leading-none">Brew</Navigation.TriggerText>
			</Navigation.Trigger>

			<Navigation.Trigger
				class="w-full px-1 py-1.5 rounded-xl cursor-pointer transition-colors {appStore.activeTab === 'recipes'
					? 'preset-filled-primary-500 font-bold shadow-sm'
					: 'text-surface-700-300 hover:bg-surface-200-800/50'}"
				onclick={() => selectTab('recipes')}
				aria-current={appStore.activeTab === 'recipes' ? 'page' : undefined}
			>
				<BookOpen class="h-5 w-5" />
				<Navigation.TriggerText class="text-[11px] leading-none">Recipes</Navigation.TriggerText>
			</Navigation.Trigger>

			<Navigation.Trigger
				class="w-full px-1 py-1.5 rounded-xl cursor-pointer transition-colors {appStore.activeTab === 'calibrate'
					? 'preset-filled-primary-500 font-bold shadow-sm'
					: 'text-surface-700-300 hover:bg-surface-200-800/50'}"
				onclick={() => selectTab('calibrate')}
				aria-current={appStore.activeTab === 'calibrate' ? 'page' : undefined}
			>
				<Scale class="h-5 w-5" />
				<Navigation.TriggerText class="text-[11px] leading-none">Calibrate</Navigation.TriggerText>
			</Navigation.Trigger>

			<Navigation.Trigger
				class="w-full px-1 py-1.5 rounded-xl cursor-pointer transition-colors {appStore.activeTab === 'care'
					? 'preset-filled-primary-500 font-bold shadow-sm'
					: 'text-surface-700-300 hover:bg-surface-200-800/50'}"
				onclick={() => selectTab('care')}
				aria-current={appStore.activeTab === 'care' ? 'page' : undefined}
			>
				<span class="relative inline-flex">
					<Wrench class="h-5 w-5" />
					{#if appStore.maintenanceAttention.overdue > 0}
						<span
							class="badge preset-filled-error-500 text-[9px] font-bold px-1 py-0 leading-tight absolute -top-1.5 -right-2.5 tabular-nums"
						>
							{appStore.maintenanceAttention.overdue}
						</span>
					{:else if appStore.maintenanceAttention.dueSoon > 0}
						<span
							class="badge text-[9px] font-bold px-1 py-0 leading-tight absolute -top-1.5 -right-2.5 tabular-nums {appStore.activeTab === 'care'
								? 'bg-surface-950 text-warning-400'
								: 'preset-tonal-warning'}"
						>
							{appStore.maintenanceAttention.dueSoon}
						</span>
					{/if}
				</span>
				<Navigation.TriggerText class="text-[11px] leading-none">Care</Navigation.TriggerText>
			</Navigation.Trigger>

			<Navigation.Trigger
				class="w-full px-1 py-1.5 rounded-xl cursor-pointer transition-colors {appStore.activeTab === 'settings'
					? 'preset-filled-primary-500 font-bold shadow-sm'
					: 'text-surface-700-300 hover:bg-surface-200-800/50'}"
				onclick={() => selectTab('settings')}
				aria-current={appStore.activeTab === 'settings' ? 'page' : undefined}
			>
				<Settings class="h-5 w-5" />
				<Navigation.TriggerText class="text-[11px] leading-none">Settings</Navigation.TriggerText>
			</Navigation.Trigger>
		</Navigation.Menu>
	</Navigation>
</div>
{/if}

<Toast.Group {toaster} class="z-50 p-3 sm:p-4 mb-20 gap-2">
	{#snippet children(toast)}
		<Toast
			{toast}
			class="card border border-surface-200-800 bg-surface-100-900 text-surface-950-50 shadow-xl px-4 py-3 min-w-[240px] max-w-[calc(100vw-2rem)] sm:max-w-sm"
		>
			<Toast.Message class="flex flex-col gap-0.5">
				<Toast.Title class="font-semibold text-sm">{toast.title}</Toast.Title>
				{#if toast.description}
					<Toast.Description class="text-xs text-surface-600-400">
						{toast.description}
					</Toast.Description>
				{/if}
			</Toast.Message>
			<Toast.CloseTrigger class="btn-icon btn-icon-xs preset-tonal ml-3" />
		</Toast>
	{/snippet}
</Toast.Group>
