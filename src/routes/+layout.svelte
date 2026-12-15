<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { AppBar, Menu, Portal, SegmentedControl, Toast } from '@skeletonlabs/skeleton-svelte';
	import { Check, ChevronDown, Coffee, Download, Moon, Sun } from 'lucide-svelte';
	import ProfileIcon from '$lib/components/ProfileIcon.svelte';
	import { appStore, toaster } from '$lib/stores/appState.svelte';
	import type { VolumeUnit } from '$lib/types/domain';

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
			appStore.notify('App installed', 'Delonghi Assistant is now ready on your home screen.', 'success');
		}
	}
</script>

<div class="min-h-screen flex flex-col bg-surface-50-950 text-surface-950-50">
	<AppBar
		class="sticky top-0 z-30 border-b border-surface-200-800 bg-surface-50-950/90 backdrop-blur-md"
	>
		<AppBar.Toolbar class="mx-auto max-w-7xl px-4 py-2.5 flex items-center justify-between gap-3">
			<AppBar.Lead class="flex items-center gap-3 min-w-0">
				<div
					class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl preset-filled-primary-500 shadow-sm"
				>
					<Coffee class="h-5 w-5" />
				</div>
				<div class="min-w-0">
					<div class="flex items-center gap-2">
						<span class="font-bold text-base sm:text-lg tracking-tight truncate">Delonghi Assistant</span>
						<span class="badge preset-tonal-primary text-[11px] font-semibold hidden sm:inline-flex">
							Magnifica Duo
						</span>
					</div>
					<p class="text-xs text-surface-600-400 truncate hidden xs:block sm:block">
						Hot &amp; Cool Carafe Assistant
					</p>
				</div>
			</AppBar.Lead>

			<AppBar.Trail class="flex items-center gap-2 sm:gap-3">
				<!-- Profile Switcher (Skeleton Menu) -->
				<Menu onSelect={(e) => appStore.setActiveProfile(e.value)}>
					<Menu.Trigger
						class="btn btn-sm bg-surface-100-900 border border-surface-200-800 text-surface-950-50 gap-1.5 h-8 px-2.5 text-xs font-semibold cursor-pointer"
						aria-label="Active profile"
					>
						<ProfileIcon icon={appStore.activeProfile.avatarEmoji} class="h-3.5 w-3.5 text-primary-500 shrink-0" />
						<span class="max-w-[110px] truncate">{appStore.activeProfile.name}</span>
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
											<ProfileIcon icon={profile.avatarEmoji} class="h-3.5 w-3.5 text-primary-500 shrink-0" />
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

				<!-- Unit Switcher -->
				<SegmentedControl
					value={appStore.state.settings.unit}
					onValueChange={(e) => {
						if (e.value === 'ml' || e.value === 'oz') {
							appStore.setUnit(e.value as VolumeUnit);
						}
					}}
					aria-label="Volume unit"
				>
					<SegmentedControl.Control
						class="bg-surface-100-900 border border-surface-200-800 p-0.5 rounded-lg"
					>
						<SegmentedControl.Indicator class="preset-filled-primary-500 rounded-md" />
						<SegmentedControl.Item value="ml" class="px-2.5 py-1 text-xs font-semibold cursor-pointer">
							<SegmentedControl.ItemText>ml</SegmentedControl.ItemText>
							<SegmentedControl.ItemHiddenInput />
						</SegmentedControl.Item>
						<SegmentedControl.Item value="oz" class="px-2.5 py-1 text-xs font-semibold cursor-pointer">
							<SegmentedControl.ItemText>fl oz</SegmentedControl.ItemText>
							<SegmentedControl.ItemHiddenInput />
						</SegmentedControl.Item>
					</SegmentedControl.Control>
				</SegmentedControl>

				<!-- Theme Mode Toggle -->
				<button
					type="button"
					class="btn-icon btn-icon-sm preset-tonal-surface border border-surface-200-800"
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
						class="btn btn-sm preset-filled-primary-500 hidden sm:inline-flex"
						onclick={handleInstall}
					>
						<Download class="h-4 w-4" />
						<span>Install</span>
					</button>
				{/if}
			</AppBar.Trail>
		</AppBar.Toolbar>
	</AppBar>

	<main class="flex-1 mx-auto w-full max-w-7xl px-3 sm:px-4 lg:px-6 py-4 sm:py-6">
		{@render children()}
	</main>

	<Toast.Group {toaster} class="z-50 p-4 gap-2">
		{#snippet children(toast)}
			<Toast
				{toast}
				class="card border border-surface-200-800 bg-surface-100-900 text-surface-950-50 shadow-xl px-4 py-3 min-w-[260px] max-w-sm"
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
</div>
