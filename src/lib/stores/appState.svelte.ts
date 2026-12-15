import { createToaster } from '@skeletonlabs/skeleton-svelte';
import { createDefaultDrinks, createDefaultState } from '$lib/data/defaults';
import type {
	AppState,
	CalibrationEntry,
	CalibrationMergeMode,
	CalibrationMethod,
	CarafeConfig,
	CarafeId,
	DrinkRecipe,
	DrinkSize,
	MaintenanceTask,
	ThemeMode,
	UserProfile,
	VolumeUnit
} from '$lib/types/domain';
import { mergeCalibration } from '$lib/utils/calibration';
import { calculateCarafePlans } from '$lib/utils/carafe';
import { countAttentionTasks } from '$lib/utils/maintenance';
import {
	exportStateJson,
	loadAppState,
	parseAndValidateImportJson,
	saveAppState
} from '$lib/utils/storage';

function makeId(prefix: string): string {
	if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
		return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
	}
	return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export const toaster = createToaster({
	placement: 'bottom-end',
	overlap: true,
	max: 3
});

class AppStore {
	state = $state<AppState>(createDefaultState());
	hydrated = $state(false);
	activeTab = $state<'brew' | 'recipes' | 'calibrate' | 'care' | 'settings'>('brew');
	calibrateTarget = $state<{ drinkId: string; size: DrinkSize } | null>(null);

	activeProfile = $derived<UserProfile>(
		this.state.profiles.find((p) => p.id === this.state.activeProfileId) ??
			this.state.profiles[0]
	);

	carafeSummary = $derived(
		calculateCarafePlans(
			this.state.queue,
			this.state.drinks,
			this.state.carafes,
			this.activeProfile,
			this.state.settings.includeBuffer
		)
	);

	maintenanceAttention = $derived(countAttentionTasks(this.state.maintenanceTasks));

	hydrate() {
		if (this.hydrated) return;
		this.state = loadAppState();
		this.hydrated = true;
		this.applyThemeToDocument(this.state.settings.themeMode);
	}

	persist() {
		if (!this.hydrated) return;
		saveAppState($state.snapshot(this.state));
	}

	applyThemeToDocument(mode: ThemeMode) {
		if (typeof document === 'undefined') return;
		const root = document.documentElement;
		root.classList.add('theme-switching');
		root.classList.toggle('dark', mode === 'dark');
		void root.offsetHeight;
		requestAnimationFrame(() => {
			root.classList.remove('theme-switching');
		});
		const meta = document.querySelector('meta[name="theme-color"]');
		if (meta) {
			meta.setAttribute('content', mode === 'dark' ? '#111827' : '#ffffff');
		}
	}

	notify(title: string, description?: string, type: 'success' | 'info' | 'warning' | 'error' = 'info') {
		toaster.create({
			title,
			description,
			type,
			duration: 3200
		});
	}

	// --- Navigation helpers ---
	openCalibrationFor(drinkId: string, size: DrinkSize) {
		this.calibrateTarget = { drinkId, size };
		this.activeTab = 'calibrate';
	}

	// --- Queue Actions ---
	addToQueue(drinkId: string, size: DrinkSize, quantity = 1) {
		const existing = this.state.queue.find((q) => q.drinkId === drinkId && q.size === size);
		if (existing) {
			existing.quantity += quantity;
		} else {
			this.state.queue.push({
				id: makeId('q'),
				drinkId,
				size,
				quantity
			});
		}
		this.persist();
	}

	updateQueueQty(queueItemId: string, delta: number) {
		const idx = this.state.queue.findIndex((q) => q.id === queueItemId);
		if (idx === -1) return;
		const next = this.state.queue[idx].quantity + delta;
		if (next <= 0) {
			this.state.queue.splice(idx, 1);
		} else {
			this.state.queue[idx].quantity = next;
		}
		this.persist();
	}

	removeFromQueue(queueItemId: string) {
		this.state.queue = this.state.queue.filter((q) => q.id !== queueItemId);
		this.persist();
	}

	clearQueue() {
		this.state.queue = [];
		this.persist();
	}

	markQueueBrewed() {
		const summary = this.carafeSummary;
		if (summary.totalDrinks === 0) return;

		const hotCount = summary.hot.drinkCount;
		const coolCount = summary.cool.drinkCount;
		const totalCount = summary.totalDrinks;

		for (const task of this.state.maintenanceTasks) {
			if (task.category === 'hot-carafe' && hotCount > 0) {
				task.brewsSinceLast += hotCount;
			} else if (task.category === 'cool-carafe' && coolCount > 0) {
				task.brewsSinceLast += coolCount;
			} else if (
				task.category === 'drip-tray' ||
				task.category === 'brew-group' ||
				task.category === 'descale'
			) {
				task.brewsSinceLast += totalCount;
			}
		}

		this.state.totalBrewsLogged += totalCount;
		this.state.queue = [];
		this.persist();
		this.notify(
			`Logged ${totalCount} ${totalCount === 1 ? 'drink' : 'drinks'} brewed`,
			'Carafe queue cleared and care counters updated.',
			'success'
		);
	}

	// --- Recipes ---
	upsertDrink(recipe: DrinkRecipe) {
		const idx = this.state.drinks.findIndex((d) => d.id === recipe.id);
		if (idx >= 0) {
			this.state.drinks[idx] = recipe;
			this.notify('Recipe updated', `${recipe.name} saved.`, 'success');
		} else {
			this.state.drinks.push(recipe);
			this.notify('Custom drink added', `${recipe.name} added to your catalog.`, 'success');
		}
		this.persist();
	}

	deleteDrink(drinkId: string) {
		const target = this.state.drinks.find((d) => d.id === drinkId);
		if (!target) return;
		this.state.drinks = this.state.drinks.filter((d) => d.id !== drinkId);
		this.state.queue = this.state.queue.filter((q) => q.drinkId !== drinkId);
		for (const profile of this.state.profiles) {
			profile.favorites = profile.favorites.filter((f) => f.drinkId !== drinkId);
			delete profile.sizeOverrides[drinkId];
		}
		this.persist();
		this.notify('Drink deleted', `${target.name} removed.`, 'info');
	}

	resetDrinksToDefaults() {
		const defaults = createDefaultDrinks();
		this.state.drinks = defaults;
		const validIds = new Set(defaults.map((d) => d.id));
		this.state.queue = this.state.queue.filter((q) => validIds.has(q.drinkId));
		this.persist();
		this.notify('Catalog restored', 'Reset to default Magnifica Duo milk drinks.', 'info');
	}

	// --- Calibration ---
	applyCalibration(
		drinkId: string,
		size: DrinkSize,
		measuredMl: number,
		method: CalibrationMethod,
		mergeMode: CalibrationMergeMode,
		notes?: string
	) {
		const drink = this.state.drinks.find((d) => d.id === drinkId);
		if (!drink) return;

		const previous = drink.sizes[size];
		const nowIso = new Date().toISOString();
		const updated = mergeCalibration(previous, measuredMl, mergeMode, nowIso);
		drink.sizes[size] = updated;

		const entry: CalibrationEntry = {
			id: makeId('cal'),
			drinkId,
			drinkName: drink.name,
			size,
			method,
			measuredMl: Math.round(measuredMl),
			previousMl: previous.ml,
			appliedMl: updated.ml,
			mergeMode,
			timestamp: nowIso,
			notes: notes?.trim() || undefined
		};

		this.state.calibrationLog.unshift(entry);
		if (this.state.calibrationLog.length > 50) {
			this.state.calibrationLog = this.state.calibrationLog.slice(0, 50);
		}
		this.persist();
		this.notify(
			`${drink.name} (${size}) calibrated`,
			`Saved as ${updated.ml} ml (${updated.calibrationCount}× verified).`,
			'success'
		);
	}

	// --- Profiles ---
	setActiveProfile(profileId: string) {
		if (!this.state.profiles.some((p) => p.id === profileId)) return;
		this.state.activeProfileId = profileId;
		this.persist();
	}

	addProfile(name: string, avatarEmoji = 'user') {
		const clean = name.trim();
		if (!clean) return;
		const profile: UserProfile = {
			id: makeId('prof'),
			name: clean,
			avatarEmoji: avatarEmoji.trim() || 'user',
			favorites: [],
			sizeOverrides: {}
		};
		this.state.profiles.push(profile);
		this.state.activeProfileId = profile.id;
		this.persist();
		this.notify('Profile created', `Switched to ${profile.name}.`, 'success');
	}

	renameProfile(profileId: string, name: string, avatarEmoji: string) {
		const profile = this.state.profiles.find((p) => p.id === profileId);
		if (!profile || !name.trim()) return;
		profile.name = name.trim();
		profile.avatarEmoji = avatarEmoji.trim() || 'user';
		this.persist();
	}

	deleteProfile(profileId: string) {
		if (this.state.profiles.length <= 1) return;
		this.state.profiles = this.state.profiles.filter((p) => p.id !== profileId);
		if (this.state.activeProfileId === profileId) {
			this.state.activeProfileId = this.state.profiles[0].id;
		}
		this.persist();
		this.notify('Profile removed', undefined, 'info');
	}

	toggleFavorite(drinkId: string, size: DrinkSize) {
		const profile = this.activeProfile;
		const idx = profile.favorites.findIndex((f) => f.drinkId === drinkId && f.size === size);
		if (idx >= 0) {
			profile.favorites.splice(idx, 1);
		} else {
			profile.favorites.push({ drinkId, size });
		}
		this.persist();
	}

	isFavorite(drinkId: string, size: DrinkSize): boolean {
		return this.activeProfile.favorites.some((f) => f.drinkId === drinkId && f.size === size);
	}

	setProfileSizeOverride(drinkId: string, size: DrinkSize, ml: number | null) {
		const profile = this.activeProfile;
		if (!profile.sizeOverrides[drinkId]) {
			profile.sizeOverrides[drinkId] = {};
		}
		if (ml === null || ml <= 0) {
			delete profile.sizeOverrides[drinkId][size];
		} else {
			profile.sizeOverrides[drinkId][size] = Math.round(ml);
		}
		this.persist();
	}

	// --- Maintenance ---
	completeMaintenanceTask(taskId: string) {
		const task = this.state.maintenanceTasks.find((t) => t.id === taskId);
		if (!task) return;
		task.lastCompletedAt = new Date().toISOString();
		task.brewsSinceLast = 0;
		this.persist();
		this.notify('Care logged', `${task.name} marked completed.`, 'success');
	}

	upsertMaintenanceTask(task: MaintenanceTask) {
		const idx = this.state.maintenanceTasks.findIndex((t) => t.id === task.id);
		if (idx >= 0) {
			this.state.maintenanceTasks[idx] = task;
		} else {
			this.state.maintenanceTasks.push(task);
		}
		this.persist();
		this.notify('Care schedule saved', task.name, 'success');
	}

	deleteMaintenanceTask(taskId: string) {
		this.state.maintenanceTasks = this.state.maintenanceTasks.filter((t) => t.id !== taskId);
		this.persist();
	}

	// --- Carafe & Settings ---
	updateCarafe(carafeId: CarafeId, patch: Partial<CarafeConfig>) {
		const current = this.state.carafes[carafeId];
		this.state.carafes[carafeId] = {
			...current,
			...patch,
			id: carafeId
		};
		this.persist();
	}

	setUnit(unit: VolumeUnit) {
		this.state.settings.unit = unit;
		this.persist();
	}

	setThemeMode(mode: ThemeMode) {
		this.state.settings.themeMode = mode;
		this.applyThemeToDocument(mode);
		this.persist();
	}

	toggleThemeMode() {
		this.setThemeMode(this.state.settings.themeMode === 'dark' ? 'light' : 'dark');
	}

	setIncludeBuffer(include: boolean) {
		this.state.settings.includeBuffer = include;
		this.persist();
	}

	setMilkDensity(density: number) {
		if (!Number.isFinite(density) || density <= 0) return;
		this.state.settings.milkDensity = density;
		this.persist();
	}

	// --- Backup / Restore ---
	getBackupJson(): string {
		return exportStateJson($state.snapshot(this.state));
	}

	importBackupJson(rawJson: string): { ok: boolean; error?: string } {
		const result = parseAndValidateImportJson(rawJson);
		if (!result.ok || !result.state) {
			this.notify('Import failed', result.error ?? 'Invalid backup file.', 'error');
			return { ok: false, error: result.error };
		}
		this.state = result.state;
		this.applyThemeToDocument(this.state.settings.themeMode);
		this.persist();
		this.notify(
			'Backup restored',
			`Loaded ${result.state.drinks.length} drinks and ${result.state.profiles.length} profiles.`,
			'success'
		);
		return { ok: true };
	}

	resetAllData() {
		this.state = createDefaultState();
		this.applyThemeToDocument(this.state.settings.themeMode);
		this.persist();
		this.notify('Factory reset complete', 'Restored default Magnifica Duo settings.', 'info');
	}
}

export const appStore = new AppStore();
