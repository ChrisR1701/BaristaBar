import { describe, expect, it } from 'vitest';
import { createDefaultCarafes, createDefaultDrinks } from '$lib/data/defaults';
import { createMachineProfileFromPreset, DEFAULT_MACHINE_PRESET_ID } from '$lib/data/machines';
import {
	applyCommunityCalibrations,
	buildCommunityPayload,
	buildGitHubReportUrl,
	CALIBRATION_REPORT_MARKER,
	getFinishLineOptions,
	type CommunityCalibrationDataset
} from '$lib/utils/communityCalibration';

describe('community calibration utilities', () => {
	const carafes = createDefaultCarafes();
	const drinks = createDefaultDrinks();
	const { machine } = createMachineProfileFromPreset(DEFAULT_MACHINE_PRESET_ID);

	it('generates 0.5-line finishing options from 5.5 down to Empty', () => {
		const options = getFinishLineOptions(carafes.hot);
		expect(options.length).toBe(12);
		expect(options[0]).toMatchObject({
			endLine: 5.5,
			usedLines: 0.5,
			shortLabel: '5.5'
		});

		const line3 = options.find((o) => o.endLine === 3);
		expect(line3).toEqual({
			endLine: 3,
			label: 'Line 3',
			shortLabel: '3',
			usedLines: 3,
			usedMl: 172
		});

		const empty = options[options.length - 1];
		expect(empty).toEqual({
			endLine: 0,
			label: 'Empty',
			shortLabel: 'Empty',
			usedLines: 6,
			usedMl: 345
		});
	});

	it('builds a structured payload and pre-filled GitHub Issue URL with JSON marker', () => {
		const cap = drinks.find((d) => d.id === 'cappuccino')!;
		const payload = buildCommunityPayload({
			machine,
			carafe: carafes.hot,
			drink: cap,
			size: 'L',
			endLine: 4,
			frothDial: 'MAX',
			milkType: 'dairy'
		});

		expect(payload).toMatchObject({
			schemaVersion: 1,
			machinePresetId: DEFAULT_MACHINE_PRESET_ID,
			drinkId: 'cappuccino',
			size: 'L',
			startLine: 6,
			endLine: 4,
			usedLines: 2,
			usedMl: 115,
			frothDial: 'MAX',
			milkType: 'dairy'
		});

		const url = buildGitHubReportUrl(payload);
		const parsed = new URL(url);
		expect(parsed.origin).toBe('https://github.com');
		expect(parsed.pathname).toBe('/ChrisR1701/BaristaPilot/issues/new');
		expect(parsed.searchParams.get('labels')).toBe('calibration-report');
		expect(parsed.searchParams.get('title')).toContain('Cappuccino (L) = 2 lines');

		const body = parsed.searchParams.get('body') ?? '';
		expect(body).toContain(`<!-- ${CALIBRATION_REPORT_MARKER} -->`);
		expect(body).toContain('"drinkId": "cappuccino"');
		expect(body).toContain('"usedLines": 2');
	});

	it('applies community dataset only to uncalibrated sizes for the matching machine', () => {
		const dataset: CommunityCalibrationDataset = {
			schemaVersion: 1,
			updatedAt: '2026-12-17T00:00:00Z',
			machines: {
				[DEFAULT_MACHINE_PRESET_ID]: {
					cappuccino: {
						M: { ml: 95, usedLines: 2, reports: 4, updatedAt: '2026-12-17T00:00:00Z' },
						// XL is already calibrated locally (130 ml), so community value must not overwrite it
						XL: { ml: 150, usedLines: 3, reports: 10, updatedAt: '2026-12-17T00:00:00Z' }
					}
				}
			}
		};

		const { drinks: merged, updatedCount } = applyCommunityCalibrations(
			drinks,
			DEFAULT_MACHINE_PRESET_ID,
			dataset
		);
		expect(updatedCount).toBe(1);

		const cap = merged.find((d) => d.id === 'cappuccino')!;
		expect(cap.sizes.M.calibrated).toBe(true);
		expect(cap.sizes.M.ml).toBe(95);
		expect(cap.sizes.M.calibrationCount).toBe(4);
		expect(cap.sizes.XL.ml).toBe(130);

		const mismatch = applyCommunityCalibrations(drinks, 'some-other-machine', dataset);
		expect(mismatch.updatedCount).toBe(0);
	});
});
