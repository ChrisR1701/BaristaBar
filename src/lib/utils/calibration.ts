import type { CalibrationMergeMode, CarafeConfig, SizeMeasurement } from '$lib/types/domain';
import { carafeLineToMl } from '$lib/utils/carafe';
import { gramsToMl } from '$lib/utils/units';

export interface CalibrationCalculation {
	valid: boolean;
	measuredMl: number;
	error?: string;
}

export function computeLineCalibration(
	startLine: number,
	endLine: number,
	carafe: CarafeConfig
): CalibrationCalculation {
	if (!Number.isFinite(startLine) || !Number.isFinite(endLine)) {
		return { valid: false, measuredMl: 0, error: 'Enter valid carafe line numbers.' };
	}
	if (startLine <= 0) {
		return { valid: false, measuredMl: 0, error: 'Starting line must be greater than 0.' };
	}
	if (endLine < 0) {
		return { valid: false, measuredMl: 0, error: 'Ending line cannot be negative.' };
	}
	if (endLine >= startLine) {
		return {
			valid: false,
			measuredMl: 0,
			error: 'Ending line after brewing must be lower than the starting line.'
		};
	}

	const startMl = carafeLineToMl(startLine, carafe);
	const endMl = carafeLineToMl(endLine, carafe);
	const measuredMl = Math.round(startMl - endMl);

	if (measuredMl <= 0) {
		return { valid: false, measuredMl: 0, error: 'Measured difference is too small.' };
	}

	return { valid: true, measuredMl };
}

export function computeVolumeCalibration(
	pouredMl: number,
	leftoverMl: number
): CalibrationCalculation {
	if (!Number.isFinite(pouredMl) || !Number.isFinite(leftoverMl)) {
		return { valid: false, measuredMl: 0, error: 'Enter valid numeric amounts.' };
	}
	if (pouredMl <= 0) {
		return { valid: false, measuredMl: 0, error: 'Starting milk poured must be greater than 0.' };
	}
	if (leftoverMl < 0) {
		return { valid: false, measuredMl: 0, error: 'Leftover milk cannot be negative.' };
	}
	if (leftoverMl >= pouredMl) {
		return {
			valid: false,
			measuredMl: 0,
			error: 'Leftover milk must be less than the starting amount poured.'
		};
	}

	return {
		valid: true,
		measuredMl: Math.round(pouredMl - leftoverMl)
	};
}

export function computeWeightCalibration(
	beforeGrams: number,
	afterGrams: number,
	density = 1.03
): CalibrationCalculation {
	if (!Number.isFinite(beforeGrams) || !Number.isFinite(afterGrams)) {
		return { valid: false, measuredMl: 0, error: 'Enter valid weights in grams.' };
	}
	if (beforeGrams <= 0) {
		return { valid: false, measuredMl: 0, error: 'Before weight must be greater than 0 g.' };
	}
	if (afterGrams < 0) {
		return { valid: false, measuredMl: 0, error: 'After weight cannot be negative.' };
	}
	if (afterGrams >= beforeGrams) {
		return {
			valid: false,
			measuredMl: 0,
			error: 'Weight after brewing must be less than weight before brewing.'
		};
	}

	const usedGrams = beforeGrams - afterGrams;
	const measuredMl = gramsToMl(usedGrams, density);
	if (measuredMl <= 0) {
		return { valid: false, measuredMl: 0, error: 'Measured milk difference is too small.' };
	}

	return { valid: true, measuredMl };
}

export function mergeCalibration(
	existing: SizeMeasurement,
	measuredMl: number,
	mode: CalibrationMergeMode,
	nowIso = new Date().toISOString()
): SizeMeasurement {
	const safeMeasured = Math.max(1, Math.round(measuredMl));

	if (mode === 'average' && existing.calibrated && existing.calibrationCount > 0) {
		const totalWeight = existing.calibrationCount + 1;
		const averaged = Math.round(
			(existing.ml * existing.calibrationCount + safeMeasured) / totalWeight
		);
		return {
			ml: averaged,
			calibrated: true,
			calibrationCount: totalWeight,
			lastCalibratedAt: nowIso
		};
	}

	return {
		ml: safeMeasured,
		calibrated: true,
		calibrationCount: existing.calibrated ? existing.calibrationCount + 1 : 1,
		lastCalibratedAt: nowIso
	};
}
