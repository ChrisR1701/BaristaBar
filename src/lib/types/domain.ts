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
	emptyWeightGrams: number;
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

export interface AppSettings {
	unit: VolumeUnit;
	themeMode: ThemeMode;
	includeBuffer: boolean;
	milkDensity: number;
}

export interface AppState {
	schemaVersion: 1;
	carafes: Record<CarafeId, CarafeConfig>;
	drinks: DrinkRecipe[];
	profiles: UserProfile[];
	activeProfileId: string;
	queue: QueueItem[];
	calibrationLog: CalibrationEntry[];
	maintenanceTasks: MaintenanceTask[];
	totalBrewsLogged: number;
	settings: AppSettings;
}
