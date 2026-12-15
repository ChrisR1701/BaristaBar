export type CarafeId = 'hot' | 'cool';
export type DrinkSize = 'S' | 'M' | 'L' | 'XL';
export type FrothLevel = 'none' | 'light' | 'creamy' | 'dense';
export type VolumeUnit = 'ml' | 'oz';
export type ThemeMode = 'dark' | 'light';
export type CalibrationMethod = 'lines' | 'volume' | 'weight';
export type CalibrationMergeMode = 'replace' | 'average';

export const DRINK_SIZES: readonly DrinkSize[] = ['S', 'M', 'L', 'XL'] as const;

export const FROTH_LABELS: Record<FrothLevel, string> = {
	none: 'MIN — Flat (No Foam)',
	light: 'MIN — Light Foam',
	creamy: 'MED — Creamy Froth',
	dense: 'MAX — Thick Froth'
};

export const FROTH_DIAL_CODES: Record<FrothLevel, 'MIN' | 'MED' | 'MAX'> = {
	none: 'MIN',
	light: 'MIN',
	creamy: 'MED',
	dense: 'MAX'
};

export const MILK_DENSITY_PRESETS = [
	{ id: 'dairy', label: 'Whole / Semi / Skimmed Dairy (1.03 g/ml)', density: 1.03 },
	{ id: 'plant', label: 'Barista Oat / Soy / Almond (1.01 g/ml)', density: 1.01 },
	{ id: 'simple', label: '1:1 Simple (1.00 g/ml)', density: 1.0 }
] as const;

export interface CarafeConfig {
	id: CarafeId;
	name: string;
	lidLabel: string;
	maxMl: number;
	minMl: number;
	bufferMl: number;
	notchesMl: number[];
}

export interface SizeMeasurement {
	ml: number;
	calibrated: boolean;
	calibrationCount: number;
	lastCalibratedAt?: string;
}

export interface DrinkRecipe {
	id: string;
	name: string;
	carafe: CarafeId;
	defaultSize: DrinkSize;
	sizes: Record<DrinkSize, SizeMeasurement>;
	frothLevel: FrothLevel;
	aromaLevel: 1 | 2 | 3 | 4 | 5;
	iceGrams?: number;
	recommendedMugMl?: number;
	notes: string;
	isCustom: boolean;
}

export interface FavoritePreset {
	drinkId: string;
	size: DrinkSize;
}

export interface UserProfile {
	id: string;
	name: string;
	avatarEmoji: string;
	favorites: FavoritePreset[];
	/** Optional per-profile milk ml overrides: drinkId -> size -> ml */
	sizeOverrides: Record<string, Partial<Record<DrinkSize, number>>>;
}

export interface QueueItem {
	id: string;
	drinkId: string;
	size: DrinkSize;
	quantity: number;
}

export interface CalibrationEntry {
	id: string;
	drinkId: string;
	drinkName: string;
	size: DrinkSize;
	method: CalibrationMethod;
	measuredMl: number;
	previousMl: number;
	appliedMl: number;
	mergeMode: CalibrationMergeMode;
	timestamp: string;
	notes?: string;
}

export type MaintenanceCategory =
	| 'hot-carafe'
	| 'cool-carafe'
	| 'drip-tray'
	| 'water-tank'
	| 'brew-group'
	| 'filter'
	| 'descale'
	| 'custom';

export interface MaintenanceTask {
	id: string;
	name: string;
	category: MaintenanceCategory;
	intervalDays: number;
	intervalBrews?: number;
	brewsSinceLast: number;
	lastCompletedAt: string;
	notes: string;
}

export type RoastLevel = 'light' | 'medium' | 'medium-dark' | 'dark' | 'decaf';
export type ShotFlowSpeed = 'gushing' | 'steady' | 'slow';
export type ShotCrema = 'pale-thin' | 'hazelnut' | 'dark-hollow';
export type ShotTaste = 'sour-watery' | 'balanced' | 'bitter-harsh';
export type ShotPuck = 'skip' | 'dry-crumbly' | 'firm' | 'muddy';
export type GrinderVerdict = 'finer' | 'coarser' | 'sweet-spot' | 'mixed';

export const ROAST_LEVEL_OPTIONS: ReadonlyArray<{
	id: RoastLevel;
	label: string;
	suggestedDial: number;
	suggestedAroma: 1 | 2 | 3 | 4 | 5;
	tip: string;
}> = [
	{
		id: 'light',
		label: 'Light Roast',
		suggestedDial: 2.5,
		suggestedAroma: 4,
		tip: 'Dense beans flow faster — start finer (2.5–3) with higher aroma to avoid sourness.'
	},
	{
		id: 'medium',
		label: 'Medium Roast',
		suggestedDial: 3.5,
		suggestedAroma: 3,
		tip: 'Balanced everyday espresso — start around 3.5 and tune in 0.5–1 click steps.'
	},
	{
		id: 'medium-dark',
		label: 'Medium-Dark',
		suggestedDial: 4,
		suggestedAroma: 3,
		tip: 'Richer, more porous beans — start at 4 to keep flow smooth and avoid bitterness.'
	},
	{
		id: 'dark',
		label: 'Dark / Italian',
		suggestedDial: 4.5,
		suggestedAroma: 2,
		tip: 'Very porous (and sometimes oily) — start coarser (4.5–5) so the machine doesn’t choke.'
	},
	{
		id: 'decaf',
		label: 'Decaf',
		suggestedDial: 3,
		suggestedAroma: 3,
		tip: 'Decaf often extracts quickly — start slightly finer (around 3) and watch flow speed.'
	}
] as const;

export interface BeanProfile {
	id: string;
	name: string;
	roaster: string;
	roastLevel: RoastLevel;
	/** Grinder dial position from 1 (finest) to 7 (coarsest), supports 0.5 increments */
	grinderSetting: number;
	aromaLevel: 1 | 2 | 3 | 4 | 5;
	/** Number of settling brews remaining after a dial adjustment (0–3) */
	settlingBrewsRemaining: number;
	lastAdjustedFrom?: number;
	lastAdjustedAt?: string;
	dialedIn: boolean;
	notes: string;
	updatedAt: string;
}

export interface GrinderShotEntry {
	id: string;
	beanId: string;
	beanName: string;
	grinderSetting: number;
	aromaLevel: 1 | 2 | 3 | 4 | 5;
	shotSeconds?: number;
	flow: ShotFlowSpeed;
	crema: ShotCrema;
	taste: ShotTaste;
	puck: ShotPuck;
	verdict: GrinderVerdict;
	recommendedSetting: number;
	timestamp: string;
	notes?: string;
}

export interface GrinderState {
	beans: BeanProfile[];
	activeBeanId: string;
	shotLog: GrinderShotEntry[];
}

export type VolumeDisplayMode = 'lines' | 'ml';
export type MilkSystemType = 'dual-carafe' | 'single-carafe' | 'intake-tube';

export interface GrinderDialSpec {
	min: number;
	max: number;
	step: 0.5 | 1;
	settlingBrews: number;
	/** True for electronically auto-adjusting grinders (e.g., Jura Z10 P.R.G.) */
	electronic?: boolean;
}

export interface MachineProfile {
	id: string;
	presetId: string;
	brand: string;
	name: string;
	milkSystem: MilkSystemType;
	/** For intake-tube machines: true draws straight from milk carton with no jug capacity cap */
	directFromCarton: boolean;
	grinderDial: GrinderDialSpec;
	waterTankLiters?: number;
	beanHopperGrams?: number;
	notes: string;
}

export interface CustomMachineTemplate {
	id: string;
	brand: string;
	name: string;
	milkSystem: MilkSystemType;
	directFromCarton: boolean;
	defaultDisplayMode: VolumeDisplayMode;
	grinderDial: GrinderDialSpec;
	waterTankLiters?: number;
	beanHopperGrams?: number;
	hotCarafe: CarafeConfig;
	coolCarafe: CarafeConfig;
	supportedDrinkIds: string[];
	supportsColdMilk: boolean;
	milkNotes?: string;
	createdAt: string;
	updatedAt: string;
}

export interface AppSettings {
	unit: VolumeUnit;
	displayMode: VolumeDisplayMode;
	themeMode: ThemeMode;
	includeBuffer: boolean;
	milkDensity: number;
}

export interface AppState {
	schemaVersion: 1;
	machine: MachineProfile;
	machineTemplates: CustomMachineTemplate[];
	carafes: Record<CarafeId, CarafeConfig>;
	drinks: DrinkRecipe[];
	profiles: UserProfile[];
	activeProfileId: string;
	queue: QueueItem[];
	calibrationLog: CalibrationEntry[];
	maintenanceTasks: MaintenanceTask[];
	totalBrewsLogged: number;
	grinder: GrinderState;
	onboardingCompleted: boolean;
	settings: AppSettings;
}
