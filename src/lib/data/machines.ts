import type {
	CarafeConfig,
	CarafeId,
	DrinkRecipe,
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
	/** Built-in drink IDs officially supported by this machine (custom drinks are always shown). Omit for unrestricted/custom machines. */
	supportedDrinkIds?: readonly string[];
	/** True when the machine supports iced/cold milk drinks (including single-carafe over-ice models like Philips 5500). */
	supportsColdMilk: boolean;
	milkGuide: MilkSystemGuide;
	carafes: Record<CarafeId, CarafeConfig>;
	notes: string;
}

export const DEFAULT_MACHINE_PRESET_ID = 'delonghi-magnifica-duo';

/** Legacy preset IDs mapped cleanly to current presets for backwards compatibility */
const LEGACY_PRESET_ALIASES: Record<string, string> = {
	'delonghi-magnifica-single': 'delonghi-magnifica-plus'
};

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
		milkBadge: 'HP3 Milk Hose'
	},
	{
		id: 'siemens-bosch',
		name: 'Siemens / Bosch',
		tagline: 'EQ.6 · EQ.700 · Vero',
		milkBadge: 'Hose & Integral'
	},
	{
		id: 'universal-tube',
		name: 'Melitta / Nivona / Krups',
		tagline: 'Barista TS · CafeRomatica · Evidence',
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
		grinderNote: '13-step (1–7) steel conical burr + Bean Adapt',
		waterTankLiters: 1.8,
		beanHopperGrams: 300,
		supportedDrinkIds: [
			'cappuccino',
			'cappuccino-mix',
			'latte-macchiato',
			'flat-white',
			'caffelatte',
			'cortado',
			'espresso-macchiato',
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
				'High-capacity ~500 ml LatteCrema Hot (DLSC029) & Cool (DLSC030) carafes plus Cold Extraction & To-Go mug mode.',
			cleaning: 'Run automatic CLEAN rinse via the lid dial after use; dishwasher-safe parts.',
			tip: 'Serves 50+ hot, iced, and Cold Brew drinks including Cortado, Espresso Macchiato, and Cappuccino Mix.'
		},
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
		notes: 'High-capacity Dual Hot & Cool carafes (~500 ml each) with Cold Brew, To-Go recipes, and a 1–7 grinder.'
	},
	{
		id: 'delonghi-magnifica-plus',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Magnifica Plus',
		shortTag: 'Single Carafe · 345 ml · 18 Drinks',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'lines',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		grinderNote: '13-step (1–7) steel conical burr grinder',
		waterTankLiters: 1.9,
		beanHopperGrams: 250,
		supportedDrinkIds: [
			'cappuccino',
			'cappuccino-mix',
			'latte-macchiato',
			'flat-white',
			'caffelatte',
			'cortado',
			'espresso-macchiato',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'Large 345 ml LatteCrema Hot carafe (DLSC033) with 3-level foam dial (Dense / Creamy / Light) and numbered markings.',
			cleaning: 'One-touch automatic CLEAN cycle on the lid dial; store unused milk in the fridge.',
			tip: '18 one-touch drinks including Cortado, Espresso Macchiato, Flat White, and Cappuccino Mix (hot milk only).'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Carafe',
				lidLabel: 'LatteCrema Hot',
				maxMl: 345,
				minMl: 58,
				bufferMl: 15,
				notchesMl: [58, 115, 173, 230, 288]
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'Unused',
				maxMl: 345,
				minMl: 58,
				bufferMl: 15,
				notchesMl: [58, 115, 173, 230, 288]
			}
		},
		notes: 'Single 345 ml LatteCrema Hot carafe with 3-level foam dial, 18 recipes, and a 1–7 steel burr grinder.'
	},
	{
		id: 'delonghi-magnifica-evo',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Magnifica Evo',
		shortTag: 'Single Carafe · 220 ml · MyLatte',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		grinderNote: '13-step (1–7) steel conical burr grinder',
		waterTankLiters: 1.8,
		beanHopperGrams: 250,
		supportedDrinkIds: ['cappuccino', 'latte-macchiato', 'mylatte', 'hot-milk'],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'Compact 220 ml LatteCrema Hot carafe with automatic fixed foam texture (no foam dial) and zero-waste MyLatte mode.',
			cleaning: 'Auto-clean rinse cycle after milk pours; dishwasher-safe carafe and lid.',
			tip: 'MyLatte steams and uses ALL milk poured into the 220 ml carafe so you never waste leftover milk.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'LatteCrema Carafe',
				lidLabel: '220 ml Hot',
				maxMl: 220,
				minMl: 45,
				bufferMl: 10,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'Unused',
				maxMl: 220,
				minMl: 45,
				bufferMl: 10,
				notchesMl: []
			}
		},
		notes: 'Compact 220 ml single LatteCrema Hot carafe with zero-waste MyLatte function and a 1–7 grinder.'
	},
	{
		id: 'delonghi-rivelia-hot',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Rivelia (Hot Carafe)',
		shortTag: 'Single Carafe · 200 ml · Bean Switch',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		grinderNote: '13-step (1–7) steel burr + 2× swappable Bean Switch hoppers',
		waterTankLiters: 1.4,
		beanHopperGrams: 250,
		supportedDrinkIds: [
			'cappuccino',
			'cappuccino-mix',
			'latte-macchiato',
			'flat-white',
			'caffelatte',
			'cortado',
			'espresso-macchiato',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'Standard out-of-the-box compact 200 ml LatteCrema Hot carafe with 3-level foam dial and swappable bean hoppers.',
			cleaning: 'Automatic carafe rinse via the lid dial after every milk session.',
			tip: 'Add the optional DLSC032 Cool Upgrade Set anytime and switch to the Rivelia + Cool Kit preset.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Hot Carafe',
				lidLabel: '200 ml Hot',
				maxMl: 200,
				minMl: 40,
				bufferMl: 10,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'Optional Kit',
				maxMl: 450,
				minMl: 75,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'Compact Bean Switch machine with its standard 200 ml LatteCrema Hot carafe (8 hot milk drinks).'
	},
	{
		id: 'delonghi-rivelia',
		brandId: 'delonghi',
		brand: "De'Longhi",
		name: 'Rivelia + Cool Kit',
		shortTag: 'Dual Carafe · 200 / 450 ml · 1–7',
		milkSystem: 'dual-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 7, step: 0.5, settlingBrews: 3 },
		grinderNote: '13-step (1–7) steel burr + 2× swappable Bean Switch hoppers',
		waterTankLiters: 1.4,
		beanHopperGrams: 250,
		supportedDrinkIds: [
			'cappuccino',
			'cappuccino-mix',
			'latte-macchiato',
			'flat-white',
			'caffelatte',
			'cortado',
			'espresso-macchiato',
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
				'Standard 200 ml LatteCrema Hot carafe paired with the optional 450 ml DLSC032 Cool Upgrade carafe (unlocks 6 cold foam drinks).',
			cleaning: 'Run automatic CLEAN rinse on each carafe lid after use; dishwasher-safe parts.',
			tip: 'Docking the white-lid DLSC032 Cool carafe automatically reveals cold-foam recipes on Rivelia’s touchscreen.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Hot Carafe',
				lidLabel: '200 ml Hot',
				maxMl: 200,
				minMl: 40,
				bufferMl: 10,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'DLSC032 Cool',
				maxMl: 450,
				minMl: 75,
				bufferMl: 15,
				notchesMl: [75, 150, 225, 300, 375]
			}
		},
		notes: 'Bean Switch machine equipped with the 200 ml Hot carafe and 450 ml DLSC032 LatteCrema Cool Upgrade Set.'
	},
	{
		id: 'philips-lattego',
		brandId: 'philips',
		brand: 'Philips',
		name: 'LatteGo (2200–4400)',
		shortTag: 'Single Carafe · 260 ml · 1–12',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 12, step: 1, settlingBrews: 3 },
		grinderNote: '12-step (1–12) 100% ceramic disc grinder',
		waterTankLiters: 1.8,
		beanHopperGrams: 275,
		supportedDrinkIds: [
			'cappuccino',
			'latte-macchiato',
			'caffelatte',
			'flat-white',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'2-part, tube-free 260 ml LatteGo carafe — clips onto the front steam nozzle and mixes milk & air at high speed.',
			cleaning: 'No tubes or hidden parts — splits in two and rinses clean under the tap in ~15 seconds.',
			tip: 'Side of the carafe has drink-cup level icons (1× Cappuccino, 2× Cappuccino, Latte Macchiato) instead of numbered lines.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'LatteGo Carafe',
				lidLabel: '2-Part 260 ml',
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
		id: 'philips-lattego-5500',
		brandId: 'philips',
		brand: 'Philips',
		name: 'LatteGo 5500 (Hot & Iced)',
		shortTag: 'Single Carafe · 260 ml · 20 Drinks',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 12, step: 1, settlingBrews: 3 },
		grinderNote: '12-step (1–12) 100% ceramic disc grinder + SilentBrew',
		waterTankLiters: 1.8,
		beanHopperGrams: 275,
		supportedDrinkIds: [
			'cappuccino',
			'latte-macchiato',
			'caffelatte',
			'flat-white',
			'cortado',
			'espresso-macchiato',
			'hot-milk',
			'iced-cappuccino',
			'iced-latte-macchiato',
			'iced-caffelatte'
		],
		supportsColdMilk: true,
		milkGuide: {
			mechanism:
				'Single 2-part 260 ml tube-free LatteGo carafe serving 20 hot & iced recipes (brews lower-temp espresso over ice).',
			cleaning: 'No internal pipes — unclips and rinses under the tap in 15 seconds (or top-rack dishwasher).',
			tip: 'Fill your glass with ice first for Iced Cappuccino, Iced Latte, and Iced Latte Macchiato — uses the same 260 ml carafe.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'LatteGo Carafe',
				lidLabel: 'Hot & Iced · 260 ml',
				maxMl: 260,
				minMl: 40,
				bufferMl: 10,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'LatteGo Carafe',
				lidLabel: 'Shared Carafe',
				maxMl: 260,
				minMl: 40,
				bufferMl: 10,
				notchesMl: []
			}
		},
		notes: '20 hot & iced drinks from the single 260 ml tube-free LatteGo carafe with SilentBrew and a 12-step ceramic grinder.'
	},
	{
		id: 'philips-saeco-xelsis',
		brandId: 'philips',
		brand: 'Saeco',
		name: 'Xelsis / GranAroma',
		shortTag: 'Intake Tube · 600 ml · HygieSteam',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 12, step: 1, settlingBrews: 3 },
		grinderNote: '12-step (1–12) ceramic disc grinder',
		waterTankLiters: 1.8,
		beanHopperGrams: 450,
		supportedDrinkIds: [
			'cappuccino',
			'latte-macchiato',
			'caffelatte',
			'flat-white',
			'espresso-macchiato',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'External 600 ml LattePerfetto milk container + flexible silicone intake tube (can also siphon straight from a milk carton).',
			cleaning: 'Dock the tube into the drip-tray HygieSteam holder — automatic steam sanitizes the full milk path.',
			tip: 'Supports LatteDuo to pour two cappuccinos or latte macchiatos simultaneously.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: '600 ml / Hose',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: '600 ml / Hose',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'External 600 ml container or direct carton draw via HygieSteam milk hose and a 12-step ceramic grinder.'
	},
	{
		id: 'jura-e8-s8',
		brandId: 'jura',
		brand: 'Jura',
		name: 'E8 / S8 / ENA 8',
		shortTag: 'HP3 Milk Hose · P.A.G.2 · 1–7',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 7, step: 1, settlingBrews: 2 },
		grinderNote: '7-step (1–7) P.A.G.2 / P.A.G.2+ grinder (6-step on older Aroma G3)',
		waterTankLiters: 1.9,
		beanHopperGrams: 280,
		supportedDrinkIds: [
			'cappuccino',
			'flat-white',
			'latte-macchiato',
			'cortado',
			'espresso-macchiato',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'HP3 Fine Foam milk pipe siphoning from a glass container, Jura Cool Control, or carton. S8 adds a foam/hot-milk nozzle dial.',
			cleaning: 'Run One-Touch Milk System Cleaning daily using Jura mini-tabs; replace silicone milk pipe every ~3 months.',
			tip: 'E8 & S8 Gen 2 support the Sweet Foam syrup attachment to infuse milk foam directly during brewing.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Pipe',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Pipe',
				maxMl: 500,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'HP3 Fine Foam milk hose with 7-step P.A.G.2 grinder (1–7), One-Touch cleaning, and optional Cool Control.'
	},
	{
		id: 'jura-z10',
		brandId: 'jura',
		brand: 'Jura',
		name: 'Z10 / GIGA 10',
		shortTag: 'HP3 Hose · Cold Brew · Auto P.R.G.',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2, electronic: true },
		grinderNote: 'Electronic P.R.G. (auto-adjusts fineness per hot or Cold Brew drink)',
		waterTankLiters: 2.4,
		beanHopperGrams: 280,
		supportedDrinkIds: [
			'cappuccino',
			'flat-white',
			'latte-macchiato',
			'caffelatte',
			'cortado',
			'espresso-macchiato',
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
				'HP3 Fine Foam milk hose (container, Cool Control, or carton) paired with Cold Extraction Process for true Cold Brew milk drinks.',
			cleaning: 'One-Touch Milk System Cleaning with Jura mini-tabs; automatic milk rinse prompts after idle time.',
			tip: 'The electronic P.R.G. grinder automatically shifts coarser for Cold Brew and finer for hot espresso — no manual dial needed.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Pipe',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Milk Jug / Tube',
				lidLabel: 'HP3 Pipe',
				maxMl: 600,
				minMl: 30,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'Hot & Cold Brew HP3 milk hose system with electronically auto-adjusting P.R.G. grinder (32–51 specialties).'
	},
	{
		id: 'siemens-eq-series',
		brandId: 'siemens-bosch',
		brand: 'Siemens / Bosch',
		name: 'EQ.6 plus / EQ.700 Classic',
		shortTag: 'Intake Hose · autoMilk Clean · 1–6',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2 },
		grinderNote: '6-level (1–6) ceramDrive ceramic disc grinder',
		waterTankLiters: 1.7,
		beanHopperGrams: 300,
		supportedDrinkIds: [
			'cappuccino',
			'latte-macchiato',
			'flat-white',
			'caffelatte',
			'cortado',
			'espresso-macchiato',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'Silicone milk intake hose drops straight into a milk carton or insulated container; oneTouch DoubleCup brews 2 milk drinks at once.',
			cleaning: 'autoMilk Clean blasts hot steam through the milk circuit automatically after every single milk drink.',
			tip: 'Keep the milk tube fully submerged; disassemble and rinse the frother nozzle periodically in warm water or dishwasher.'
		},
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
		notes: 'Silicone milk hose into carton or container with automatic autoMilk Clean steam purge and 6-level ceramDrive grinder.'
	},
	{
		id: 'siemens-eq700-integral',
		brandId: 'siemens-bosch',
		brand: 'Siemens',
		name: 'EQ.700 Integral',
		shortTag: 'Integrated Carafe · 700 ml · 1–6',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2 },
		grinderNote: '6-level (1–6) ceramDrive ceramic disc grinder',
		waterTankLiters: 2.4,
		beanHopperGrams: 350,
		supportedDrinkIds: [
			'cappuccino',
			'latte-macchiato',
			'flat-white',
			'caffelatte',
			'cortado',
			'espresso-macchiato',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'Built-in 700 ml removable milk carafe integrated into the side of the machine — stores neatly in the fridge door.',
			cleaning: 'autoMilk Clean runs an automatic steam blast after every milk drink; carafe is dishwasher-safe.',
			tip: 'Insert the milk frother into the outlet first, then click the 700 ml container in place. Supports 2-cup DoubleCup pours.'
		},
		carafes: {
			hot: {
				id: 'hot',
				name: 'Integrated Carafe',
				lidLabel: '700 ml Integral',
				maxMl: 700,
				minMl: 50,
				bufferMl: 15,
				notchesMl: []
			},
			cool: {
				id: 'cool',
				name: 'Cool Carafe',
				lidLabel: 'Unused',
				maxMl: 700,
				minMl: 50,
				bufferMl: 15,
				notchesMl: []
			}
		},
		notes: 'Integrated 700 ml removable milk carafe with autoMilk Clean steam purge, coffeeWorld menu, and 6-level ceramDrive.'
	},
	{
		id: 'milk-tube-universal',
		brandId: 'universal-tube',
		brand: 'Melitta / Nivona / Krups',
		name: 'Milk Tube / Hose System',
		shortTag: 'Intake Tube · Jug or Carton · 1–5',
		milkSystem: 'intake-tube',
		directFromCarton: true,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 5, step: 1, settlingBrews: 2 },
		grinderNote: '5-step (1–5) conical burr grinder (Melitta Barista TS / Krups Evidence)',
		waterTankLiters: 1.8,
		beanHopperGrams: 270,
		supportedDrinkIds: [
			'cappuccino',
			'latte-macchiato',
			'caffelatte',
			'flat-white',
			'espresso-macchiato',
			'hot-milk'
		],
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'Flexible silicone milk hose plugs into the spout / One-Touch Cappuccino block and draws from a jug or directly from a milk carton.',
			cleaning: 'Run Easy Steam / quick milk rinse after pouring; flush tube & connector daily with warm water.',
			tip: 'Only adjust the 5-step grinder lever while the grinder is actively running (Melitta Barista / CI Touch manual).'
		},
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
		notes: 'For Melitta Barista TS / CI Touch, Nivona CafeRomatica, and Krups Evidence silicone milk-hose machines.'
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
		grinderNote: 'Configurable burr grinder range (1–20 steps)',
		supportsColdMilk: false,
		milkGuide: {
			mechanism:
				'Choose Dual Carafe, Single Carafe, or Intake Tube / Milk Hose and configure your exact container capacity.',
			cleaning: 'Care reminders automatically adapt to your selected milk system.',
			tip: 'Fine-tune carafe lines, milk jug size, and grinder dial steps anytime in Settings.'
		},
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

export function resolvePresetId(presetId: string): string {
	return LEGACY_PRESET_ALIASES[presetId] ?? presetId;
}

export function getMachinePreset(presetId: string): MachinePreset {
	const resolved = resolvePresetId(presetId);
	return MACHINE_PRESETS.find((p) => p.id === resolved) ?? MACHINE_PRESETS[0];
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

/**
 * Determines whether a drink should be visible for a given preset (e.g. during Setup preview).
 * Custom drinks are always supported.
 */
export function isDrinkSupportedByPreset(
	drink: DrinkRecipe,
	presetId: string,
	customMilkSystem?: MilkSystemType
): boolean {
	if (drink.isCustom) return true;
	const resolvedId = resolvePresetId(presetId);
	if (resolvedId === 'custom-machine') {
		const sys = customMilkSystem ?? 'single-carafe';
		// Exclude machine-exclusive MyLatte on generic custom unless added manually
		if (drink.id === 'mylatte') return false;
		return sys !== 'single-carafe' || drink.carafe === 'hot';
	}
	const preset = getMachinePreset(resolvedId);
	if (preset.supportedDrinkIds) {
		return preset.supportedDrinkIds.includes(drink.id);
	}
	return preset.milkSystem !== 'single-carafe' || preset.supportsColdMilk || drink.carafe === 'hot';
}

/**
 * Determines whether a drink is supported by the user's active MachineProfile.
 * Respects manual milk-system overrides in Settings while preserving per-preset drink menus.
 */
export function isDrinkSupportedByMachine(drink: DrinkRecipe, machine: MachineProfile): boolean {
	if (drink.isCustom) return true;
	const resolvedId = resolvePresetId(machine.presetId);
	if (resolvedId === 'custom-machine') {
		if (drink.id === 'mylatte') return false;
		return machine.milkSystem !== 'single-carafe' || drink.carafe === 'hot';
	}
	const preset = getMachinePreset(resolvedId);
	// If the user manually changed the milk system in Fine-Tune Specs, follow their chosen system
	if (machine.milkSystem !== preset.milkSystem) {
		if (drink.id === 'mylatte') return false;
		return machine.milkSystem !== 'single-carafe' || drink.carafe === 'hot';
	}
	if (preset.supportedDrinkIds) {
		return preset.supportedDrinkIds.includes(drink.id);
	}
	return machine.milkSystem !== 'single-carafe' || preset.supportsColdMilk || drink.carafe === 'hot';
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
