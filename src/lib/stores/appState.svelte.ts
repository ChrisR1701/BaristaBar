import { createToaster } from '@skeletonlabs/skeleton-svelte';
import { createDefaultDrinks, createDefaultState } from '$lib/data/defaults';
import {
	adaptMaintenanceTasksForMilkSystem,
	createMachineProfileFromPreset,
	DEFAULT_MACHINE_PRESET_ID,
	getMachinePreset,
	isDrinkSupportedByMachine,
	parseMachineTemplateJson
} from '$lib/data/machines';
import type {
	AppState,
	BeanProfile,
	CalibrationEntry,
	CalibrationMergeMode,
	CalibrationMethod,
	CarafeConfig,
	CarafeId,
	CustomMachineTemplate,
	DrinkRecipe,
	DrinkSize,
	FavoritePreset,
	GrinderShotEntry,
	GrinderVerdict,
	MachineProfile,
	MaintenanceTask,
	MilkSystemType,
	RoastLevel,
	ShotCrema,
	ShotFlowSpeed,
	ShotPuck,
	ShotTaste,
	ThemeMode,
	UserProfile,
	VolumeDisplayMode,
	VolumeUnit
} from '$lib/types/domain';
import { mergeCalibration } from '$lib/utils/calibration';
import { calculateCarafePlans } from '$lib/utils/carafe';
import {
	clampGrinderSetting,
	formatGrinderSetting
} from '$lib/utils/grinder';
import { countAttentionTasks } from '$lib/utils/maintenance';
import { base } from '$app/paths';
import {
	applyCommunityCalibrations,
	type CommunityCalibrationDataset
} from '$lib/utils/communityCalibration';
import {
	clearAppState,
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
	welcomeReplayOpen = $state(false);
	activeTab = $state<'brew' | 'recipes' | 'calibrate' | 'care' | 'settings'>('brew');
	calibrateSubTab = $state<'milk' | 'grinder'>('milk');
	calibrateTarget = $state<{ drinkId: string; size: DrinkSize } | null>(null);

	showWelcome = $derived(
		this.hydrated && (!this.state.onboardingCompleted || this.welcomeReplayOpen)
	);

	activeProfile = $derived<UserProfile>(
		this.state.profiles.find((p) => p.id === this.state.activeProfileId) ??
			this.state.profiles[0]
	);

	activeBean = $derived<BeanProfile>(
		this.state.grinder.beans.find((b) => b.id === this.state.grinder.activeBeanId) ??
			this.state.grinder.beans[0]
	);

	activeMachinePreset = $derived(
		getMachinePreset(this.state.machine.presetId, this.state.machineTemplates)
	);

	visibleDrinks = $derived<DrinkRecipe[]>(
		this.state.drinks.filter((d) =>
			isDrinkSupportedByMachine(d, this.state.machine, this.state.machineTemplates)
		)
	);

	carafeSummary = $derived(
		calculateCarafePlans(
			this.state.queue,
			this.state.drinks,
			this.state.carafes,
			this.activeProfile,
			this.state.settings.includeBuffer,
			{
				milkSystem: this.state.machine.milkSystem,
				directFromCarton: this.state.machine.directFromCarton
			}
		)
	);

	maintenanceAttention = $derived(countAttentionTasks(this.state.maintenanceTasks));

	hydrate() {
		if (this.hydrated) return;
		this.state = loadAppState();
		this.hydrated = true;
		this.applyThemeToDocument(this.state.settings.themeMode);
		void this.syncCommunityCalibrations();
	}

	async syncCommunityCalibrations() {
		if (typeof fetch === 'undefined') return;
		try {
			const res = await fetch(`${base}/community-calibrations.json`, { cache: 'no-cache' });
			if (!res.ok) return;
			const dataset = (await res.json()) as CommunityCalibrationDataset;
			if (!dataset || dataset.schemaVersion !== 1 || !dataset.machines) return;
			const { drinks, updatedCount } = applyCommunityCalibrations(
				this.state.drinks,
				this.state.machine.presetId,
				dataset
			);
			if (updatedCount > 0) {
				this.state.drinks = drinks;
				this.persist();
			}
		} catch {
			// Offline or unavailable: fall back cleanly to local state and built-in defaults
		}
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
			meta.setAttribute('content', mode === 'dark' ? '#0b1120' : '#f4f7fb');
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
		this.calibrateSubTab = 'milk';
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

		// Also advance active bean's 3-brew grinder settling counter if active
		const bean = this.activeBean;
		if (bean && bean.settlingBrewsRemaining > 0) {
			bean.settlingBrewsRemaining = Math.max(0, bean.settlingBrewsRemaining - totalCount);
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
		this.notify('Catalog restored', 'Reset to default milk drinks.', 'info');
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

	// --- Grinder Dial-In & Bean Library ---
	setActiveBean(beanId: string) {
		if (!this.state.grinder.beans.some((b) => b.id === beanId)) return;
		this.state.grinder.activeBeanId = beanId;
		this.persist();
	}

	upsertBean(input: {
		id?: string;
		name: string;
		roaster: string;
		roastLevel: RoastLevel;
		grinderSetting: number;
		aromaLevel: 1 | 2 | 3 | 4 | 5;
		dialedIn?: boolean;
		notes: string;
	}) {
		const cleanName = input.name.trim();
		if (!cleanName) return;

		const nowIso = new Date().toISOString();
		const dial = this.state.machine.grinderDial;
		const setting = clampGrinderSetting(input.grinderSetting, dial);
		const aroma = Math.min(5, Math.max(1, Math.round(input.aromaLevel))) as 1 | 2 | 3 | 4 | 5;
		const idx = input.id ? this.state.grinder.beans.findIndex((b) => b.id === input.id) : -1;

		if (idx >= 0) {
			const existing = this.state.grinder.beans[idx];
			const dialChanged = existing.grinderSetting !== setting;
			this.state.grinder.beans[idx] = {
				...existing,
				name: cleanName,
				roaster: input.roaster.trim(),
				roastLevel: input.roastLevel,
				grinderSetting: setting,
				aromaLevel: aroma,
				dialedIn: dialChanged ? false : (input.dialedIn ?? existing.dialedIn),
				settlingBrewsRemaining: dialChanged ? dial.settlingBrews : existing.settlingBrewsRemaining,
				lastAdjustedFrom: dialChanged ? existing.grinderSetting : existing.lastAdjustedFrom,
				lastAdjustedAt: dialChanged ? nowIso : existing.lastAdjustedAt,
				notes: input.notes.trim(),
				updatedAt: nowIso
			};
			this.notify('Bean updated', `${cleanName} saved at setting ${formatGrinderSetting(setting, dial)}.`, 'success');
		} else {
			const newBean: BeanProfile = {
				id: makeId('bean'),
				name: cleanName,
				roaster: input.roaster.trim(),
				roastLevel: input.roastLevel,
				grinderSetting: setting,
				aromaLevel: aroma,
				settlingBrewsRemaining: 0,
				dialedIn: Boolean(input.dialedIn),
				notes: input.notes.trim(),
				updatedAt: nowIso
			};
			this.state.grinder.beans.unshift(newBean);
			this.state.grinder.activeBeanId = newBean.id;
			this.notify(
				'Bean bag added',
				`Active bean switched to ${cleanName} (setting ${formatGrinderSetting(setting, dial)}).`,
				'success'
			);
		}
		this.persist();
	}

	deleteBean(beanId: string) {
		if (this.state.grinder.beans.length <= 1) return;
		const target = this.state.grinder.beans.find((b) => b.id === beanId);
		if (!target) return;
		this.state.grinder.beans = this.state.grinder.beans.filter((b) => b.id !== beanId);
		if (this.state.grinder.activeBeanId === beanId) {
			this.state.grinder.activeBeanId = this.state.grinder.beans[0].id;
		}
		this.persist();
		this.notify('Bean removed', `${target.name} removed from your library.`, 'info');
	}

	adjustActiveBeanDial(newSetting: number, startSettling = true) {
		const bean = this.activeBean;
		if (!bean) return;
		const dial = this.state.machine.grinderDial;
		const clamped = clampGrinderSetting(newSetting, dial);
		if (clamped === bean.grinderSetting) return;
		const prev = bean.grinderSetting;
		const nowIso = new Date().toISOString();
		bean.lastAdjustedFrom = prev;
		bean.lastAdjustedAt = nowIso;
		bean.grinderSetting = clamped;
		bean.dialedIn = false;
		bean.settlingBrewsRemaining = startSettling ? dial.settlingBrews : 0;
		bean.updatedAt = nowIso;
		this.persist();
		this.notify(
			`Dial updated to ${formatGrinderSetting(clamped, dial)}`,
			startSettling
				? `Pull ${dial.settlingBrews} coffees so retained grounds clear before adjusting again.`
				: `${bean.name} updated.`,
			'info'
		);
	}

	setActiveBeanAroma(aromaLevel: 1 | 2 | 3 | 4 | 5) {
		const bean = this.activeBean;
		if (!bean) return;
		bean.aromaLevel = aromaLevel;
		bean.updatedAt = new Date().toISOString();
		this.persist();
	}

	recordSettlingBrew(count = 1) {
		const bean = this.activeBean;
		if (!bean || bean.settlingBrewsRemaining <= 0) return;
		const dial = this.state.machine.grinderDial;
		bean.settlingBrewsRemaining = Math.max(0, bean.settlingBrewsRemaining - count);
		bean.updatedAt = new Date().toISOString();
		this.persist();
		if (bean.settlingBrewsRemaining === 0) {
			this.notify(
				'Grind settled!',
				`${bean.name} at setting ${formatGrinderSetting(bean.grinderSetting, dial)} is ready to evaluate.`,
				'success'
			);
		}
	}

	clearSettlingBrews() {
		const bean = this.activeBean;
		if (!bean) return;
		bean.settlingBrewsRemaining = 0;
		bean.updatedAt = new Date().toISOString();
		this.persist();
	}

	logGrinderShot(params: {
		shotSeconds?: number;
		flow: ShotFlowSpeed;
		crema: ShotCrema;
		taste: ShotTaste;
		puck: ShotPuck;
		verdict: GrinderVerdict;
		recommendedSetting: number;
		applyRecommended: boolean;
		markDialedIn?: boolean;
		notes?: string;
	}) {
		const bean = this.activeBean;
		if (!bean) return;
		const dial = this.state.machine.grinderDial;
		const nowIso = new Date().toISOString();
		const currentSetting = bean.grinderSetting;
		const targetSetting = clampGrinderSetting(params.recommendedSetting, dial);

		const entry: GrinderShotEntry = {
			id: makeId('shot'),
			beanId: bean.id,
			beanName: bean.name,
			grinderSetting: currentSetting,
			aromaLevel: bean.aromaLevel,
			shotSeconds:
				typeof params.shotSeconds === 'number' && params.shotSeconds > 0
					? Math.round(params.shotSeconds * 10) / 10
					: undefined,
			flow: params.flow,
			crema: params.crema,
			taste: params.taste,
			puck: params.puck,
			verdict: params.verdict,
			recommendedSetting: targetSetting,
			timestamp: nowIso,
			notes: params.notes?.trim() || undefined
		};

		this.state.grinder.shotLog.unshift(entry);
		if (this.state.grinder.shotLog.length > 50) {
			this.state.grinder.shotLog = this.state.grinder.shotLog.slice(0, 50);
		}

		if (params.applyRecommended && targetSetting !== currentSetting) {
			bean.lastAdjustedFrom = currentSetting;
			bean.lastAdjustedAt = nowIso;
			bean.grinderSetting = targetSetting;
			bean.dialedIn = false;
			bean.settlingBrewsRemaining = dial.settlingBrews;
			bean.updatedAt = nowIso;
			this.persist();
			this.notify(
				`Dial set to ${formatGrinderSetting(targetSetting, dial)}`,
				`Adjust while grinding, then pull ${dial.settlingBrews} coffees before re-checking.`,
				'success'
			);
			return;
		}

		if (params.markDialedIn) {
			bean.dialedIn = true;
			bean.settlingBrewsRemaining = 0;
			bean.updatedAt = nowIso;
			this.persist();
			this.notify(
				`${bean.name} dialed in!`,
				`Saved sweet spot at setting ${formatGrinderSetting(currentSetting, dial)} (aroma ${bean.aromaLevel}/5).`,
				'success'
			);
			return;
		}

		// Logging a shot while settling counts as 1 settling brew
		if (bean.settlingBrewsRemaining > 0) {
			bean.settlingBrewsRemaining = Math.max(0, bean.settlingBrewsRemaining - 1);
		}
		bean.updatedAt = nowIso;
		this.persist();
		this.notify('Shot logged', `Recorded at setting ${formatGrinderSetting(currentSetting, dial)}.`, 'info');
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

	// --- Machine Profiles & Custom Templates ---
	selectMachinePreset(presetId: string, options?: { silent?: boolean }) {
		const templates = this.state.machineTemplates;
		const preset = getMachinePreset(presetId, templates);
		const applied = createMachineProfileFromPreset(preset.id, templates);
		const prevDial = this.state.machine.grinderDial;
		const nextDial = applied.machine.grinderDial;

		this.state.machine = applied.machine;
		this.state.carafes = applied.carafes;
		this.state.settings.displayMode = applied.defaultDisplayMode;
		this.state.maintenanceTasks = adaptMaintenanceTasksForMilkSystem(
			this.state.maintenanceTasks,
			applied.machine.milkSystem
		);

		// Rescale/clamp saved bean settings proportionally if grinder dial bounds changed
		const prevSpan = Math.max(1, prevDial.max - prevDial.min);
		const nextSpan = Math.max(1, nextDial.max - nextDial.min);
		for (const bean of this.state.grinder.beans) {
			if (prevDial.min !== nextDial.min || prevDial.max !== nextDial.max) {
				const ratio = (bean.grinderSetting - prevDial.min) / prevSpan;
				bean.grinderSetting = clampGrinderSetting(nextDial.min + ratio * nextSpan, nextDial);
			} else {
				bean.grinderSetting = clampGrinderSetting(bean.grinderSetting, nextDial);
			}
			bean.settlingBrewsRemaining = Math.min(bean.settlingBrewsRemaining, nextDial.settlingBrews);
		}

		// Drop drinks not supported by the newly selected machine from the active queue
		const supportedIds = new Set(
			this.state.drinks
				.filter((d) => isDrinkSupportedByMachine(d, applied.machine, templates))
				.map((d) => d.id)
		);
		this.state.queue = this.state.queue.filter((q) => supportedIds.has(q.drinkId));

		this.persist();
		if (!options?.silent) {
			const displayTitle =
				applied.machine.brand === 'Custom' || applied.machine.brand === 'Universal'
					? applied.machine.name
					: `${applied.machine.brand} ${applied.machine.name}`;
			this.notify(
				`Machine set to ${displayTitle}`,
				'Milk container, drink menu, grinder dial, and care schedule updated.',
				'success'
			);
		}
	}

	upsertMachineTemplate(
		input: Omit<CustomMachineTemplate, 'id' | 'createdAt' | 'updatedAt'> & {
			id?: string;
			createdAt?: string;
		},
		options?: { activate?: boolean; silent?: boolean }
	): CustomMachineTemplate {
		const nowIso = new Date().toISOString();
		const id = input.id?.trim() || makeId('tpl');
		const existingIdx = this.state.machineTemplates.findIndex((t) => t.id === id);
		const saved: CustomMachineTemplate = {
			...input,
			id,
			brand: input.brand.trim() || 'Custom',
			name: input.name.trim() || 'My Espresso Machine',
			hotCarafe: { ...input.hotCarafe, id: 'hot', notchesMl: [...input.hotCarafe.notchesMl] },
			coolCarafe: { ...input.coolCarafe, id: 'cool', notchesMl: [...input.coolCarafe.notchesMl] },
			grinderDial: { ...input.grinderDial },
			supportedDrinkIds: [...input.supportedDrinkIds],
			createdAt: existingIdx >= 0 ? this.state.machineTemplates[existingIdx].createdAt : (input.createdAt ?? nowIso),
			updatedAt: nowIso
		};

		if (existingIdx >= 0) {
			this.state.machineTemplates[existingIdx] = saved;
		} else {
			this.state.machineTemplates.push(saved);
		}

		const shouldActivate = options?.activate ?? true;
		if (shouldActivate || this.state.machine.presetId === saved.id) {
			this.selectMachinePreset(saved.id, { silent: true });
		} else {
			this.persist();
		}

		if (!options?.silent) {
			const label = saved.brand === 'Custom' ? saved.name : `${saved.brand} ${saved.name}`;
			this.notify(
				existingIdx >= 0 ? 'Machine template updated' : 'Machine template created',
				shouldActivate ? `${label} saved and activated.` : `${label} saved to My Custom Machines.`,
				'success'
			);
		}

		return saved;
	}

	deleteMachineTemplate(templateId: string) {
		const target = this.state.machineTemplates.find((t) => t.id === templateId);
		if (!target) return;
		this.state.machineTemplates = this.state.machineTemplates.filter((t) => t.id !== templateId);
		if (this.state.machine.presetId === templateId) {
			this.selectMachinePreset(DEFAULT_MACHINE_PRESET_ID, { silent: true });
			this.notify(
				'Template deleted',
				`Removed ${target.name} and switched back to De'Longhi Magnifica Duo.`,
				'info'
			);
		} else {
			this.persist();
			this.notify('Template deleted', `Removed ${target.name}.`, 'info');
		}
	}

	importMachineTemplateJson(rawJson: string): {
		ok: boolean;
		template?: CustomMachineTemplate;
		error?: string;
	} {
		const parsed = parseMachineTemplateJson(rawJson);
		if (!parsed.ok || !parsed.template) {
			this.notify('Template import failed', parsed.error ?? 'Invalid template JSON.', 'error');
			return { ok: false, error: parsed.error };
		}
		const saved = this.upsertMachineTemplate(parsed.template, { activate: true, silent: true });
		const label = saved.brand === 'Custom' ? saved.name : `${saved.brand} ${saved.name}`;
		this.notify('Machine template imported', `${label} added and activated.`, 'success');
		return { ok: true, template: saved };
	}

	updateMachineProfile(patch: Partial<MachineProfile>) {
		const prev = this.state.machine;
		const nextDial = patch.grinderDial
			? {
					min: Math.max(0, Math.round(patch.grinderDial.min)),
					max: Math.max(
						Math.max(0, Math.round(patch.grinderDial.min)) + 1,
						Math.min(30, Math.round(patch.grinderDial.max))
					),
					step: (patch.grinderDial.step === 1 ? 1 : 0.5) as 0.5 | 1,
					settlingBrews: Math.min(5, Math.max(1, Math.round(patch.grinderDial.settlingBrews))),
					...(patch.grinderDial.electronic ?? prev.grinderDial.electronic
						? { electronic: true }
						: {})
				}
			: prev.grinderDial;

		const nextMilkSystem = patch.milkSystem ?? prev.milkSystem;
		const milkSystemChanged = nextMilkSystem !== prev.milkSystem;

		this.state.machine = {
			...prev,
			...patch,
			grinderDial: nextDial,
			directFromCarton:
				nextMilkSystem === 'intake-tube'
					? (patch.directFromCarton ?? prev.directFromCarton)
					: false
		};

		if (milkSystemChanged) {
			this.state.maintenanceTasks = adaptMaintenanceTasksForMilkSystem(
				this.state.maintenanceTasks,
				nextMilkSystem
			);
			if (nextMilkSystem === 'intake-tube') {
				this.state.carafes.hot = {
					...this.state.carafes.hot,
					name: 'Milk Jug / Tube',
					lidLabel: 'Intake Tube',
					notchesMl: []
				};
				this.state.settings.displayMode = 'ml';
			} else if (nextMilkSystem === 'single-carafe') {
				const hotIds = new Set(
					this.state.drinks.filter((d) => d.carafe === 'hot').map((d) => d.id)
				);
				this.state.queue = this.state.queue.filter((q) => hotIds.has(q.drinkId));
			}
		}

		// Ensure saved bean settings stay valid on the updated dial
		for (const bean of this.state.grinder.beans) {
			bean.grinderSetting = clampGrinderSetting(bean.grinderSetting, nextDial);
			bean.settlingBrewsRemaining = Math.min(bean.settlingBrewsRemaining, nextDial.settlingBrews);
		}

		this.persist();
	}

	setDirectFromCarton(direct: boolean) {
		if (this.state.machine.milkSystem !== 'intake-tube') return;
		this.state.machine.directFromCarton = direct;
		this.persist();
	}

	// --- Carafe & Settings ---
	updateCarafe(carafeId: CarafeId, patch: Partial<CarafeConfig>) {
		const current = this.state.carafes[carafeId];
		const updated: CarafeConfig = {
			...current,
			...patch,
			id: carafeId
		};
		this.state.carafes[carafeId] = updated;
		if (
			carafeId === 'hot' &&
			updated.notchesMl.length === 0 &&
			this.state.settings.displayMode === 'lines'
		) {
			this.state.settings.displayMode = 'ml';
		}
		this.persist();
	}

	setUnit(unit: VolumeUnit) {
		this.state.settings.unit = unit;
		this.persist();
	}

	setDisplayMode(mode: VolumeDisplayMode) {
		this.state.settings.displayMode = mode;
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

	// --- First-Visit Welcome / Setup ---
	openWelcomeSetup() {
		this.welcomeReplayOpen = true;
	}

	skipOnboarding() {
		this.state.onboardingCompleted = true;
		this.welcomeReplayOpen = false;
		this.persist();
	}

	completeOnboarding(input: {
		machinePresetId?: string;
		customTemplate?: Omit<CustomMachineTemplate, 'id' | 'createdAt' | 'updatedAt'> & {
			id?: string;
		};
		profileName: string;
		avatarEmoji: string;
		themeMode: ThemeMode;
		favorites: FavoritePreset[];
		beanName: string;
		beanRoaster: string;
		roastLevel: RoastLevel;
		grinderSetting: number;
		aromaLevel: 1 | 2 | 3 | 4 | 5;
	}) {
		if (input.customTemplate) {
			this.upsertMachineTemplate(input.customTemplate, { activate: true, silent: true });
		} else if (input.machinePresetId) {
			this.selectMachinePreset(input.machinePresetId, { silent: true });
		}

		const profile = this.activeProfile;
		if (profile) {
			const cleanProfile = input.profileName.trim();
			if (cleanProfile) {
				profile.name = cleanProfile;
			}
			profile.avatarEmoji = input.avatarEmoji.trim() || 'user';
			profile.favorites = input.favorites.map((f) => ({ drinkId: f.drinkId, size: f.size }));
		}

		this.state.settings.themeMode = input.themeMode;
		this.applyThemeToDocument(input.themeMode);

		const dial = this.state.machine.grinderDial;
		const bean = this.activeBean;
		if (bean) {
			const nowIso = new Date().toISOString();
			const cleanBean = input.beanName.trim();
			if (cleanBean) {
				bean.name = cleanBean;
			}
			bean.roaster = input.beanRoaster.trim();
			bean.roastLevel = input.roastLevel;
			bean.grinderSetting = clampGrinderSetting(input.grinderSetting, dial);
			bean.aromaLevel = Math.min(5, Math.max(1, Math.round(input.aromaLevel))) as 1 | 2 | 3 | 4 | 5;
			bean.settlingBrewsRemaining = 0;
			bean.updatedAt = nowIso;
		}

		this.state.onboardingCompleted = true;
		this.welcomeReplayOpen = false;
		this.activeTab = 'brew';
		this.persist();
		this.notify(
			`Welcome, ${this.activeProfile.name}!`,
			`${this.state.machine.name} profile, quick pours, and grinder are ready.`,
			'success'
		);
	}

	resetAllData() {
		clearAppState();
		this.state = createDefaultState();
		this.welcomeReplayOpen = false;
		this.activeTab = 'brew';
		this.calibrateSubTab = 'milk';
		this.calibrateTarget = null;
		this.applyThemeToDocument(this.state.settings.themeMode);
		this.notify('Data wiped & reset', 'All local data cleared. Starting fresh setup.', 'info');
	}
}

export const appStore = new AppStore();
