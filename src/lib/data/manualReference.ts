export interface MilkCompatibilityRow {
	type: string;
	detail: string;
	hotOk: boolean;
	coolOk: boolean;
	note: string;
}

export interface BlackCoffeeSpec {
	name: string;
	defaultMl: number;
	rangeMl: string;
	notes: string;
}

/**
 * Official De'Longhi Magnifica Duo (ECAM33X.8Y) milk compatibility chart (Manual pp. 33, 36, 72).
 */
export const MILK_COMPATIBILITY_TABLE: readonly MilkCompatibilityRow[] = [
	{
		type: 'Whole Cow’s Milk',
		detail: '> 3.5% fat · 5°C',
		hotOk: true,
		coolOk: false,
		note: 'Great hot; avoid in LatteCrema Cool (fat prevents cold microfoam).'
	},
	{
		type: 'Semi-Skimmed Milk',
		detail: '1.5–1.8% fat · 5°C',
		hotOk: true,
		coolOk: false,
		note: 'Great hot; not recommended for LatteCrema Cool.'
	},
	{
		type: 'Skimmed Milk',
		detail: '< 0.5% fat · 5°C',
		hotOk: true,
		coolOk: true,
		note: 'Only cow’s milk officially recommended for LatteCrema Cool.'
	},
	{
		type: 'Soya Drink',
		detail: 'Barista · 5°C',
		hotOk: true,
		coolOk: true,
		note: 'Recommended for both Hot and Cool carafes.'
	},
	{
		type: 'Almond Drink',
		detail: 'Barista · 5°C',
		hotOk: true,
		coolOk: true,
		note: 'Recommended for both Hot and Cool carafes.'
	},
	{
		type: 'Oat Drink',
		detail: 'Barista · 5°C',
		hotOk: true,
		coolOk: true,
		note: 'Recommended for both Hot and Cool carafes.'
	}
] as const;

/**
 * Official De'Longhi Magnifica Duo non-milk beverage volumes (Manual p. 42).
 */
export const BLACK_COFFEE_SPECS: readonly BlackCoffeeSpec[] = [
	{ name: 'Espresso', defaultMl: 40, rangeMl: '20 – 180 ml', notes: 'Single shot; programmable via My' },
	{ name: '2× Espresso', defaultMl: 80, rangeMl: '40 + 40 ml', notes: 'Twin extraction' },
	{ name: 'Coffee', defaultMl: 180, rangeMl: '100 – 270 ml', notes: 'Long black style' },
	{ name: 'Filter Coffee', defaultMl: 160, rangeMl: '115 – 250 ml', notes: 'Lighter, drip-style brew' },
	{ name: 'Americano', defaultMl: 150, rangeMl: '70 – 480 ml', notes: 'Espresso topped with hot water' },
	{ name: 'Hot Water', defaultMl: 250, rangeMl: '20 – 420 ml', notes: 'Tea or cup pre-warming' }
] as const;
