import {
	createMachineProfileFromPreset,
	DEFAULT_MACHINE_PRESET_ID
} from '$lib/data/machines';
import type {
	AppState,
	CarafeConfig,
	CarafeId,
	DrinkRecipe,
	DrinkSize,
	MaintenanceTask,
	SizeMeasurement,
	UserProfile
} from '$lib/types/domain';

function estSizes(s: number, m: number, l: number, xl: number): Record<DrinkSize, SizeMeasurement> {
	return {
		S: { ml: s, calibrated: false, calibrationCount: 0 },
		M: { ml: m, calibrated: false, calibrationCount: 0 },
		L: { ml: l, calibrated: false, calibrationCount: 0 },
		XL: { ml: xl, calibrated: false, calibrationCount: 0 }
	};
}

export function createDefaultCarafes(): Record<CarafeId, CarafeConfig> {
	return {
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
	};
}

export function createDefaultDrinks(): DrinkRecipe[] {
	return [
		{
			id: 'cappuccino',
			name: 'Cappuccino',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: {
				S: { ml: 65, calibrated: false, calibrationCount: 0 },
				M: { ml: 86, calibrated: false, calibrationCount: 0 },
				L: { ml: 108, calibrated: false, calibrationCount: 0 },
				XL: { ml: 130, calibrated: true, calibrationCount: 1 }
			},
			frothLevel: 'dense',
			aromaLevel: 3,
			recommendedMugMl: 240,
			notes: 'Classic cappuccino. Dial at MAX (thick froth). Use fridge-cold ~5°C milk.',
			isCustom: false
		},
		{
			id: 'latte-macchiato',
			name: 'Latte Macchiato',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: {
				S: { ml: 115, calibrated: false, calibrationCount: 0 },
				M: { ml: 144, calibrated: false, calibrationCount: 0 },
				L: { ml: 173, calibrated: true, calibrationCount: 1 },
				XL: { ml: 230, calibrated: true, calibrationCount: 1 }
			},
			frothLevel: 'creamy',
			aromaLevel: 3,
			recommendedMugMl: 350,
			notes: 'More Hot Drinks menu. Dial at MED (creamy froth). Milk dispenses first, then layered espresso.',
			isCustom: false
		},
		{
			id: 'flat-white',
			name: 'Flat White',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: {
				S: { ml: 95, calibrated: false, calibrationCount: 0 },
				M: { ml: 130, calibrated: false, calibrationCount: 0 },
				L: { ml: 160, calibrated: false, calibrationCount: 0 },
				XL: { ml: 187, calibrated: true, calibrationCount: 1 }
			},
			frothLevel: 'creamy',
			aromaLevel: 4,
			recommendedMugMl: 220,
			notes: 'More Hot Drinks menu. Official manual recommends dial at MED (creamy froth) over rich espresso.',
			isCustom: false
		},
		{
			id: 'caffelatte',
			name: 'Caffelatte',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: estSizes(130, 170, 210, 250),
			frothLevel: 'light',
			aromaLevel: 2,
			recommendedMugMl: 320,
			notes: 'More Hot Drinks menu. Dial at MIN (light foam) for a smooth, milk-forward cup.',
			isCustom: false
		},
		{
			id: 'cappuccino-mix',
			name: 'Cappuccino Mix',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: estSizes(85, 115, 145, 180),
			frothLevel: 'creamy',
			aromaLevel: 3,
			recommendedMugMl: 240,
			notes: 'Espresso brews first, then creamy hot milk mixes through (De’Longhi Magnifica Plus, Eletta Explore & Rivelia).',
			isCustom: false
		},
		{
			id: 'cortado',
			name: 'Cortado',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: estSizes(45, 60, 75, 90),
			frothLevel: 'creamy',
			aromaLevel: 4,
			recommendedMugMl: 140,
			notes: 'Short, balanced espresso cut with warm creamy milk (approx. 1:1 ratio).',
			isCustom: false
		},
		{
			id: 'espresso-macchiato',
			name: 'Espresso Macchiato',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: estSizes(25, 35, 45, 60),
			frothLevel: 'dense',
			aromaLevel: 4,
			recommendedMugMl: 100,
			notes: 'Rich espresso topped with a small spoonful of dense hot milk foam.',
			isCustom: false
		},
		{
			id: 'mylatte',
			name: 'MyLatte',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: estSizes(100, 140, 180, 210),
			frothLevel: 'creamy',
			aromaLevel: 3,
			recommendedMugMl: 300,
			notes: 'De’Longhi Magnifica Evo zero-waste mode: steams and dispenses ALL milk poured into the 220 ml carafe.',
			isCustom: false
		},
		{
			id: 'hot-milk',
			name: 'Hot Milk',
			carafe: 'hot',
			defaultSize: 'M',
			sizes: estSizes(100, 150, 200, 250),
			frothLevel: 'dense',
			aromaLevel: 1,
			recommendedMugMl: 280,
			notes: 'More Hot Drinks menu. Set dial to MAX for frothed hot milk, or MIN for flat un-frothed hot milk.',
			isCustom: false
		},
		{
			id: 'iced-cappuccino',
			name: 'Iced Cappuccino',
			carafe: 'cool',
			defaultSize: 'M',
			sizes: estSizes(85, 115, 145, 180),
			frothLevel: 'dense',
			aromaLevel: 4,
			iceGrams: 80,
			recommendedMugMl: 350,
			notes: 'Direct button (Ice / Extra Ice). White-lid Cool carafe at MAX with 5°C skimmed (<0.5%) or Barista plant milk.',
			isCustom: false
		},
		{
			id: 'iced-latte-macchiato',
			name: 'Iced Latte Macchiato',
			carafe: 'cool',
			defaultSize: 'M',
			sizes: estSizes(125, 165, 205, 240),
			frothLevel: 'creamy',
			aromaLevel: 3,
			iceGrams: 100,
			recommendedMugMl: 400,
			notes: 'Direct button (Ice / Extra Ice). White-lid Cool carafe at MED with 5°C skimmed (<0.5%) or Barista plant milk.',
			isCustom: false
		},
		{
			id: 'iced-flat-white',
			name: 'Iced Flat White',
			carafe: 'cool',
			defaultSize: 'M',
			sizes: estSizes(90, 120, 150, 185),
			frothLevel: 'creamy',
			aromaLevel: 4,
			iceGrams: 75,
			recommendedMugMl: 300,
			notes: 'More Cold Drinks menu (Ice / Extra Ice). Official manual recommends dial at MED (creamy cold froth).',
			isCustom: false
		},
		{
			id: 'iced-caffelatte',
			name: 'Iced Caffelatte',
			carafe: 'cool',
			defaultSize: 'M',
			sizes: estSizes(120, 160, 200, 240),
			frothLevel: 'light',
			aromaLevel: 2,
			iceGrams: 90,
			recommendedMugMl: 360,
			notes: 'More Cold Drinks menu (Ice / Extra Ice). Dial at MIN (light cold froth) over ice.',
			isCustom: false
		},
		{
			id: 'cold-milk',
			name: 'Cold Milk',
			carafe: 'cool',
			defaultSize: 'M',
			sizes: estSizes(90, 140, 185, 230),
			frothLevel: 'dense',
			aromaLevel: 1,
			iceGrams: 60,
			recommendedMugMl: 300,
			notes: 'More Cold Drinks menu. Dial at MAX for thick cold foam (skimmed <0.5% dairy or Barista oat/soy/almond).',
			isCustom: false
		}
	];
}

export function createDefaultProfiles(): UserProfile[] {
	return [
		{
			id: 'default-barista',
			name: 'Home Barista',
			avatarEmoji: 'user',
			favorites: [
				{ drinkId: 'cappuccino', size: 'M' },
				{ drinkId: 'flat-white', size: 'M' },
				{ drinkId: 'iced-latte-macchiato', size: 'M' }
			],
			sizeOverrides: {}
		}
	];
}

export function createDefaultMaintenanceTasks(nowIso = new Date().toISOString()): MaintenanceTask[] {
	return [
		{
			id: 'cool-carafe-clean',
			name: 'Cool Carafe Thorough Clean',
			category: 'cool-carafe',
			intervalDays: 1,
			intervalBrews: 4,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: 'Manual limit: max 1 day fridge storage (never >30 min out). Run CLEAN cycle after use; disassemble & dishwasher 50°C Eco (lid upright in top rack) or soak 30 min in 40–50°C soapy water.'
		},
		{
			id: 'hot-carafe-clean',
			name: 'Hot Carafe Thorough Clean',
			category: 'hot-carafe',
			intervalDays: 2,
			intervalBrews: 6,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: 'Manual limit: max 2 days fridge storage (never >30 min out). Run CLEAN cycle after use; disassemble lid, milk spout extension & intake tube for 50°C Eco dishwasher or 30 min warm soapy soak.'
		},
		{
			id: 'drip-tray-grounds',
			name: 'Grounds Container & Drip Tray Empty',
			category: 'drip-tray',
			intervalDays: 3,
			intervalBrews: 14,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: 'Manual requires emptying within 72h (3 days) to prevent mould. Always empty grounds container whenever the drip tray is removed. Only the metal grille is dishwasher-safe.'
		},
		{
			id: 'brew-group-rinse',
			name: 'Machine Deep Clean & Brew Unit Rinse',
			category: 'brew-group',
			intervalDays: 30,
			intervalBrews: 60,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: '~10 min guided cycle with a cleaning tablet in the pre-ground funnel, then rinse the brewing unit under running water ONLY (no detergent, NOT dishwasher-safe).'
		},
		{
			id: 'water-tank-clean',
			name: 'Water Tank & Pre-Ground Funnel Clean',
			category: 'water-tank',
			intervalDays: 30,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: 'Clean monthly (or wash tank if unused >3 days). Use a damp cloth and mild detergent, rinse well, and check the pre-ground funnel is clear.'
		},
		{
			id: 'water-filter',
			name: 'Water Softener Filter Replacement',
			category: 'filter',
			intervalDays: 60,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: 'Replace water softener filter every 2 months (60 days) of normal use, or after 3 weeks (21 days) if the machine is left unused.'
		},
		{
			id: 'descale-cycle',
			name: 'Descaling Cycle',
			category: 'descale',
			intervalDays: 90,
			intervalBrews: 200,
			brewsSinceLast: 0,
			lastCompletedAt: nowIso,
			notes: '~25 min guided cycle when prompted. Add 100 ml descaling solution to Level A + 1 L water to Level B, and place a 2 L container under spouts.'
		}
	];
}

export function createDefaultGrinderState(nowIso = new Date().toISOString()): AppState['grinder'] {
	return {
		beans: [
			{
				id: 'default-house-beans',
				name: 'House Espresso Beans',
				roaster: '',
				roastLevel: 'medium',
				grinderSetting: 3.5,
				aromaLevel: 3,
				settlingBrewsRemaining: 0,
				dialedIn: false,
				notes: 'Default starting point for medium espresso beans. Pull a shot and diagnose to dial in.',
				updatedAt: nowIso
			}
		],
		activeBeanId: 'default-house-beans',
		shotLog: []
	};
}

export function createDefaultState(nowIso = new Date().toISOString()): AppState {
	const profiles = createDefaultProfiles();
	const defaultPreset = createMachineProfileFromPreset(DEFAULT_MACHINE_PRESET_ID);
	return {
		schemaVersion: 1,
		machine: defaultPreset.machine,
		machineTemplates: [],
		carafes: defaultPreset.carafes,
		drinks: createDefaultDrinks(),
		profiles,
		activeProfileId: profiles[0].id,
		queue: [],
		calibrationLog: [],
		maintenanceTasks: createDefaultMaintenanceTasks(nowIso),
		totalBrewsLogged: 0,
		grinder: createDefaultGrinderState(nowIso),
		onboardingCompleted: false,
		settings: {
			unit: 'ml',
			displayMode: defaultPreset.defaultDisplayMode,
			themeMode: 'dark',
			includeBuffer: true,
			milkDensity: 1.03
		}
	};
}
