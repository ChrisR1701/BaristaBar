import { describe, expect, it } from 'vitest';
import {
	DRINK_SIZE_SCALES,
	getDrinkVisualSpec,
	getOuterOutlineSizes
} from '$lib/utils/drinkVisual';

describe('getOuterOutlineSizes', () => {
	it('returns strictly larger sizes ordered outermost to innermost', () => {
		expect(getOuterOutlineSizes('S')).toEqual(['XL', 'L', 'M']);
		expect(getOuterOutlineSizes('M')).toEqual(['XL', 'L']);
		expect(getOuterOutlineSizes('L')).toEqual(['XL']);
		expect(getOuterOutlineSizes('XL')).toEqual([]);
	});

	it('has monotonically increasing visual scales from S to XL', () => {
		expect(DRINK_SIZE_SCALES.S).toBeLessThan(DRINK_SIZE_SCALES.M);
		expect(DRINK_SIZE_SCALES.M).toBeLessThan(DRINK_SIZE_SCALES.L);
		expect(DRINK_SIZE_SCALES.L).toBeLessThan(DRINK_SIZE_SCALES.XL);
		expect(DRINK_SIZE_SCALES.XL).toBe(1);
	});
});

describe('getDrinkVisualSpec', () => {
	it('maps built-in hot drinks to authentic cafe glassware and layer styles', () => {
		expect(
			getDrinkVisualSpec({
				id: 'cappuccino',
				name: 'Cappuccino',
				carafe: 'hot',
				frothLevel: 'dense'
			})
		).toMatchObject({
			vessel: 'cappuccino-cup',
			layerStyle: 'classic',
			isIced: false
		});

		expect(
			getDrinkVisualSpec({
				id: 'latte-macchiato',
				name: 'Latte Macchiato',
				carafe: 'hot',
				frothLevel: 'creamy'
			})
		).toMatchObject({
			vessel: 'latte-glass',
			layerStyle: 'macchiato',
			isIced: false
		});

		expect(
			getDrinkVisualSpec({
				id: 'flat-white',
				name: 'Flat White',
				carafe: 'hot',
				frothLevel: 'light'
			})
		).toMatchObject({
			vessel: 'flat-white-cup',
			layerStyle: 'classic',
			isIced: false
		});

		expect(
			getDrinkVisualSpec({
				id: 'cortado',
				name: 'Cortado',
				carafe: 'hot',
				frothLevel: 'light'
			})
		).toMatchObject({
			vessel: 'cortado-glass',
			layerStyle: 'classic',
			isIced: false
		});

		expect(
			getDrinkVisualSpec({
				id: 'espresso-macchiato',
				name: 'Espresso Macchiato',
				carafe: 'hot',
				frothLevel: 'creamy'
			})
		).toMatchObject({
			vessel: 'demitasse',
			layerStyle: 'espresso-macchiato',
			isIced: false
		});

		expect(
			getDrinkVisualSpec({
				id: 'hot-milk',
				name: 'Hot Milk',
				carafe: 'hot',
				frothLevel: 'none'
			})
		).toMatchObject({
			vessel: 'mug',
			layerStyle: 'milk-only',
			isIced: false,
			espressoRatio: 0
		});
	});

	it('maps iced and cool-carafe drinks to the iced glass with isIced=true', () => {
		expect(
			getDrinkVisualSpec({
				id: 'iced-latte-macchiato',
				name: 'Iced Latte Macchiato',
				carafe: 'cool',
				frothLevel: 'creamy',
				iceGrams: 120
			})
		).toMatchObject({
			vessel: 'iced-glass',
			layerStyle: 'macchiato',
			isIced: true
		});

		expect(
			getDrinkVisualSpec({
				id: 'cold-milk',
				name: 'Cold Milk',
				carafe: 'cool',
				frothLevel: 'light'
			})
		).toMatchObject({
			vessel: 'iced-glass',
			layerStyle: 'milk-only',
			isIced: true,
			espressoRatio: 0
		});
	});

	it('matches custom drinks across any machine by name keywords and falls back cleanly', () => {
		expect(
			getDrinkVisualSpec({
				id: 'custom-vanilla-latte',
				name: 'Vanilla Oat Latte',
				carafe: 'hot',
				frothLevel: 'light'
			})
		).toMatchObject({
			vessel: 'latte-glass',
			layerStyle: 'blended',
			isIced: false
		});

		expect(
			getDrinkVisualSpec({
				id: 'custom-iced-mocha',
				name: 'Iced Mocha',
				carafe: 'hot',
				frothLevel: 'creamy',
				iceGrams: 90
			})
		).toMatchObject({
			vessel: 'iced-glass',
			layerStyle: 'classic',
			isIced: true
		});

		expect(
			getDrinkVisualSpec({
				id: 'custom-breve',
				name: 'Cafe Breve',
				carafe: 'hot',
				frothLevel: 'creamy'
			})
		).toMatchObject({
			vessel: 'mug',
			layerStyle: 'classic',
			isIced: false
		});
	});
});
