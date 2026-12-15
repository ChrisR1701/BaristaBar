import { describe, expect, it } from 'vitest';
import { createDefaultCarafes, createDefaultDrinks, createDefaultProfiles } from '$lib/data/defaults';
import {
	calculateCarafePlans,
	carafeLineToMl,
	describeNotchGuidance,
	formatCarafeLineLabel,
	getEffectiveMilkMl,
	mlToCarafeLine
} from '$lib/utils/carafe';

describe('carafe calculation engine', () => {
	const carafes = createDefaultCarafes();
	const drinks = createDefaultDrinks();
	const profile = createDefaultProfiles()[0];

	it('separates Hot and Cool carafe drinks accurately', () => {
		const summary = calculateCarafePlans(
			[
				{ id: '1', drinkId: 'cappuccino', size: 'M', quantity: 1 }, // 120 ml hot
				{ id: '2', drinkId: 'iced-latte-macchiato', size: 'M', quantity: 1 } // 165 ml cool
			],
			drinks,
			carafes,
			profile,
			true
		);

		expect(summary.totalDrinks).toBe(2);
		expect(summary.activeCarafes).toEqual(['hot', 'cool']);
		expect(summary.hot.rawMl).toBe(120);
		expect(summary.hot.bufferMl).toBe(15);
		expect(summary.hot.targetMl).toBe(135);
		expect(summary.hot.status).toBe('optimal');

		expect(summary.cool.rawMl).toBe(165);
		expect(summary.cool.targetMl).toBe(180);
		expect(summary.cool.status).toBe('optimal');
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
		expect(summary.hot.minShortfallMl).toBe(25); // 50 min (Line 1) - 25
	});

	it('triggers overflow and packs into compact refill batches', () => {
		const summary = calculateCarafePlans(
			[{ id: '1', drinkId: 'latte-macchiato', size: 'M', quantity: 3 }], // 3 * 185 = 555 ml
			drinks,
			carafes,
			profile,
			true
		);

		expect(summary.hot.status).toBe('overflow');
		expect(summary.hot.overflowMl).toBe(555 + 15 - 300);
		expect(summary.hot.batches.length).toBe(3);
		expect(summary.hot.batches[0].rawMl).toBe(185);
		expect(summary.hot.batches[0].recommendedPourMl).toBe(200);
	});

	it('packs two medium cappuccinos into one batch and spills the third into batch 2', () => {
		const summary = calculateCarafePlans(
			[{ id: '1', drinkId: 'cappuccino', size: 'M', quantity: 3 }], // 3 * 120 = 360 ml
			drinks,
			carafes,
			profile,
			true
		);

		expect(summary.hot.status).toBe('overflow');
		expect(summary.hot.batches.length).toBe(2);
		expect(summary.hot.batches[0].items.length).toBe(2);
		expect(summary.hot.batches[0].rawMl).toBe(240);
		expect(summary.hot.batches[1].items.length).toBe(1);
		expect(summary.hot.batches[1].rawMl).toBe(120);
	});

	it('converts accurately between ml and DeLonghi 1–5/MAX carafe lines', () => {
		expect(mlToCarafeLine(50, carafes.hot)).toBe(1);
		expect(mlToCarafeLine(125, carafes.hot)).toBe(2.5);
		expect(mlToCarafeLine(300, carafes.hot)).toBe(6);

		expect(carafeLineToMl(1, carafes.hot)).toBe(50);
		expect(carafeLineToMl(3.5, carafes.hot)).toBe(175);
		expect(carafeLineToMl(6, carafes.hot)).toBe(300);

		expect(formatCarafeLineLabel(150, carafes.hot)).toBe('Line 3');
		expect(formatCarafeLineLabel(125, carafes.hot)).toBe('Line 2.5');
		expect(formatCarafeLineLabel(300, carafes.hot)).toBe('MAX');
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

	it('produces clear 1–5 and MAX carafe line guidance text', () => {
		expect(describeNotchGuidance(102, carafes.hot, 'ml')).toContain('Line 2');
		expect(describeNotchGuidance(125, carafes.hot, 'ml')).toContain('halfway between Line 2 and Line 3');
		expect(describeNotchGuidance(296, carafes.hot, 'ml')).toContain('MAX line');
		expect(describeNotchGuidance(340, carafes.hot, 'ml')).toContain('Exceeds MAX');
	});
});
