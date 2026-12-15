import { describe, expect, it } from 'vitest';
import { createDefaultCarafes } from '$lib/data/defaults';
import {
	computeLineCalibration,
	computeVolumeCalibration,
	computeWeightCalibration,
	mergeCalibration
} from '$lib/utils/calibration';

describe('calibration engine', () => {
	const carafes = createDefaultCarafes();

	it('computes carafe line calibration from 1–5/MAX marks', () => {
		// Line 4 (200 ml) down to Line 1.5 (75 ml) = 125 ml
		expect(computeLineCalibration(4, 1.5, carafes.hot)).toEqual({ valid: true, measuredMl: 125 });
		expect(computeLineCalibration(2, 3, carafes.hot).valid).toBe(false);
	});

	it('computes volume calibration delta and rejects invalid leftover', () => {
		expect(computeVolumeCalibration(200, 75)).toEqual({ valid: true, measuredMl: 125 });
		expect(computeVolumeCalibration(100, 120).valid).toBe(false);
		expect(computeVolumeCalibration(0, 0).valid).toBe(false);
	});

	it('computes kitchen scale calibration using milk density', () => {
		// 350g before - 220g after = 130g milk / 1.03 = 126 ml
		const res = computeWeightCalibration(350, 220, 1.03);
		expect(res.valid).toBe(true);
		expect(res.measuredMl).toBe(126);
		expect(computeWeightCalibration(200, 200, 1.03).valid).toBe(false);
	});

	it('supports replace and rolling average merge modes', () => {
		const initial = { ml: 120, calibrated: false, calibrationCount: 0 };
		const first = mergeCalibration(initial, 130, 'average', '2026-12-15T00:00:00Z');
		// First calibration replaces uncalibrated estimate
		expect(first.ml).toBe(130);
		expect(first.calibrated).toBe(true);
		expect(first.calibrationCount).toBe(1);

		const averaged = mergeCalibration(first, 140, 'average', '2026-12-15T01:00:00Z');
		expect(averaged.ml).toBe(135);
		expect(averaged.calibrationCount).toBe(2);

		const replaced = mergeCalibration(averaged, 150, 'replace', '2026-12-15T02:00:00Z');
		expect(replaced.ml).toBe(150);
		expect(replaced.calibrationCount).toBe(3);
	});
});
