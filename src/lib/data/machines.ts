import type {
	CarafeConfig,
	CarafeId,
	CustomMachineTemplate,
	DrinkRecipe,
	GrinderDialSpec,
	MachineProfile,
	MaintenanceTask,
	MilkSystemType,
	VolumeDisplayMode
} from '$lib/types/domain';

export type MachineBrandId = 'delonghi' | 'custom';

export interface MachineBrandMeta {
	id: MachineBrandId;
	name: string;
	tagline: string;
	milkBadge: string;
}

export interface MilkSystemGuide {
	mechanism: string;
	cleaning: string;
	tip: string;
}

export interface MachinePreset {
	id: string;
	brandId: MachineBrandId;
	brand: string;
	name: string;
	shortTag: string;
	milkSystem: MilkSystemType;
	directFromCarton: boolean;
	defaultDisplayMode: VolumeDisplayMode;
	grinderDial: GrinderDialSpec;
	grinderNote: string;
	waterTankLiters?: number;
	beanHopperGrams?: number;
	/** Built-in drink IDs officially supported by this machine (custom drinks are always shown). */
	supportedDrinkIds?: readonly string[];
	/** True when the machine supports iced/cold milk drinks (including single-carafe over-ice models). */
	supportsColdMilk: boolean;
	milkGuide: MilkSystemGuide;
	carafes: Record<CarafeId, CarafeConfig>;
	notes: string;
	isCustomTemplate?: boolean;
}

export const DEFAULT_MACHINE_PRESET_ID = 'delonghi-magnifica-duo';

export const MACHINE_BRANDS: readonly MachineBrandMeta[] = [
	{
		id: 'delonghi',
		name: "De'Longhi",
		tagline: 'Magnifica Duo · Calibrated',
		milkBadge: 'Hot & Cool Carafes'
	},
	{
		id: 'custom',
		name: 'My Custom Machines',
		tagline: 'Build & share your own template',
		milkBadge: 'Template Creator'
	}
];

export const MACHINE_PRESETS: readonly MachinePreset[] = [
	{
		id: 'delonghi-magnifica-duo',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Magnifica Duo',
		shortTag: 'Dual Carafe · 345 ml · 1–7',
		milkSystem: 'dual-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'lines',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		grinderNote: '13-step (1–7) steel conical burr grinder',
		waterTankLiters: 1.9,
		beanHopperGrams: 250,
		supportedDrinkIds: [
			'cappuccino',
			'latte-macchiato',
			'flat-white',
			'caffelatte',
			'hot-milk',
			'iced-cappuccino',
			'iced-latte-macchiato',
			'iced-flat-white',
			'iced-caffelatte',
			'cold-milk'
		],
		supportsColdMilk: true,
		milkGuide: {
			mechanism:
				'Dual 345 ml LatteCrema Hot (black lid) & Cool (white lid) carafes with numbered 1–5 + MAX lines and a 3-level foam dial.',
			cleaning: 'Turn lid dial to CLEAN after pouring; disassemble & wash every 1–2 days.',
			tip: 'Use fridge-cold 5°C milk; skimmed (<0.5%) or Barista plant milk foams best in the Cool carafe.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Hot Carafe',
				lidLabel: 'Black Lid',
				maxMl: 345,
				minMl: 58,
				bufferMl: 15,
				notchesMl: [58, 115, 173, 230, 288]
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'White Lid',
				maxMl: 345,
				minMl: 58,
				bufferMl: 15,
				notchesMl: [58, 115, 173, 230, 288]
			}
		},
		notes: 'Dual Hot & Cool carafes (345 ml each) with 1–5 + MAX markings and a 1–7 (13-step) conical burr grinder.'
	}
];

export const MILK_SYSTEM_LABELS: Record<MilkSystemType, { title: string; subtitle: string }> = {
	'dual-carafe': {
		title: 'Dual Carafe (Hot & Cool)',
		subtitle: 'Two separate detachable milk jugs for hot and iced drinks'
	},
	'single-carafe': {
		title: 'Single Carafe',
		subtitle: 'One detachable milk carafe attached to the machine'
	},
	'intake-tube': {
		title: 'Intake Tube / Milk Hose',
		subtitle: 'Siphons directly from a milk jug, pitcher, or carton'
	}
};

/**
 * Generates evenly spaced numbered carafe lines (1..lineCount) below MAX.
 */
export function buildEvenNotches(maxMl: number, lineCount: number): number[] {
	const safeMax = Math.max(100, Math.round(maxMl));
	const count = Math.max(0, Math.min(8, Math.round(lineCount)));
	if (count === 0) return [];
	const step = safeMax / (count + 1);
	return Array.from({ length: count }, (_, idx) => Math.round(step * (idx + 1)));
}

/**
 * Converts a user-created CustomMachineTemplate into a MachinePreset for unified UI & store use.
 */
export function templateToMachinePreset(tpl: CustomMachineTemplate): MachinePreset {
	const milkLabel =
		tpl.milkSystem === 'dual-carafe'
			? 'Dual Carafe'
			: tpl.milkSystem === 'single-carafe'
				? 'Single Carafe'
				: 'Intake Tube';
	const capacityTag =
		tpl.milkSystem === 'intake-tube' && tpl.directFromCarton
			? 'Jug or Carton'
			: tpl.milkSystem === 'dual-carafe' && tpl.hotCarafe.maxMl !== tpl.coolCarafe.maxMl
				? `${tpl.hotCarafe.maxMl}/${tpl.coolCarafe.maxMl} ml`
				: `${tpl.hotCarafe.maxMl} ml`;
	const dialTag = tpl.grinderDial.electronic
		? 'Auto Grinder'
		: `${tpl.grinderDial.min}–${tpl.grinderDial.max}`;

	const defaultMechanism =
		tpl.milkSystem === 'dual-carafe'
			? `Dual detachable carafes (${tpl.hotCarafe.maxMl} ml Hot & ${tpl.coolCarafe.maxMl} ml Cool)${
					tpl.hotCarafe.notchesMl.length > 0
						? ` with ${tpl.hotCarafe.notchesMl.length} numbered carafe markings.`
						: ' measured in ml.'
				}`
			: tpl.milkSystem === 'single-carafe'
				? `Single detachable ${tpl.hotCarafe.maxMl} ml milk carafe${
						tpl.supportsColdMilk ? ' supporting both hot and iced milk drinks.' : '.'
					}`
				: `Silicone milk intake hose siphoning from a ${tpl.hotCarafe.maxMl} ml jug${
						tpl.directFromCarton ? ' or directly from a milk carton.' : '.'
					}`;

	const defaultCleaning =
		tpl.milkSystem === 'intake-tube'
			? 'Run a milk-system rinse / steam flush after pouring and clean the hose daily.'
			: 'Run the carafe rinse cycle after pouring and wash thoroughly every 1–2 days.';

	return {
		id: tpl.id,
		brandId: 'custom',
		brand: tpl.brand.trim() || 'Custom',
		name: tpl.name.trim() || 'My Espresso Machine',
		shortTag: `${milkLabel} · ${capacityTag} · ${dialTag}`,
		milkSystem: tpl.milkSystem,
		directFromCarton: tpl.milkSystem === 'intake-tube' ? tpl.directFromCarton : false,
		defaultDisplayMode:
			tpl.milkSystem !== 'intake-tube' && tpl.hotCarafe.notchesMl.length > 0
				? tpl.defaultDisplayMode
				: 'ml',
		grinderDial: { ...tpl.grinderDial },
		grinderNote: tpl.grinderDial.electronic
			? 'Electronic auto-adjusting grinder'
			: `${tpl.grinderDial.min}–${tpl.grinderDial.max} (${tpl.grinderDial.step === 0.5 ? 'half-step' : 'whole-step'}) grinder`,
		waterTankLiters: tpl.waterTankLiters,
		beanHopperGrams: tpl.beanHopperGrams,
		supportedDrinkIds: tpl.supportedDrinkIds.length > 0 ? [...tpl.supportedDrinkIds] : undefined,
		supportsColdMilk: tpl.supportsColdMilk,
		milkGuide: {
			mechanism: tpl.milkNotes?.trim() || defaultMechanism,
			cleaning: defaultCleaning,
			tip: 'Custom machine template — edit or export/share anytime in Settings.'
		},
		carafes: {
			hot: { ...tpl.hotCarafe, id: 'hot', notchesMl: [...tpl.hotCarafe.notchesMl] },
			cool: { ...tpl.coolCarafe, id: 'cool', notchesMl: [...tpl.coolCarafe.notchesMl] }
		},
		notes: tpl.milkNotes?.trim() || defaultMechanism,
		isCustomTemplate: true
	};
}

export function getAllMachinePresets(
	customTemplates: readonly CustomMachineTemplate[] = []
): MachinePreset[] {
	return [...MACHINE_PRESETS, ...customTemplates.map(templateToMachinePreset)];
}

export function getMachinePreset(
	presetId: string,
	customTemplates: readonly CustomMachineTemplate[] = []
): MachinePreset {
	const all = getAllMachinePresets(customTemplates);
	return all.find((p) => p.id === presetId) ?? MACHINE_PRESETS[0];
}

export function getBrandMeta(brandId: MachineBrandId): MachineBrandMeta {
	return MACHINE_BRANDS.find((b) => b.id === brandId) ?? MACHINE_BRANDS[0];
}

export function getPresetsForBrand(
	brandId: MachineBrandId,
	customTemplates: readonly CustomMachineTemplate[] = []
): MachinePreset[] {
	return getAllMachinePresets(customTemplates).filter((p) => p.brandId === brandId);
}

export function getBrandForPreset(
	presetId: string,
	customTemplates: readonly CustomMachineTemplate[] = []
): MachineBrandId {
	if (presetId === DEFAULT_MACHINE_PRESET_ID) return 'delonghi';
	if (customTemplates.some((t) => t.id === presetId) || presetId.startsWith('tpl-') || presetId === 'custom-machine') {
		return 'custom';
	}
	return getMachinePreset(presetId, customTemplates).brandId;
}

/**
 * Determines whether a drink should be visible for a given preset or custom template.
 * Custom drinks are always supported.
 */
export function isDrinkSupportedByPreset(
	drink: DrinkRecipe,
	presetId: string,
	customTemplates: readonly CustomMachineTemplate[] = [],
	fallbackMilkSystem?: MilkSystemType
): boolean {
	if (drink.isCustom) return true;
	const found = getAllMachinePresets(customTemplates).find((p) => p.id === presetId);
	if (!found) {
		const sys = fallbackMilkSystem ?? 'single-carafe';
		if (drink.id === 'mylatte') return false;
		return sys !== 'single-carafe' || drink.carafe === 'hot';
	}
	if (found.supportedDrinkIds && found.supportedDrinkIds.length > 0) {
		return found.supportedDrinkIds.includes(drink.id);
	}
	if (drink.id === 'mylatte') return false;
	return found.milkSystem !== 'single-carafe' || found.supportsColdMilk || drink.carafe === 'hot';
}

/**
 * Determines whether a drink is supported by the user's active MachineProfile.
 * Respects custom templates and manual milk-system overrides in Settings.
 */
export function isDrinkSupportedByMachine(
	drink: DrinkRecipe,
	machine: MachineProfile,
	customTemplates: readonly CustomMachineTemplate[] = []
): boolean {
	if (drink.isCustom) return true;
	const found = getAllMachinePresets(customTemplates).find((p) => p.id === machine.presetId);
	if (!found) {
		if (drink.id === 'mylatte') return false;
		return machine.milkSystem !== 'single-carafe' || drink.carafe === 'hot';
	}
	// If the user manually changed the milk system in Fine-Tune Specs, follow their chosen system
	if (machine.milkSystem !== found.milkSystem) {
		if (drink.id === 'mylatte') return false;
		return machine.milkSystem !== 'single-carafe' || drink.carafe === 'hot';
	}
	if (found.supportedDrinkIds && found.supportedDrinkIds.length > 0) {
		return found.supportedDrinkIds.includes(drink.id);
	}
	if (drink.id === 'mylatte') return false;
	return machine.milkSystem !== 'single-carafe' || found.supportsColdMilk || drink.carafe === 'hot';
}

export function createMachineProfileFromPreset(
	presetId: string,
	customTemplates: readonly CustomMachineTemplate[] = []
): {
	machine: MachineProfile;
	carafes: Record<CarafeId, CarafeConfig>;
	defaultDisplayMode: VolumeDisplayMode;
} {
	const preset = getMachinePreset(presetId, customTemplates);
	return {
		machine: {
			id: `machine-${preset.id}`,
			presetId: preset.id,
			brand: preset.brand,
			name: preset.name,
			milkSystem: preset.milkSystem,
			directFromCarton: preset.directFromCarton,
			grinderDial: { ...preset.grinderDial },
			waterTankLiters: preset.waterTankLiters,
			beanHopperGrams: preset.beanHopperGrams,
			notes: preset.notes
		},
		carafes: {
			hot: { ...preset.carafes.hot, notchesMl: [...preset.carafes.hot.notchesMl] },
			cool: { ...preset.carafes.cool, notchesMl: [...preset.carafes.cool.notchesMl] }
		},
		defaultDisplayMode: preset.defaultDisplayMode
	};
}

/**
 * Exports a single CustomMachineTemplate as shareable JSON.
 */
export function exportMachineTemplateJson(template: CustomMachineTemplate): string {
	return JSON.stringify(
		{
			baristaPilotTemplateVersion: 1,
			template
		},
		null,
		2
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Validates and hydrates a CustomMachineTemplate from raw JSON (either wrapped or direct).
 */
export function parseMachineTemplateJson(rawJson: string): {
	ok: boolean;
	template?: CustomMachineTemplate;
	error?: string;
} {
	let parsed: unknown;
	try {
		parsed = JSON.parse(rawJson);
	} catch {
		return { ok: false, error: 'File is not valid JSON.' };
	}

	const candidate =
		isRecord(parsed) && isRecord(parsed.template) ? parsed.template : parsed;

	const hydrated = hydrateCustomMachineTemplate(candidate);
	if (!hydrated) {
		return {
			ok: false,
			error: 'Invalid machine template file. Expected brand, name, milkSystem, and carafe capacities.'
		};
	}

	return { ok: true, template: hydrated };
}

export function hydrateCustomMachineTemplate(raw: unknown): CustomMachineTemplate | null {
	if (!isRecord(raw)) return null;
	if (typeof raw.name !== 'string' || !raw.name.trim()) return null;

	const validSystems = new Set<MilkSystemType>(['dual-carafe', 'single-carafe', 'intake-tube']);
	const milkSystem: MilkSystemType = validSystems.has(raw.milkSystem as MilkSystemType)
		? (raw.milkSystem as MilkSystemType)
		: 'single-carafe';

	const parseCarafe = (
		c: unknown,
		id: CarafeId,
		fallbackName: string,
		fallbackLid: string
	): CarafeConfig => {
		const rec = isRecord(c) ? c : {};
		const maxMl =
			typeof rec.maxMl === 'number' && Number.isFinite(rec.maxMl)
				? Math.max(80, Math.min(2000, Math.round(rec.maxMl)))
				: 350;
		const minMl =
			typeof rec.minMl === 'number' && Number.isFinite(rec.minMl)
				? Math.max(0, Math.min(maxMl - 10, Math.round(rec.minMl)))
				: Math.min(50, Math.round(maxMl * 0.15));
		const bufferMl =
			typeof rec.bufferMl === 'number' && Number.isFinite(rec.bufferMl)
				? Math.max(0, Math.min(100, Math.round(rec.bufferMl)))
				: 15;
		const notchesMl = Array.isArray(rec.notchesMl)
			? rec.notchesMl
					.filter((n): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0 && n < maxMl)
					.map((n) => Math.round(n))
					.sort((a, b) => a - b)
			: [];
		return {
			id,
			name: typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : fallbackName,
			lidLabel: typeof rec.lidLabel === 'string' && rec.lidLabel.trim() ? rec.lidLabel.trim() : fallbackLid,
			maxMl,
			minMl,
			bufferMl,
			notchesMl
		};
	};

	const hotCarafe = parseCarafe(
		raw.hotCarafe,
		'hot',
		milkSystem === 'intake-tube' ? 'Milk Jug / Tube' : 'Hot Carafe',
		milkSystem === 'intake-tube' ? 'Intake Tube' : 'Main'
	);
	const coolCarafe = parseCarafe(
		raw.coolCarafe ?? raw.hotCarafe,
		'cool',
		milkSystem === 'dual-carafe' ? 'Cool Carafe' : hotCarafe.name,
		milkSystem === 'dual-carafe' ? 'Cool Lid' : 'Unused'
	);

	const rawDial = isRecord(raw.grinderDial) ? raw.grinderDial : {};
	const min =
		typeof rawDial.min === 'number' && Number.isFinite(rawDial.min) && rawDial.min >= 0
			? Math.round(rawDial.min)
			: 1;
	const rawMax =
		typeof rawDial.max === 'number' && Number.isFinite(rawDial.max) ? Math.round(rawDial.max) : 7;
	const max = Math.max(min + 1, Math.min(30, rawMax));
	const step: 0.5 | 1 = rawDial.step === 1 ? 1 : 0.5;
	const settlingBrews =
		typeof rawDial.settlingBrews === 'number' && Number.isFinite(rawDial.settlingBrews)
			? Math.min(5, Math.max(1, Math.round(rawDial.settlingBrews)))
			: 3;
	const electronic = typeof rawDial.electronic === 'boolean' && rawDial.electronic ? true : undefined;

	const supportsColdMilk =
		typeof raw.supportsColdMilk === 'boolean'
			? raw.supportsColdMilk
			: milkSystem === 'dual-carafe';

	const supportedDrinkIds = Array.isArray(raw.supportedDrinkIds)
		? raw.supportedDrinkIds.filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
		: [];

	const nowIso = new Date().toISOString();
	return {
		id:
			typeof raw.id === 'string' && raw.id.trim()
				? raw.id.trim()
				: `tpl-${Math.random().toString(36).slice(2, 10)}`,
		brand: typeof raw.brand === 'string' && raw.brand.trim() ? raw.brand.trim() : 'Custom',
		name: raw.name.trim(),
		milkSystem,
		directFromCarton:
			milkSystem === 'intake-tube' && typeof raw.directFromCarton === 'boolean'
				? raw.directFromCarton
				: milkSystem === 'intake-tube',
		defaultDisplayMode:
			raw.defaultDisplayMode === 'lines' && milkSystem !== 'intake-tube' && hotCarafe.notchesMl.length > 0
				? 'lines'
				: 'ml',
		grinderDial: electronic ? { min, max, step, settlingBrews, electronic } : { min, max, step, settlingBrews },
		waterTankLiters:
			typeof raw.waterTankLiters === 'number' && raw.waterTankLiters > 0
				? raw.waterTankLiters
				: undefined,
		beanHopperGrams:
			typeof raw.beanHopperGrams === 'number' && raw.beanHopperGrams > 0
				? raw.beanHopperGrams
				: undefined,
		hotCarafe,
		coolCarafe,
		supportedDrinkIds,
		supportsColdMilk,
		milkNotes: typeof raw.milkNotes === 'string' ? raw.milkNotes.trim() : undefined,
		createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
		updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso
	};
}

/**
 * Adapts default milk-care maintenance tasks to match the active milk system
 * without touching non-milk tasks (drip tray, brew unit, filter, descale).
 */
export function adaptMaintenanceTasksForMilkSystem(
	tasks: MaintenanceTask[],
	milkSystem: MilkSystemType,
	nowIso = new Date().toISOString()
): MaintenanceTask[] {
	const nonMilk = tasks.filter((t) => t.category !== 'hot-carafe' && t.category !== 'cool-carafe');

	if (milkSystem === 'dual-carafe') {
		const existingHot = tasks.find((t) => t.category === 'hot-carafe');
		const existingCool = tasks.find((t) => t.category === 'cool-carafe');
		const coolTask: MaintenanceTask = existingCool ?? {
			id: 'cool-carafe-clean',
			name: 'Cool Carafe Thorough Clean',
			category: 'cool-carafe',
			intervalDays: 1,
			intervalBrews: 4,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: 'Max 1 day fridge storage (never >30 min out). Run CLEAN cycle after use; disassemble & wash thoroughly.'
		};
		const hotTask: MaintenanceTask = existingHot ?? {
			id: 'hot-carafe-clean',
			name: 'Hot Carafe Thorough Clean',
			category: 'hot-carafe',
			intervalDays: 2,
			intervalBrews: 6,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: 'Max 2 days fridge storage (never >30 min out). Run CLEAN cycle after use; disassemble lid, spout & intake tube.'
		};
		return [coolTask, hotTask, ...nonMilk];
	}

	if (milkSystem === 'single-carafe') {
		const existingHot = tasks.find((t) => t.category === 'hot-carafe');
		const carafeTask: MaintenanceTask = {
			id: 'hot-carafe-clean',
			name: 'Milk Carafe Thorough Clean',
			category: 'hot-carafe',
			intervalDays: existingHot?.intervalDays ?? 2,
			intervalBrews: existingHot?.intervalBrews ?? 6,
			brewsSinceLast: existingHot?.brewsSinceLast ?? 0,
			lastCompletedAt: existingHot?.lastCompletedAt ?? nowIso,
			notes: 'Run auto-rinse after milk pours and disassemble/wash the carafe every 1–2 days (never leave milk out >30 min).'
		};
		return [carafeTask, ...nonMilk];
	}

	// intake-tube
	const existingTube = tasks.find((t) => t.category === 'hot-carafe');
	const tubeTask: MaintenanceTask = {
		id: 'hot-carafe-clean',
		name: 'Milk Tube & Frother System Clean',
		category: 'hot-carafe',
		intervalDays: existingTube?.intervalDays ?? 1,
		intervalBrews: existingTube?.intervalBrews ?? 6,
		brewsSinceLast: existingTube?.brewsSinceLast ?? 0,
		lastCompletedAt: existingTube?.lastCompletedAt ?? nowIso,
		notes: 'Flush the silicone intake hose and frother head daily with warm water or milk-system cleaner to prevent residue buildup.'
	};
	return [tubeTask, ...nonMilk];
}
