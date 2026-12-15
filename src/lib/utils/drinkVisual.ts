import { DRINK_SIZES, type DrinkRecipe, type DrinkSize } from '$lib/types/domain';

export type DrinkVesselType =
	| 'cappuccino-cup'
	| 'latte-glass'
	| 'flat-white-cup'
	| 'cortado-glass'
	| 'demitasse'
	| 'mug'
	| 'iced-glass';

export type DrinkLayerStyle =
	| 'classic'
	| 'macchiato'
	| 'blended'
	| 'milk-only'
	| 'espresso-macchiato';

export interface DrinkVisualSpec {
	vessel: DrinkVesselType;
	layerStyle: DrinkLayerStyle;
	isIced: boolean;
	/** Relative vertical height ratios (0..1) inside the beverage fill region */
	espressoRatio: number;
	milkRatio: number;
	foamRatio: number;
}

/**
 * Nested visual cup scale per machine size (anchored to the bottom baseline).
 * XL = 1.0 fills the full graphic; smaller sizes scale down cleanly inside the dotted outlines.
 */
export const DRINK_SIZE_SCALES: Record<DrinkSize, number> = {
	S: 0.56,
	M: 0.71,
	L: 0.85,
	XL: 1.0
};

/**
 * Returns ONLY the sizes strictly larger than `selectedSize`, ordered outermost -> innermost
 * so dotted outlines render neatly around the active filled cup (none below it; XL has none).
 */
export function getOuterOutlineSizes(selectedSize: DrinkSize): DrinkSize[] {
	const idx = DRINK_SIZES.indexOf(selectedSize);
	if (idx < 0 || idx >= DRINK_SIZES.length - 1) return [];
	return DRINK_SIZES.slice(idx + 1).reverse();
}

/**
 * Resolves the authentic café vessel and coffee/milk/foam layer proportions for any drink
 * (built-in or custom) so the same visual works cleanly across every coffee machine.
 */
export function getDrinkVisualSpec(
	drink: Pick<DrinkRecipe, 'id' | 'name' | 'carafe' | 'frothLevel' | 'iceGrams'>
): DrinkVisualSpec {
	const id = drink.id.toLowerCase();
	const name = drink.name.toLowerCase();
	const isIced =
		drink.carafe === 'cool' ||
		Boolean(drink.iceGrams && drink.iceGrams > 0) ||
		id.startsWith('iced-') ||
		id === 'cold-milk' ||
		name.includes('iced') ||
		name.includes('cold');

	const foamForLevel = (level: DrinkRecipe['frothLevel']) => {
		if (level === 'none') return 0.04;
		if (level === 'light') return 0.12;
		if (level === 'creamy') return 0.22;
		return 0.34;
	};

	// Pure milk drinks (Hot Milk / Cold Milk)
	if (id === 'hot-milk' || id === 'cold-milk' || (name.includes('milk') && !name.includes('coffee') && !name.includes('latte') && !name.includes('espresso') && !name.includes('cappuccino'))) {
		const foam = foamForLevel(drink.frothLevel);
		return {
			vessel: isIced ? 'iced-glass' : 'mug',
			layerStyle: 'milk-only',
			isIced,
			espressoRatio: 0,
			milkRatio: 1 - foam,
			foamRatio: foam
		};
	}

	// Espresso Macchiato (demitasse cup, rich espresso + foam dollop)
	if (id === 'espresso-macchiato' || (name.includes('espresso') && name.includes('macchiato'))) {
		return {
			vessel: isIced ? 'iced-glass' : 'demitasse',
			layerStyle: 'espresso-macchiato',
			isIced,
			espressoRatio: 0.72,
			milkRatio: 0.06,
			foamRatio: 0.22
		};
	}

	// Cortado (compact tumbler glass, ~50/50 bold espresso & warm milk)
	if (id === 'cortado' || name.includes('cortado')) {
		return {
			vessel: isIced ? 'iced-glass' : 'cortado-glass',
			layerStyle: 'classic',
			isIced,
			espressoRatio: 0.48,
			milkRatio: 0.38,
			foamRatio: 0.14
		};
	}

	// Latte Macchiato (tall latte glass, iconic 3-layer: milk -> espresso heart -> foam)
	if (id.includes('latte-macchiato') || (name.includes('latte') && name.includes('macchiato'))) {
		return {
			vessel: isIced ? 'iced-glass' : 'latte-glass',
			layerStyle: 'macchiato',
			isIced,
			espressoRatio: 0.24,
			milkRatio: 0.52,
			foamRatio: 0.24
		};
	}

	// MyLatte (tall latte glass, generous creamy milk + espresso)
	if (id === 'mylatte' || name.includes('mylatte')) {
		return {
			vessel: isIced ? 'iced-glass' : 'latte-glass',
			layerStyle: 'blended',
			isIced,
			espressoRatio: 0.25,
			milkRatio: 0.55,
			foamRatio: 0.2
		};
	}

	// Cappuccino Mix (wide cappuccino cup, blended milk+espresso + creamy top)
	if (id === 'cappuccino-mix' || name.includes('cappuccino mix')) {
		return {
			vessel: isIced ? 'iced-glass' : 'cappuccino-cup',
			layerStyle: 'blended',
			isIced,
			espressoRatio: 0.32,
			milkRatio: 0.44,
			foamRatio: 0.24
		};
	}

	// Cappuccino / Iced Cappuccino (classic wide cappuccino cup or iced glass, thick foam dome)
	if (id.includes('cappuccino') || name.includes('cappuccino')) {
		return {
			vessel: isIced ? 'iced-glass' : 'cappuccino-cup',
			layerStyle: 'classic',
			isIced,
			espressoRatio: 0.3,
			milkRatio: 0.36,
			foamRatio: 0.34
		};
	}

	// Flat White / Iced Flat White (modern tulip cup, bold espresso + velvety thin microfoam)
	if (id.includes('flat-white') || name.includes('flat white')) {
		return {
			vessel: isIced ? 'iced-glass' : 'flat-white-cup',
			layerStyle: 'classic',
			isIced,
			espressoRatio: 0.36,
			milkRatio: 0.5,
			foamRatio: 0.14
		};
	}

	// Caffelatte / Latte / Iced Caffelatte (tall latte glass or café mug, milk-forward + light foam)
	if (id.includes('caffelatte') || name.includes('caffelatte') || name.includes('latte')) {
		return {
			vessel: isIced ? 'iced-glass' : 'latte-glass',
			layerStyle: 'blended',
			isIced,
			espressoRatio: 0.22,
			milkRatio: 0.64,
			foamRatio: 0.14
		};
	}

	// Generic fallback for any custom drink
	const foam = foamForLevel(drink.frothLevel);
	return {
		vessel: isIced ? 'iced-glass' : 'mug',
		layerStyle: 'classic',
		isIced,
		espressoRatio: 0.3,
		milkRatio: Math.max(0.2, 0.7 - foam),
		foamRatio: foam
	};
}
