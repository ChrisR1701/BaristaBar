import { describe, expect, it } from 'vitest';
import { createDefaultCarafes, createDefaultDrinks, createDefaultProfiles } from '$lib/data/defaults';
import {
	calculateCarafePlans,
	carafeLineToMl,
	describeNotchGuidance,
	formatCarafeLineLabel,
	formatLineAmount,
	getEffectiveMilkMl,
	mlToCarafeLine,
	mlToPourLine,
	roundUpToHalfLine
} from '$lib/utils/carafe';

describe('carafe calculation engine', () => {
	const carafes = createDefaultCarafes();
	const drinks = createDefaultDrinks();
	const profile = createDefaultProfiles()[0];

	it('separates Hot and Cool carafe drinks accurately when calibrated', () => {
		const calibratedDrinks = drinks.map((d) => ({
			...d,
			sizes: {
				S: { ...d.sizes.S, calibrated: true },
				M: { ...d.sizes.M, calibrated: true },
				L: { ...d.sizes.L, calibrated: true },
				XL: { ...d.sizes.XL, calibrated: true }
			}
		}));

		const summary = calculateCarafePlans(
			[
				{ id: '1', drinkId: 'cappuccino', size: 'M', quantity: 1 }, // 86 ml hot
				{ id: '2', drinkId: 'iced-latte-macchiato', size: 'M', quantity: 1 } // 165 ml cool
			],
			calibratedDrinks,
			carafes,
			profile,
			true
		);

		expect(summary.totalDrinks).toBe(2);
		expect(summary.activeCarafes).toEqual(['hot', 'cool']);
		expect(summary.hot.rawMl).toBe(86);
		expect(summary.hot.bufferMl).toBe(15);
		expect(summary.hot.targetMl).toBe(101);
		expect(summary.hot.status).toBe('optimal');

		expect(summary.cool.rawMl).toBe(165);
		expect(summary.cool.targetMl).toBe(180);
		expect(summary.cool.status).toBe('optimal');
	});

	it('switches to Fill-to-MAX unverified mode when a queued drink has not been measured yet', () => {
		const singleSummary = calculateCarafePlans(
			[{ id: '1', drinkId: 'cappuccino', size: 'M', quantity: 1 }],
			drinks,
			carafes,
			profile,
			true
		);

		expect(singleSummary.hot.status).toBe('unverified');
		expect(singleSummary.hot.hasUnverified).toBe(true);
		expect(singleSummary.hot.targetMl).toBe(carafes.hot.maxMl);
		expect(singleSummary.hot.bufferMl).toBe(0);
		expect(singleSummary.hot.segments).toEqual([]);
		expect(singleSummary.hot.singleUnverifiedTarget?.drink.id).toBe('cappuccino');
		expect(singleSummary.hot.singleUnverifiedTarget?.size).toBe('M');

		const multiSummary = calculateCarafePlans(
			[{ id: '1', drinkId: 'cappuccino', size: 'M', quantity: 2 }],
			drinks,
			carafes,
			profile,
			true
		);

		expect(multiSummary.hot.status).toBe('unverified');
		expect(multiSummary.hot.targetMl).toBe(carafes.hot.maxMl);
		expect(multiSummary.hot.singleUnverifiedTarget).toBeNull();

		const overrideProfile = {
			...profile,
			sizeOverrides: { cappuccino: { M: 115 } }
		};
		const overrideSummary = calculateCarafePlans(
			[{ id: '1', drinkId: 'cappuccino', size: 'M', quantity: 1 }],
			drinks,
			carafes,
			overrideProfile,
			true
		);

		expect(overrideSummary.hot.status).toBe('optimal');
		expect(overrideSummary.hot.hasUnverified).toBe(false);
		expect(overrideSummary.hot.targetMl).toBe(130);
	});

	it('flags below-min when a tiny pour falls under Line 1 without buffer', () => {
		const tinyProfile = {
			...profile,
			sizeOverrides: { cappuccino: { S: 25 } }
		};
		const summary = calculateCarafePlans(
			[{ id: '1', drinkId: 'cappuccino', size: 'S', quantity: 1 }], // 25 ml hot override
			drinks,
			carafes,
			tinyProfile,
			false
		);

		expect(summary.hot.status).toBe('below-min');
		expect(summary.hot.minShortfallMl).toBe(33); // 58 min (Line 1) - 25
	});

	it('triggers overflow and packs into compact refill batches', () => {
		const summary = calculateCarafePlans(
			[{ id: '1', drinkId: 'latte-macchiato', size: 'L', quantity: 3 }], // 3 * 173 = 519 ml
			drinks,
			carafes,
			profile,
			true
		);

		expect(summary.hot.status).toBe('overflow');
		expect(summary.hot.overflowMl).toBe(519 + 15 - 345);
		expect(summary.hot.batches.length).toBe(3);
		expect(summary.hot.batches[0].rawMl).toBe(173);
		expect(summary.hot.batches[0].recommendedPourMl).toBe(188);
	});

	it('packs two XL cappuccinos into one batch and spills the third into batch 2', () => {
		const summary = calculateCarafePlans(
			[{ id: '1', drinkId: 'cappuccino', size: 'XL', quantity: 3 }], // 3 * 130 = 390 ml
			drinks,
			carafes,
			profile,
			true
		);

		expect(summary.hot.status).toBe('overflow');
		expect(summary.hot.batches.length).toBe(2);
		expect(summary.hot.batches[0].items.length).toBe(2);
		expect(summary.hot.batches[0].rawMl).toBe(260);
		expect(summary.hot.batches[1].items.length).toBe(1);
		expect(summary.hot.batches[1].rawMl).toBe(130);
	});

	it('converts accurately between ml and 345 ml 1–5/MAX carafe lines', () => {
		expect(mlToCarafeLine(58, carafes.hot)).toBe(1);
		expect(mlToCarafeLine(115, carafes.hot)).toBe(2);
		expect(mlToCarafeLine(345, carafes.hot)).toBe(6);

		expect(carafeLineToMl(1, carafes.hot)).toBe(58);
		expect(carafeLineToMl(2, carafes.hot)).toBe(115);
		expect(carafeLineToMl(6, carafes.hot)).toBe(345);
	});

	it('rounds pour lines up to practical 0.5-line increments (e.g. 2.1 -> 2.5)', () => {
		expect(roundUpToHalfLine(2.0)).toBe(2);
		expect(roundUpToHalfLine(2.04)).toBe(2);
		expect(roundUpToHalfLine(2.1)).toBe(2.5);
		expect(roundUpToHalfLine(2.5)).toBe(2.5);
		expect(roundUpToHalfLine(2.6)).toBe(3);

		// 120 ml on a 345 ml carafe is ~2.09 lines -> rounds up cleanly to 2.5
		expect(mlToPourLine(120, carafes.hot)).toBe(2.5);
		expect(formatCarafeLineLabel(120, carafes.hot)).toBe('Line 2.5');
		expect(formatLineAmount(120, carafes.hot)).toBe('2.5 lines');
		expect(formatLineAmount(58, carafes.hot)).toBe('1 line');
		expect(formatCarafeLineLabel(345, carafes.hot)).toBe('MAX');
		expect(formatLineAmount(345, carafes.hot)).toBe('MAX');
	});

	it('respects profile size overrides', () => {
		const customProfile = {
			...profile,
			sizeOverrides: { cappuccino: { M: 145 } }
		};
		const cap = drinks.find((d) => d.id === 'cappuccino')!;
		const effective = getEffectiveMilkMl(cap, 'M', customProfile);
		expect(effective.ml).toBe(145);
		expect(effective.isProfileOverride).toBe(true);
	});

	it('produces clean whole and half-line guidance text', () => {
		expect(describeNotchGuidance(115, carafes.hot, 'ml')).toContain('Fill right to Line 2');
		expect(describeNotchGuidance(120, carafes.hot, 'ml')).toContain('halfway between Line 2 and Line 3');
		expect(describeNotchGuidance(335, carafes.hot, 'ml')).toContain('MAX line');
		expect(describeNotchGuidance(370, carafes.hot, 'ml')).toContain('Exceeds MAX');
	});

	it('routes all drinks into one container on single-carafe & intake-tube machines and skips overflow in carton mode', () => {
		const singleSummary = calculateCarafePlans(
			[
				{ id: '1', drinkId: 'cappuccino', size: 'M', quantity: 1 },
				{ id: '2', drinkId: 'iced-cappuccino', size: 'M', quantity: 1 }
			],
			drinks,
			carafes,
			profile,
			true,
			{ milkSystem: 'single-carafe' }
		);
		expect(singleSummary.cool.drinkCount).toBe(0);
		expect(singleSummary.hot.drinkCount).toBe(2);
		expect(singleSummary.hot.rawMl).toBe(86 + 115);

		const cartonSummary = calculateCarafePlans(
			[{ id: '1', drinkId: 'latte-macchiato', size: 'XL', quantity: 4 }], // 920 ml total
			drinks,
			carafes,
			profile,
			true,
			{ milkSystem: 'intake-tube', directFromCarton: true }
		);
		expect(cartonSummary.hot.status).toBe('optimal');
		expect(cartonSummary.hot.overflowMl).toBe(0);
		expect(cartonSummary.hot.batches).toEqual([]);
		expect(describeNotchGuidance(cartonSummary.hot.targetMl, carafes.hot, 'ml', true)).toContain(
			'milk carton'
		);
	});
});
