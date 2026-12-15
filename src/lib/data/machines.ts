import type {
	CarafeConfig,
	CarafeId,
	GrinderDialSpec,
	MachineProfile,
	MaintenanceTask,
	MilkSystemType,
	VolumeDisplayMode
} from '$lib/types/domain';

export interface MachinePreset {
	id: string;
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

export const MACHINE_PRESETS: readonly MachinePreset[] = [
	{
		id: 'delonghi-magnifica-duo',
		brand: "De'Longhi",
		name: 'Magnifica Duo',
		shortTag: 'Dual Carafe · 345 ml · 1–7 Dial',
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
		brand: "De'Longhi",
		name: 'Eletta Explore',
		shortTag: 'Dual Carafe · 500 ml · 1–7 Dial',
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
		brand: "De'Longhi",
		name: 'Rivelia (Hot + Cool)',
		shortTag: 'Dual Carafe · 450 ml · 1–7 Dial',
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
		brand: "De'Longhi",
		name: 'Magnifica Evo / Plus',
		shortTag: 'Single Carafe · 280 ml · 1–7 Dial',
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
		brand: 'Philips',
		name: 'LatteGo (2200–5500)',
		shortTag: 'Single Carafe · 260 ml · 1–12 Dial',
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
		notes: 'Tube-free 260 ml LatteGo carafe measured in ml and a 12-step ceramic burr grinder (1 = finest).'
	},
	{
		id: 'milk-tube-universal',
		brand: 'Universal',
		name: 'Milk Tube / Hose System',
		shortTag: 'Intake Straw · Jug or Carton · 1–6 Dial',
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
		notes: 'For Jura, Siemens EQ, Bosch, Melitta, Nivona, or Krups machines that draw milk via a silicone intake tube from a jug or carton.'
	},
	{
		id: 'custom-machine',
		brand: 'Custom',
		name: 'Custom Espresso Machine',
		shortTag: 'Configure Carafe / Tube & Grinder',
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
		notes: 'Tailor the milk system (Dual Carafe, Single Carafe, or Intake Tube), container size, and grinder dial range to any machine.'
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
