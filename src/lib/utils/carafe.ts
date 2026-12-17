import type {
	CarafeConfig,
	CarafeId,
	DrinkRecipe,
	DrinkSize,
	MilkSystemType,
	QueueItem,
	UserProfile,
	VolumeUnit
} from '$lib/types/domain';
import { formatVolume } from '$lib/utils/units';

export interface CarafeCalculationOptions {
	milkSystem?: MilkSystemType;
	directFromCarton?: boolean;
}

export type CarafeStatus = 'empty' | 'below-min' | 'optimal' | 'overflow' | 'unverified';

export interface ResolvedQueueItem {
	queueItemId: string;
	drink: DrinkRecipe;
	size: DrinkSize;
	quantity: number;
	unitMl: number;
	totalMl: number;
	calibrated: boolean;
	isProfileOverride: boolean;
}

export interface CarafeSegment {
	id: string;
	label: string;
	size: DrinkSize;
	quantity: number;
	ml: number;
	percentOfMax: number;
	colorIndex: number;
}

export interface CarafeBatch {
	batchNumber: number;
	items: Array<{ drinkName: string; size: DrinkSize; ml: number }>;
	rawMl: number;
	recommendedPourMl: number;
}

export interface CarafePlan {
	carafe: CarafeConfig;
	items: ResolvedQueueItem[];
	drinkCount: number;
	rawMl: number;
	bufferMl: number;
	targetMl: number;
	fillPercent: number;
	status: CarafeStatus;
	hasUnverified: boolean;
	unverifiedItems: ResolvedQueueItem[];
	singleUnverifiedTarget: ResolvedQueueItem | null;
	minShortfallMl: number;
	overflowMl: number;
	segments: CarafeSegment[];
	batches: CarafeBatch[];
}

export interface DualCarafeSummary {
	hot: CarafePlan;
	cool: CarafePlan;
	totalDrinks: number;
	totalRawMl: number;
	activeCarafes: CarafeId[];
}

export function getEffectiveMilkMl(
	drink: DrinkRecipe,
	size: DrinkSize,
	profile?: UserProfile
): { ml: number; calibrated: boolean; isProfileOverride: boolean } {
	const override = profile?.sizeOverrides?.[drink.id]?.[size];
	if (typeof override === 'number' && Number.isFinite(override) && override > 0) {
		return { ml: Math.round(override), calibrated: true, isProfileOverride: true };
	}
	const entry = drink.sizes[size];
	return {
		ml: Math.round(entry.ml),
		calibrated: entry.calibrated,
		isProfileOverride: false
	};
}

/**
 * Splits queued drinks into minimum batches that fit within carafe.maxMl
 * using First-Fit Decreasing on individual drink pours.
 */
export function buildOverflowBatches(
	items: ResolvedQueueItem[],
	carafe: CarafeConfig,
	includeBuffer: boolean
): CarafeBatch[] {
	const individualDrinks: Array<{ drinkName: string; size: DrinkSize; ml: number }> = [];
	for (const item of items) {
		for (let i = 0; i < item.quantity; i++) {
			individualDrinks.push({
				drinkName: item.drink.name,
				size: item.size,
				ml: item.unitMl
			});
		}
	}

	if (individualDrinks.length === 0) return [];

	// Sort descending by ml for compact batching
	individualDrinks.sort((a, b) => b.ml - a.ml);

	const buffer = includeBuffer ? carafe.bufferMl : 0;
	const usableMax = Math.max(1, carafe.maxMl - buffer);

	const bins: Array<{ items: typeof individualDrinks; rawMl: number }> = [];

	for (const drink of individualDrinks) {
		// Find first bin where drink fits within usableMax
		let placed = false;
		for (const bin of bins) {
			if (bin.rawMl + drink.ml <= usableMax) {
				bin.items.push(drink);
				bin.rawMl += drink.ml;
				placed = true;
				break;
			}
		}
		if (!placed) {
			bins.push({ items: [drink], rawMl: drink.ml });
		}
	}

	return bins.map((bin, idx) => ({
		batchNumber: idx + 1,
		items: bin.items,
		rawMl: bin.rawMl,
		recommendedPourMl: Math.min(carafe.maxMl, Math.max(carafe.minMl, bin.rawMl + buffer))
	}));
}

export function getSortedNotches(carafe: CarafeConfig): number[] {
	return [...carafe.notchesMl]
		.filter((n) => n > 0 && n < carafe.maxMl)
		.sort((a, b) => a - b);
}

function mlToExactCarafeLine(ml: number, carafe: CarafeConfig): number {
	if (ml <= 0) return 0;
	const stops = [0, ...getSortedNotches(carafe), carafe.maxMl];
	const maxLine = stops.length - 1;
	if (ml >= carafe.maxMl) {
		const topStep = Math.max(1, stops[maxLine] - stops[maxLine - 1]);
		return maxLine + (ml - carafe.maxMl) / topStep;
	}
	for (let i = 0; i < stops.length - 1; i++) {
		const low = stops[i];
		const high = stops[i + 1];
		if (ml >= low && ml <= high) {
			const frac = high > low ? (ml - low) / (high - low) : 0;
			return i + frac;
		}
	}
	return 0;
}

/**
 * Converts a liquid volume (ml) into the carafe's printed numerical scale
 * to 0.1-line precision (e.g. 0 to 6 where 1..5 are numbered marks and 6 is MAX).
 */
export function mlToCarafeLine(ml: number, carafe: CarafeConfig): number {
	return Math.round(mlToExactCarafeLine(ml, carafe) * 10) / 10;
}

/**
 * Rounds a carafe line reading UP to the nearest practical 0.5-line increment
 * (e.g. 2.1 -> 2.5, 2.6 -> 3), snapping tiny overages (<= 0.05 line) cleanly
 * to the exact mark so a drink right on Line 2 doesn't jump to 2.5.
 */
export function roundUpToHalfLine(line: number, snapTolerance = 0.05): number {
	if (!Number.isFinite(line) || line <= 0) return 0;
	const snapped = Math.floor(line * 2) / 2;
	if (line - snapped <= snapTolerance) {
		return snapped;
	}
	return Math.ceil(line * 2) / 2;
}

/**
 * Converts a liquid volume (ml) into a practical half-line pour target
 * (0.5, 1, 1.5, 2, 2.5, ..., 5.5, MAX).
 */
export function mlToPourLine(ml: number, carafe: CarafeConfig): number {
	if (ml <= 0) return 0;
	const exact = mlToExactCarafeLine(ml, carafe);
	const maxLine = getSortedNotches(carafe).length + 1;
	if (ml > carafe.maxMl) {
		return Math.max(maxLine + 0.5, roundUpToHalfLine(exact));
	}
	return Math.min(maxLine, roundUpToHalfLine(exact));
}

/**
 * Converts a carafe line reading (e.g., 2.5 or 6 for MAX) into ml.
 */
export function carafeLineToMl(line: number, carafe: CarafeConfig): number {
	if (!Number.isFinite(line) || line <= 0) return 0;
	const stops = [0, ...getSortedNotches(carafe), carafe.maxMl];
	const maxLine = stops.length - 1;
	if (line >= maxLine) {
		const topStep = Math.max(1, stops[maxLine] - stops[maxLine - 1]);
		return Math.round(carafe.maxMl + (line - maxLine) * topStep);
	}
	const lowerIdx = Math.floor(line);
	const frac = line - lowerIdx;
	const low = stops[lowerIdx];
	const high = stops[lowerIdx + 1];
	return Math.round(low + frac * (high - low));
}

export function formatCarafeLineLabel(ml: number, carafe: CarafeConfig): string {
	if (ml <= 0) return 'Empty';
	const stops = getSortedNotches(carafe);
	const maxLine = stops.length + 1;
	const line = mlToPourLine(ml, carafe);
	if (line === maxLine) return 'MAX';
	if (line > maxLine) return '> MAX';
	const rounded = Number.isInteger(line) ? `${line}` : line.toFixed(1);
	return `Line ${rounded}`;
}

export function formatLineAmount(ml: number, carafe: CarafeConfig): string {
	if (ml <= 0) return '0 lines';
	const stops = getSortedNotches(carafe);
	const maxLine = stops.length + 1;
	const line = mlToPourLine(ml, carafe);
	if (line === maxLine) return 'MAX';
	if (line > maxLine) return '> MAX';
	if (line === 1) return '1 line';
	const formatted = Number.isInteger(line) ? `${line}` : line.toFixed(1);
	return `${formatted} lines`;
}

export function describeNotchGuidance(
	targetMl: number,
	carafe: CarafeConfig,
	unit: VolumeUnit,
	directFromCarton = false
): string {
	if (directFromCarton) {
		if (targetMl <= 0) {
			return 'Add a drink to estimate milk drawn directly from the carton.';
		}
		return `Place intake tube in the milk carton; machine will draw ~${formatVolume(targetMl, unit)}.`;
	}

	if (targetMl <= 0) {
		const hasNotches = getSortedNotches(carafe).length > 0;
		return hasNotches
			? 'Add a drink to see which line to fill to.'
			: 'Add a drink to calculate the milk volume needed.';
	}

	if (targetMl > carafe.maxMl) {
		return `Exceeds MAX (${formatVolume(carafe.maxMl, unit)}). Split into batches below.`;
	}

	const sortedNotches = getSortedNotches(carafe);
	const maxLine = sortedNotches.length + 1;

	if (targetMl < carafe.minMl) {
		const firstLabel = sortedNotches.length > 0 ? 'Line 1' : formatVolume(carafe.minMl, unit);
		return `Below ${firstLabel}: fill up to ${firstLabel} so the intake straw stays submerged.`;
	}

	if (sortedNotches.length === 0) {
		return `Fill to ${formatVolume(targetMl, unit)} (${Math.round((targetMl / carafe.maxMl) * 100)}% of ${formatVolume(carafe.maxMl, unit)}).`;
	}

	const pourLine = mlToPourLine(targetMl, carafe);

	if (pourLine >= maxLine) {
		return `Fill right up to the MAX line.`;
	}

	if (Number.isInteger(pourLine)) {
		return `Fill right to Line ${pourLine}.`;
	}

	const lower = Math.floor(pourLine);
	const upper = Math.ceil(pourLine);
	if (lower === 0) {
		return `Fill halfway to Line 1 (or up to Line 1 so the intake straw stays submerged).`;
	}
	if (upper >= maxLine) {
		return `Fill halfway between Line ${lower} and MAX.`;
	}
	return `Fill halfway between Line ${lower} and Line ${upper}.`;
}

function buildSingleCarafePlan(
	carafe: CarafeConfig,
	items: ResolvedQueueItem[],
	includeBuffer: boolean,
	directFromCarton = false
): CarafePlan {
	const drinkCount = items.reduce((sum, item) => sum + item.quantity, 0);
	const rawMl = items.reduce((sum, item) => sum + item.totalMl, 0);
	const unverifiedItems = items.filter((item) => !item.calibrated);
	const hasUnverified = unverifiedItems.length > 0;
	const singleUnverifiedTarget =
		drinkCount === 1 && unverifiedItems.length === 1 && unverifiedItems[0].quantity === 1
			? unverifiedItems[0]
			: null;

	const bufferMl = rawMl > 0 && includeBuffer && !hasUnverified ? carafe.bufferMl : 0;
	const targetMl =
		hasUnverified && !directFromCarton && drinkCount > 0 ? carafe.maxMl : rawMl + bufferMl;

	let status: CarafeStatus = 'empty';
	if (drinkCount > 0) {
		if (hasUnverified && !directFromCarton) {
			status = 'unverified';
		} else if (directFromCarton) {
			status = 'optimal';
		} else if (targetMl > carafe.maxMl) {
			status = 'overflow';
		} else if (targetMl < carafe.minMl) {
			status = 'below-min';
		} else {
			status = 'optimal';
		}
	}

	const minShortfallMl = status === 'below-min' ? Math.max(0, carafe.minMl - targetMl) : 0;
	const overflowMl = status === 'overflow' ? Math.max(0, targetMl - carafe.maxMl) : 0;
	const fillPercent =
		carafe.maxMl > 0 ? Math.min(100, Math.round((targetMl / carafe.maxMl) * 1000) / 10) : 0;

	const segments: CarafeSegment[] =
		status === 'unverified'
			? []
			: items.map((item, idx) => ({
					id: item.queueItemId,
					label: item.drink.name,
					size: item.size,
					quantity: item.quantity,
					ml: item.totalMl,
					percentOfMax: carafe.maxMl > 0 ? (item.totalMl / carafe.maxMl) * 100 : 0,
					colorIndex: idx % 4
				}));

	const batches =
		status === 'overflow' ? buildOverflowBatches(items, carafe, includeBuffer) : [];

	return {
		carafe,
		items,
		drinkCount,
		rawMl,
		bufferMl,
		targetMl,
		fillPercent,
		status,
		hasUnverified,
		unverifiedItems,
		singleUnverifiedTarget,
		minShortfallMl,
		overflowMl,
		segments,
		batches
	};
}

export function calculateCarafePlans(
	queue: QueueItem[],
	drinks: DrinkRecipe[],
	carafes: Record<CarafeId, CarafeConfig>,
	activeProfile: UserProfile | undefined,
	includeBuffer: boolean,
	options?: CarafeCalculationOptions
): DualCarafeSummary {
	const milkSystem = options?.milkSystem ?? 'dual-carafe';
	const directFromCarton = milkSystem === 'intake-tube' && Boolean(options?.directFromCarton);
	const drinkMap = new Map(drinks.map((d) => [d.id, d]));
	const hotItems: ResolvedQueueItem[] = [];
	const coolItems: ResolvedQueueItem[] = [];

	for (const q of queue) {
		if (q.quantity <= 0) continue;
		const drink = drinkMap.get(q.drinkId);
		if (!drink) continue;

		const { ml, calibrated, isProfileOverride } = getEffectiveMilkMl(
			drink,
			q.size,
			activeProfile
		);
		const resolved: ResolvedQueueItem = {
			queueItemId: q.id,
			drink,
			size: q.size,
			quantity: q.quantity,
			unitMl: ml,
			totalMl: ml * q.quantity,
			calibrated,
			isProfileOverride
		};

		if (milkSystem !== 'dual-carafe' || drink.carafe === 'hot') {
			hotItems.push(resolved);
		} else {
			coolItems.push(resolved);
		}
	}

	const hot = buildSingleCarafePlan(carafes.hot, hotItems, includeBuffer, directFromCarton);
	const cool = buildSingleCarafePlan(carafes.cool, coolItems, includeBuffer, false);
	const activeCarafes: CarafeId[] = [];
	if (hot.drinkCount > 0) activeCarafes.push('hot');
	if (cool.drinkCount > 0) activeCarafes.push('cool');

	return {
		hot,
		cool,
		totalDrinks: hot.drinkCount + cool.drinkCount,
		totalRawMl: hot.rawMl + cool.rawMl,
		activeCarafes
	};
}
