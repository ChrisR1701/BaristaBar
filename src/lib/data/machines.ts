import type {
	CarafeConfig,
	CarafeId,
	GrinderDialSpec,
	MachineProfile,
	MaintenanceTask,
	MilkSystemType,
	VolumeDisplayMode
} from '$lib/types/domain';

export type MachineBrandId =
	| 'delonghi'
	| 'philips'
	| 'jura'
	| 'siemens-bosch'
	| 'universal-tube'
	| 'custom';

export interface MachineBrandMeta {
	id: MachineBrandId;
	name: string;
	tagline: string;
	milkBadge: string;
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
	waterTankLiters?: number;
	beanHopperGrams?: number;
	carafes: Record<CarafeId, CarafeConfig>;
	notes: string;
}

export const DEFAULT_MACHINE_PRESET_ID = 'delonghi-magnifica-duo';

export const MACHINE_BRANDS: readonly MachineBrandMeta[] = [
	{
		id: 'delonghi',
		name: "De'Longhi",
		tagline: 'Magnifica · Eletta · Rivelia',
		milkBadge: 'Hot & Cool Carafes'
	},
	{
		id: 'philips',
		name: 'Philips / Saeco',
		tagline: 'LatteGo · GranAroma · Xelsis',
		milkBadge: 'LatteGo & Tube'
	},
	{
		id: 'jura',
		name: 'Jura',
		tagline: 'E8 · S8 · ENA 8 · Z10',
		milkBadge: 'Milk Intake Hose'
	},
	{
		id: 'siemens-bosch',
		name: 'Siemens / Bosch',
		tagline: 'EQ.6 · EQ.700 · EQ.9 · Vero',
		milkBadge: 'Milk Intake Hose'
	},
	{
		id: 'universal-tube',
		name: 'Melitta / Nivona / Krups',
		tagline: 'Caffeo · CafeRomatica · Evidence',
		milkBadge: 'Milk Intake Hose'
	},
	{
		id: 'custom',
		name: 'Other / Custom',
		tagline: 'Any espresso machine',
		milkBadge: 'Configurable'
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
		waterTankLiters: 1.9,
		beanHopperGrams: 250,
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
	},
	{
		id: 'delonghi-eletta-explore',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Eletta Explore',
		shortTag: 'Dual Carafe · 500 ml · 1–7',
		milkSystem: 'dual-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'lines',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		waterTankLiters: 1.8,
		beanHopperGrams: 300,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Hot Carafe',
				lidLabel: 'Black Lid',
				maxMl: 500,
				minMl: 83,
				bufferMl: 15,
				notchesMl: [83, 167, 250, 333, 417]
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'White Lid',
				maxMl: 500,
				minMl: 83,
				bufferMl: 15,
				notchesMl: [83, 167, 250, 333, 417]
			}
		},
		notes: 'High-capacity Dual Hot & Cool carafes (~500 ml each) with To-Go recipes and a 1–7 (13-step) grinder.'
	},
	{
		id: 'delonghi-rivelia',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Rivelia (Hot + Cool)',
		shortTag: 'Dual Carafe · 450 ml · 1–7',
		milkSystem: 'dual-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'lines',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		waterTankLiters: 1.4,
		beanHopperGrams: 250,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Hot Carafe',
				lidLabel: 'Hot Lid',
				maxMl: 450,
				minMl: 75,
				bufferMl: 15,
				notchesMl: [75, 150, 225, 300, 375]
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'Cool Kit',
				maxMl: 450,
				minMl: 75,
				bufferMl: 15,
				notchesMl: [75, 150, 225, 300, 375]
			}
		},
		notes: 'Dual bean-switch machine with 450 ml Hot carafe and optional Cool Upgrade carafe.'
	},
	{
		id: 'delonghi-magnifica-single',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Magnifica Evo / Plus',
		shortTag: 'Single Carafe · 280 ml · 1–7',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'lines',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		waterTankLiters: 1.8,
		beanHopperGrams: 250,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Carafe',
				lidLabel: 'Hot Carafe',
				maxMl: 280,
				minMl: 47,
				bufferMl: 15,
				notchesMl: [47, 93, 140, 187, 233]
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'Unused',
				maxMl: 280,
				minMl: 47,
				bufferMl: 15,
				notchesMl: [47, 93, 140, 187, 233]
			}
		},
		notes: 'Single Hot milk carafe (280 ml) with 1–7 (13-step) steel conical burr grinder.'
	},
	{
		id: 'philips-lattego',
		brandId: 'philips',
		brand: 'Philips',
		name: 'LatteGo (2200–5500)',
		shortTag: 'Single Carafe · 260 ml · 1–12',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 12, step: 1, settlingBrews: 3 },
		waterTankLiters: 1.8,
		beanHopperGrams: 275,
		carafes: {
			hot: {
				id: 'hot',
				name: 'LatteGo Carafe',
				lidLabel: '2-Part Carafe',
				maxMl: 260,
				minMl: 40,
				bufferMl: 10,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'Unused',
				maxMl: 260,
				minMl: 40,
				bufferMl: 10,
				notchesMl: []
			}
		},
		notes: 'Tube-free 260 ml LatteGo carafe measured in ml and a 12-step ceramic burr grinder.'
	},
	{
		id: 'philips-saeco-xelsis',
		brandId: 'philips',
		brand: 'Saeco',
		name: 'Xelsis / GranAroma',
		shortTag: 'Intake Tube · Jug or Carton · 1–12',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 12, step: 1, settlingBrews: 3 },
		waterTankLiters: 1.8,
		beanHopperGrams: 450,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: 'Intake Tube',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: 'Intake Tube',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'External HygieSteam milk hose into jug or carton paired with a 12-step ceramic grinder.'
	},
	{
		id: 'jura-e8-s8',
		brandId: 'jura',
		brand: 'Jura',
		name: 'E8 / S8 / ENA 8',
		shortTag: 'Intake Tube · Jug or Carton · 1–6',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2 },
		waterTankLiters: 1.9,
		beanHopperGrams: 280,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Tube',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Tube',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'Fine Foam HP3 milk hose drawing from a glass container, Cool Control, or carton.'
	},
	{
		id: 'jura-z10',
		brandId: 'jura',
		brand: 'Jura',
		name: 'Z10 / GIGA',
		shortTag: 'Intake Tube · Hot & Cold · 1–6',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2 },
		waterTankLiters: 2.4,
		beanHopperGrams: 280,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Tube',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Tube',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'Hot & Cold Brew milk hose system with P.R.G. grinder and jug or direct-carton draw.'
	},
	{
		id: 'siemens-eq-series',
		brandId: 'siemens-bosch',
		brand: 'Siemens / Bosch',
		name: 'EQ.6 / EQ.700 / Vero',
		shortTag: 'Intake Tube · Jug or Carton · 1–6',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2 },
		waterTankLiters: 1.7,
		beanHopperGrams: 300,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: 'Intake Hose',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: 'Intake Hose',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'autoMilk Clean silicone hose drawing straight from a milk carton or insulated container.'
	},
	{
		id: 'milk-tube-universal',
		brandId: 'universal-tube',
		brand: 'Universal',
		name: 'Milk Tube / Hose System',
		shortTag: 'Intake Tube · Jug or Carton · 1–6',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2 },
		waterTankLiters: 1.9,
		beanHopperGrams: 280,
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: 'Intake Tube',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: 'Intake Tube',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'For Melitta, Nivona, Krups, or any bean-to-cup machine using a silicone milk intake tube.'
	},
	{
		id: 'custom-machine',
		brandId: 'custom',
		brand: 'Custom',
		name: 'Custom Espresso Machine',
		shortTag: 'Carafe or Tube · Custom Dial',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Container',
				lidLabel: 'Custom',
				maxMl: 350,
				minMl: 50,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Cool Container',
				lidLabel: 'Custom',
				maxMl: 350,
				minMl: 50,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'Tailor milk system (Dual Carafe, Single Carafe, or Intake Tube), capacity, and grinder dial.'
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

export function getMachinePreset(presetId: string): MachinePreset {
	return (
		MACHINE_PRESETS.find((p) => p.id === presetId) ??
		MACHINE_PRESETS[0]
	);
}

export function getBrandMeta(brandId: MachineBrandId): MachineBrandMeta {
	return MACHINE_BRANDS.find((b) => b.id === brandId) ?? MACHINE_BRANDS[0];
}

export function getPresetsForBrand(brandId: MachineBrandId): MachinePreset[] {
	return MACHINE_PRESETS.filter((p) => p.brandId === brandId);
}

export function getBrandForPreset(presetId: string): MachineBrandId {
	return getMachinePreset(presetId).brandId;
}

export function createMachineProfileFromPreset(presetId: string): {
	machine: MachineProfile;
	carafes: Record<CarafeId, CarafeConfig>;
	defaultDisplayMode: VolumeDisplayMode;
} {
	const preset = getMachinePreset(presetId);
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
