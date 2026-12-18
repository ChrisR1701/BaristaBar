import { createDefaultState } from '$lib/data/defaults';
import { hydrateCustomMachineTemplate } from '$lib/data/machines';
import type {
	AppState,
	CarafeConfig,
	CustomMachineTemplate,
	DrinkRecipe,
	DrinkSize,
	GrinderDialSpec,
	MachineProfile,
	MilkSystemType
} from '$lib/types/domain';
import { DRINK_SIZES } from '$lib/types/domain';
import { clampGrinderSetting } from '$lib/utils/grinder';

export const STORAGE_KEY = 'puckpilot:state:v1';
const LEGACY_STORAGE_KEYS = [
	'baristapilot:state:v1',
	'baristabar:state:v1',
	'delonghi-assistant:state:v1',
	'cremalab:state:v1'
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidCarafe(value: unknown, expectedId: 'hot' | 'cool'): value is CarafeConfig {
	if (!isRecord(value)) return false;
	return (
		value.id === expectedId &&
		typeof value.name === 'string' &&
		typeof value.lidLabel === 'string' &&
		typeof value.maxMl === 'number' &&
		value.maxMl > 0 &&
		typeof value.minMl === 'number' &&
		value.minMl >= 0 &&
		typeof value.bufferMl === 'number' &&
		value.bufferMl >= 0 &&
		Array.isArray(value.notchesMl) &&
		value.notchesMl.every((n) => typeof n === 'number' && n > 0)
	);
}

function isValidDrink(value: unknown): value is DrinkRecipe {
	if (!isRecord(value)) return false;
	if (
		typeof value.id !== 'string' ||
		typeof value.name !== 'string' ||
		(value.carafe !== 'hot' && value.carafe !== 'cool') ||
		!DRINK_SIZES.includes(value.defaultSize as DrinkSize) ||
		!isRecord(value.sizes)
	) {
		return false;
	}

	for (const size of DRINK_SIZES) {
		const entry = value.sizes[size];
		if (!isRecord(entry) || typeof entry.ml !== 'number' || entry.ml <= 0) {
			return false;
		}
	}

	return true;
}

export function validateAppState(candidate: unknown): {
	ok: boolean;
	state?: AppState;
	error?: string;
} {
	if (!isRecord(candidate)) {
		return { ok: false, error: 'Backup file does not contain a valid JSON object.' };
	}

	if (candidate.schemaVersion !== 1) {
		return { ok: false, error: 'Unsupported backup schema version.' };
	}

	if (
		!isRecord(candidate.carafes) ||
		!isValidCarafe(candidate.carafes.hot, 'hot') ||
		!isValidCarafe(candidate.carafes.cool, 'cool')
	) {
		return { ok: false, error: 'Backup is missing valid Hot & Cool carafe definitions.' };
	}

	if (
		!Array.isArray(candidate.drinks) ||
		candidate.drinks.length === 0 ||
		!candidate.drinks.every(isValidDrink)
	) {
		return { ok: false, error: 'Backup contains invalid or empty drink recipes.' };
	}

	if (!Array.isArray(candidate.profiles) || candidate.profiles.length === 0) {
		return { ok: false, error: 'Backup must include at least one profile.' };
	}

	if (!isRecord(candidate.settings)) {
		return { ok: false, error: 'Backup is missing app settings.' };
	}

	const fallback = createDefaultState();

	const hydrateMachineProfile = (rawMachine: unknown): MachineProfile => {
		if (!isRecord(rawMachine)) {
			return fallback.machine;
		}
		const validMilkSystems = new Set<MilkSystemType>(['dual-carafe', 'single-carafe', 'intake-tube']);
		const milkSystem: MilkSystemType = validMilkSystems.has(rawMachine.milkSystem as MilkSystemType)
			? (rawMachine.milkSystem as MilkSystemType)
			: fallback.machine.milkSystem;

		const rawDial = isRecord(rawMachine.grinderDial) ? rawMachine.grinderDial : null;
		const min =
			rawDial && typeof rawDial.min === 'number' && Number.isFinite(rawDial.min) && rawDial.min >= 0
				? Math.round(rawDial.min)
				: fallback.machine.grinderDial.min;
		const rawMax =
			rawDial && typeof rawDial.max === 'number' && Number.isFinite(rawDial.max)
				? Math.round(rawDial.max)
				: fallback.machine.grinderDial.max;
		const max = Math.max(min + 1, Math.min(30, rawMax));
		const step: 0.5 | 1 = rawDial && rawDial.step === 1 ? 1 : 0.5;
		const settlingBrews =
			rawDial && typeof rawDial.settlingBrews === 'number' && Number.isFinite(rawDial.settlingBrews)
				? Math.min(5, Math.max(1, Math.round(rawDial.settlingBrews)))
				: fallback.machine.grinderDial.settlingBrews;

		const electronic = rawDial && typeof rawDial.electronic === 'boolean' ? rawDial.electronic : undefined;
		const resolvedPresetId =
			typeof rawMachine.presetId === 'string' && rawMachine.presetId.trim()
				? rawMachine.presetId.trim()
				: fallback.machine.presetId;

		return {
			id:
				typeof rawMachine.id === 'string' && rawMachine.id.trim()
					? rawMachine.id.trim()
					: fallback.machine.id,
			presetId: resolvedPresetId,
			brand:
				typeof rawMachine.brand === 'string' && rawMachine.brand.trim()
					? rawMachine.brand.trim()
					: fallback.machine.brand,
			name:
				typeof rawMachine.name === 'string' && rawMachine.name.trim()
					? rawMachine.name.trim()
					: fallback.machine.name,
			milkSystem,
			directFromCarton:
				typeof rawMachine.directFromCarton === 'boolean'
					? rawMachine.directFromCarton
					: milkSystem === 'intake-tube',
			grinderDial: electronic !== undefined ? { min, max, step, settlingBrews, electronic } : { min, max, step, settlingBrews },
			waterTankLiters:
				typeof rawMachine.waterTankLiters === 'number' && rawMachine.waterTankLiters > 0
					? rawMachine.waterTankLiters
					: undefined,
			beanHopperGrams:
				typeof rawMachine.beanHopperGrams === 'number' && rawMachine.beanHopperGrams > 0
					? rawMachine.beanHopperGrams
					: undefined,
			notes: typeof rawMachine.notes === 'string' ? rawMachine.notes : ''
		};
	};

	const hydratedMachine = hydrateMachineProfile(candidate.machine);
	const isLegacyMagnificaDuo =
		!isRecord(candidate.machine) || hydratedMachine.presetId === 'delonghi-magnifica-duo';

	// Seamlessly upgrade legacy 2-notch [100, 200] / 280 ml default carafes & old default names
	const upgradeCarafeIfLegacyDefault = (cfg: CarafeConfig, def: CarafeConfig): CarafeConfig => {
		let next: CarafeConfig = {
			id: cfg.id,
			name: cfg.name,
			lidLabel: cfg.lidLabel,
			maxMl: cfg.maxMl,
			minMl: cfg.minMl,
			bufferMl: cfg.bufferMl,
			notchesMl: [...cfg.notchesMl]
		};
		if (next.name === 'LatteCrema Hot' || next.name === 'LatteCrema Cool') {
			next = { ...next, name: def.name };
		}
		if (isLegacyMagnificaDuo) {
			const isLegacy280 =
				next.maxMl === 280 &&
				next.minMl === 40 &&
				next.notchesMl.length === 2 &&
				next.notchesMl[0] === 100 &&
				next.notchesMl[1] === 200;
			const isLegacy300 =
				next.maxMl === 300 &&
				next.minMl === 50 &&
				next.notchesMl.length === 5 &&
				next.notchesMl[0] === 50 &&
				next.notchesMl[1] === 100 &&
				next.notchesMl[2] === 150 &&
				next.notchesMl[3] === 200 &&
				next.notchesMl[4] === 250;
			if (isLegacy280 || isLegacy300) {
				next = {
					...next,
					maxMl: def.maxMl,
					minMl: def.minMl,
					notchesMl: [...def.notchesMl]
				};
			}
		}
		return next;
	};

	// Seamlessly upgrade untouched legacy defaults to current carafe & care specs
	// and merge newly added built-in drinks (Cortado, Espresso Macchiato, Cappuccino Mix, MyLatte)
	const upgradeDrinksToManual = (drinks: DrinkRecipe[]): DrinkRecipe[] => {
		const fallbackById = new Map(fallback.drinks.map((d) => [d.id, d]));
		const upgraded = drinks.map((d) => {
			let next = d;
			if ((next.id === 'flat-white' || next.id === 'iced-flat-white') && next.frothLevel === 'light' && !next.isCustom) {
				next = { ...next, frothLevel: 'creamy' as const };
			}
			if (
				next.id === 'flat-white' &&
				!next.isCustom &&
				!next.sizes.XL.calibrated &&
				next.sizes.XL.ml === 195
			) {
				const def = fallbackById.get('flat-white');
				if (def) {
					next = {
						...next,
						sizes: {
							...next.sizes,
							XL: def.sizes.XL
						}
					};
				}
			}
			if (
				next.id === 'cappuccino' &&
				!next.isCustom &&
				Object.values(next.sizes).every((s) => !s.calibrated) &&
				next.sizes.XL.ml === 190
			) {
				const def = fallbackById.get('cappuccino');
				if (def) {
					return { ...next, sizes: def.sizes };
				}
			}
			if (
				next.id === 'latte-macchiato' &&
				!next.isCustom &&
				!next.sizes.S.calibrated &&
				!next.sizes.M.calibrated &&
				!next.sizes.L.calibrated &&
				(next.sizes.XL.ml === 260 || (next.sizes.XL.ml === 230 && next.sizes.L.ml === 201))
			) {
				const def = fallbackById.get('latte-macchiato');
				if (def) {
					return { ...next, sizes: def.sizes };
				}
			}
			return next;
		});

		const existingIds = new Set(upgraded.map((d) => d.id));
		const merged = [...upgraded];
		for (const defDrink of fallback.drinks) {
			if (!existingIds.has(defDrink.id)) {
				merged.push(defDrink);
				existingIds.add(defDrink.id);
			}
		}
		return merged;
	};

	const upgradeMaintenanceToManual = (
		tasks: AppState['maintenanceTasks']
	): AppState['maintenanceTasks'] => {
		const fallbackById = new Map(fallback.maintenanceTasks.map((t) => [t.id, t]));
		const upgraded = tasks.map((task) => {
			if (task.id === 'cool-carafe-clean') {
				const def = fallbackById.get('cool-carafe-clean')!;
				if (task.intervalDays === 3) {
					return { ...task, name: def.name, intervalDays: def.intervalDays, notes: def.notes };
				}
				if (task.name === 'LatteCrema Cool Carafe Thorough Clean') {
					return { ...task, name: def.name };
				}
			}
			if (task.id === 'hot-carafe-clean') {
				const def = fallbackById.get('hot-carafe-clean')!;
				if (task.intervalDays === 3) {
					return { ...task, name: def.name, intervalDays: def.intervalDays, notes: def.notes };
				}
				if (task.name === 'LatteCrema Hot Carafe Thorough Clean') {
					return { ...task, name: def.name };
				}
			}
			if (task.id === 'descale-cycle' && task.name === 'Descaling Cycle (EcoDecalk)') {
				const def = fallbackById.get('descale-cycle')!;
				return { ...task, name: def.name, notes: def.notes };
			}
			return task;
		});

		// Add official 72h drip-tray & monthly water-tank tasks if upgrading from older 5-task default
		const existingIds = new Set(upgraded.map((t) => t.id));
		const looksLikeOldDefault =
			existingIds.has('hot-carafe-clean') &&
			existingIds.has('cool-carafe-clean') &&
			existingIds.has('descale-cycle');

		if (looksLikeOldDefault) {
			for (const id of ['drip-tray-grounds', 'water-tank-clean']) {
				const def = fallbackById.get(id);
				if (def && !existingIds.has(id)) {
					upgraded.push(def);
				}
			}
		}
		return upgraded;
	};

	const hydrateGrinderState = (
		rawGrinder: unknown,
		dial: GrinderDialSpec
	): AppState['grinder'] => {
		if (!isRecord(rawGrinder) || !Array.isArray(rawGrinder.beans) || rawGrinder.beans.length === 0) {
			return fallback.grinder;
		}
		const validRoasts = new Set(['light', 'medium', 'medium-dark', 'dark', 'decaf']);
		const beans = rawGrinder.beans
			.filter((b): b is Record<string, unknown> => isRecord(b) && typeof b.id === 'string' && typeof b.name === 'string')
			.map((b) => {
				const rawSetting =
					typeof b.grinderSetting === 'number' && Number.isFinite(b.grinderSetting)
						? b.grinderSetting
						: clampGrinderSetting((dial.min + dial.max) / 2, dial);
				const clampedSetting = clampGrinderSetting(rawSetting, dial);
				const rawAroma = typeof b.aromaLevel === 'number' ? Math.round(b.aromaLevel) : 3;
				const aromaLevel = Math.min(5, Math.max(1, rawAroma)) as 1 | 2 | 3 | 4 | 5;
				const settling =
					typeof b.settlingBrewsRemaining === 'number' && Number.isFinite(b.settlingBrewsRemaining)
						? Math.min(dial.settlingBrews, Math.max(0, Math.round(b.settlingBrewsRemaining)))
						: 0;
				return {
					id: b.id as string,
					name: (b.name as string).trim() || 'Espresso Beans',
					roaster: typeof b.roaster === 'string' ? b.roaster : '',
					roastLevel: (validRoasts.has(String(b.roastLevel)) ? b.roastLevel : 'medium') as AppState['grinder']['beans'][number]['roastLevel'],
					grinderSetting: clampedSetting,
					aromaLevel,
					settlingBrewsRemaining: settling,
					lastAdjustedFrom: typeof b.lastAdjustedFrom === 'number' ? b.lastAdjustedFrom : undefined,
					lastAdjustedAt: typeof b.lastAdjustedAt === 'string' ? b.lastAdjustedAt : undefined,
					dialedIn: Boolean(b.dialedIn),
					notes: typeof b.notes === 'string' ? b.notes : '',
					updatedAt: typeof b.updatedAt === 'string' ? b.updatedAt : new Date().toISOString()
				};
			});

		if (beans.length === 0) return fallback.grinder;

		const activeBeanId =
			typeof rawGrinder.activeBeanId === 'string' && beans.some((b) => b.id === rawGrinder.activeBeanId)
				? rawGrinder.activeBeanId
				: beans[0].id;

		const shotLog = Array.isArray(rawGrinder.shotLog)
			? (rawGrinder.shotLog as AppState['grinder']['shotLog'])
			: [];

		return {
			beans,
			activeBeanId,
			shotLog
		};
	};

	const activeProfileId =
		typeof candidate.activeProfileId === 'string' &&
		candidate.profiles.some((p) => isRecord(p) && p.id === candidate.activeProfileId)
			? candidate.activeProfileId
			: (candidate.profiles[0] as { id: string }).id;

	const hydratedTemplates: CustomMachineTemplate[] = Array.isArray(candidate.machineTemplates)
		? candidate.machineTemplates
				.map((t) => hydrateCustomMachineTemplate(t))
				.filter((t): t is CustomMachineTemplate => t !== null)
		: [];

	const hydrated: AppState = {
		schemaVersion: 1,
		machine: hydratedMachine,
		machineTemplates: hydratedTemplates,
		carafes: {
			hot: upgradeCarafeIfLegacyDefault(candidate.carafes.hot, fallback.carafes.hot),
			cool: upgradeCarafeIfLegacyDefault(candidate.carafes.cool, fallback.carafes.cool)
		},
		drinks: upgradeDrinksToManual(candidate.drinks),
		profiles: candidate.profiles as AppState['profiles'],
		activeProfileId,
		queue: Array.isArray(candidate.queue) ? (candidate.queue as AppState['queue']) : [],
		calibrationLog: Array.isArray(candidate.calibrationLog)
			? (candidate.calibrationLog as AppState['calibrationLog'])
			: [],
		maintenanceTasks: Array.isArray(candidate.maintenanceTasks)
			? upgradeMaintenanceToManual(candidate.maintenanceTasks as AppState['maintenanceTasks'])
			: fallback.maintenanceTasks,
		totalBrewsLogged:
			typeof candidate.totalBrewsLogged === 'number' && candidate.totalBrewsLogged >= 0
				? candidate.totalBrewsLogged
				: 0,
		grinder: hydrateGrinderState(candidate.grinder, hydratedMachine.grinderDial),
		onboardingCompleted:
			typeof candidate.onboardingCompleted === 'boolean' ? candidate.onboardingCompleted : true,
		settings: {
			unit: 'ml',
			displayMode: candidate.settings.displayMode === 'ml' ? 'ml' : 'lines',
			themeMode: candidate.settings.themeMode === 'light' ? 'light' : 'dark',
			includeBuffer:
				typeof candidate.settings.includeBuffer === 'boolean'
					? candidate.settings.includeBuffer
					: true,
			milkDensity:
				typeof candidate.settings.milkDensity === 'number' && candidate.settings.milkDensity > 0
					? candidate.settings.milkDensity
					: 1.03
		}
	};

	return { ok: true, state: hydrated };
}

export function loadAppState(): AppState {
	if (typeof window === 'undefined') {
		return createDefaultState();
	}
	try {
		const raw =
			window.localStorage.getItem(STORAGE_KEY) ??
			LEGACY_STORAGE_KEYS.map((k) => window.localStorage.getItem(k)).find((v) => v !== null) ??
			null;
		if (!raw) return createDefaultState();
		const parsed = JSON.parse(raw);
		const validated = validateAppState(parsed);
		if (validated.ok && validated.state) {
			if (!window.localStorage.getItem(STORAGE_KEY)) {
				saveAppState(validated.state);
			}
			return validated.state;
		}
		return createDefaultState();
	} catch {
		return createDefaultState();
	}
}

export function saveAppState(state: AppState): void {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
	} catch {
		// Ignore quota errors in private browsing
	}
}

export function clearAppState(): void {
	if (typeof window === 'undefined') return;
	try {
		window.localStorage.removeItem(STORAGE_KEY);
		for (const key of LEGACY_STORAGE_KEYS) {
			window.localStorage.removeItem(key);
		}
	} catch {
		// Ignore storage access errors in private browsing
	}
}

export function exportStateJson(state: AppState): string {
	return JSON.stringify(state, null, 2);
}

export function parseAndValidateImportJson(rawJson: string): {
	ok: boolean;
	state?: AppState;
	error?: string;
} {
	try {
		const parsed = JSON.parse(rawJson);
		return validateAppState(parsed);
	} catch {
		return { ok: false, error: 'Could not parse JSON file. Check file format and try again.' };
	}
}
