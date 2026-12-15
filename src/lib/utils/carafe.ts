import type {
	CarafeConfig,
	CarafeId,
	DrinkRecipe,
	DrinkSize,
	QueueItem,
	UserProfile,
	VolumeUnit
} from '$lib/types/domain';
import { formatVolume } from '$lib/utils/units';

export type CarafeStatus = 'empty' | 'below-min' | 'optimal' | 'overflow';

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

/**
 * Converts a liquid volume (ml) into the carafe's printed numerical scale
 * (e.g. 0 to 6 where 1..5 are the numbered marks and 6 is MAX).
 */
export function mlToCarafeLine(ml: number, carafe: CarafeConfig): number {
	if (ml <= 0) return 0;
	const stops = [0, ...getSortedNotches(carafe), carafe.maxMl];
	const maxLine = stops.length - 1;
	if (ml >= carafe.maxMl) {
		const topStep = Math.max(1, stops[maxLine] - stops[maxLine - 1]);
		return Math.round((maxLine + (ml - carafe.maxMl) / topStep) * 10) / 10;
	}
	for (let i = 0; i < stops.length - 1; i++) {
		const low = stops[i];
		const high = stops[i + 1];
		if (ml >= low && ml <= high) {
			const frac = high > low ? (ml - low) / (high - low) : 0;
			return Math.round((i + frac) * 10) / 10;
		}
	}
	return 0;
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
	const line = mlToCarafeLine(ml, carafe);
	if (Math.abs(line - maxLine) <= 0.15) return 'MAX';
	if (line > maxLine) return `> MAX`;
	const rounded = Number.isInteger(line) ? `${line}` : line.toFixed(1);
	return `Line ${rounded}`;
}

export function describeNotchGuidance(
	targetMl: number,
	carafe: CarafeConfig,
	unit: VolumeUnit
): string {
	if (targetMl <= 0) {
		return 'Add a drink to see which line to fill to.';
	}

	if (targetMl > carafe.maxMl) {
		return `Exceeds MAX (${formatVolume(carafe.maxMl, unit)}) — split into batches below.`;
	}

	const sortedNotches = getSortedNotches(carafe);

	if (targetMl < carafe.minMl) {
		const firstLabel = sortedNotches.length > 0 ? 'Line 1' : formatVolume(carafe.minMl, unit);
		return `Below ${firstLabel} (${formatVolume(carafe.minMl, unit)}) — top up slightly so the intake straw stays submerged.`;
	}

	const tolerance = 8;

	if (Math.abs(targetMl - carafe.maxMl) <= tolerance) {
		return `Fill right up to the MAX line (${formatVolume(carafe.maxMl, unit)}).`;
	}

	for (let i = 0; i < sortedNotches.length; i++) {
		const notch = sortedNotches[i];
		if (Math.abs(targetMl - notch) <= tolerance) {
			return `Fill right to Line ${i + 1} (${formatVolume(notch, unit)}).`;
		}
	}

	if (sortedNotches.length === 0) {
		return `Fill to ${formatVolume(targetMl, unit)} (${Math.round((targetMl / carafe.maxMl) * 100)}% full).`;
	}

	const firstNotch = sortedNotches[0];
	if (targetMl < firstNotch) {
		return `Fill just below Line 1 (${formatVolume(firstNotch, unit)}).`;
	}

	for (let i = 0; i < sortedNotches.length - 1; i++) {
		const lower = sortedNotches[i];
		const upper = sortedNotches[i + 1];
		if (targetMl > lower && targetMl < upper) {
			const ratio = (targetMl - lower) / (upper - lower);
			if (ratio < 0.35) {
				return `Fill just above Line ${i + 1}.`;
			}
			if (ratio > 0.65) {
				return `Fill just below Line ${i + 2}.`;
			}
			return `Fill halfway between Line ${i + 1} and Line ${i + 2}.`;
		}
	}

	const topLineNum = sortedNotches.length;
	const topNotch = sortedNotches[topLineNum - 1];
	const ratio = (targetMl - topNotch) / Math.max(1, carafe.maxMl - topNotch);
	if (ratio < 0.35) {
		return `Fill just above Line ${topLineNum}.`;
	}
	if (ratio > 0.65) {
		return `Fill just below MAX.`;
	}
	return `Fill halfway between Line ${topLineNum} and MAX.`;
}

function buildSingleCarafePlan(
	carafe: CarafeConfig,
	items: ResolvedQueueItem[],
	includeBuffer: boolean
): CarafePlan {
	const drinkCount = items.reduce((sum, item) => sum + item.quantity, 0);
	const rawMl = items.reduce((sum, item) => sum + item.totalMl, 0);
	const bufferMl = rawMl > 0 && includeBuffer ? carafe.bufferMl : 0;
	const targetMl = rawMl + bufferMl;

	let status: CarafeStatus = 'empty';
	if (rawMl > 0) {
		if (targetMl > carafe.maxMl) {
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

	const segments: CarafeSegment[] = items.map((item, idx) => ({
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
	includeBuffer: boolean
): DualCarafeSummary {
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

		if (drink.carafe === 'hot') {
			hotItems.push(resolved);
		} else {
			coolItems.push(resolved);
		}
	}

	const hot = buildSingleCarafePlan(carafes.hot, hotItems, includeBuffer);
	const cool = buildSingleCarafePlan(carafes.cool, coolItems, includeBuffer);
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
