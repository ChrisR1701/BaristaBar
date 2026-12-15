import { describe, expect, it } from 'vitest';
import { createDefaultDrinks, createDefaultMaintenanceTasks } from '$lib/data/defaults';
import {
	adaptMaintenanceTasksForMilkSystem,
	createMachineProfileFromPreset,
	DEFAULT_MACHINE_PRESET_ID,
	getBrandForPreset,
	getBrandMeta,
	getMachinePreset,
	getPresetsForBrand,
	isDrinkSupportedByMachine,
	isDrinkSupportedByPreset,
	MACHINE_BRANDS,
	MACHINE_PRESETS
} from '$lib/data/machines';

describe('coffee machine presets & profile helpers', () => {
	it('provides manual-verified presets covering dual-carafe, single-carafe, and intake-tube systems', () => {
		const systems = new Set(MACHINE_PRESETS.map((p) => p.milkSystem));
		expect(systems.has('dual-carafe')).toBe(true);
		expect(systems.has('single-carafe')).toBe(true);
		expect(systems.has('intake-tube')).toBe(true);

		const duo = createMachineProfileFromPreset(DEFAULT_MACHINE_PRESET_ID);
		expect(duo.machine.brand).toBe("De'Longhi");
		expect(duo.machine.name).toBe('Magnifica Duo');
		expect(duo.carafes.hot.maxMl).toBe(345);
		expect(duo.defaultDisplayMode).toBe('lines');

		// Split Magnifica Evo (220 ml) vs Magnifica Plus (345 ml) + legacy alias support
		const evo = createMachineProfileFromPreset('delonghi-magnifica-evo');
		expect(evo.carafes.hot.maxMl).toBe(220);
		expect(evo.machine.milkSystem).toBe('single-carafe');

		const plus = createMachineProfileFromPreset('delonghi-magnifica-plus');
		expect(plus.carafes.hot.maxMl).toBe(345);
		expect(getMachinePreset('delonghi-magnifica-single').id).toBe('delonghi-magnifica-plus');

		// Split Rivelia Hot (200 ml single) vs Rivelia + Cool Kit (200 / 450 ml dual)
		const riveliaHot = createMachineProfileFromPreset('delonghi-rivelia-hot');
		expect(riveliaHot.machine.milkSystem).toBe('single-carafe');
		expect(riveliaHot.carafes.hot.maxMl).toBe(200);

		const riveliaCool = createMachineProfileFromPreset('delonghi-rivelia');
		expect(riveliaCool.machine.milkSystem).toBe('dual-carafe');
		expect(riveliaCool.carafes.hot.maxMl).toBe(200);
		expect(riveliaCool.carafes.cool.maxMl).toBe(450);

		// Philips LatteGo 2200–4400 vs 5500 (Hot & Iced on single 260 ml carafe)
		const philips = createMachineProfileFromPreset('philips-lattego');
		expect(philips.machine.milkSystem).toBe('single-carafe');
		expect(philips.machine.grinderDial).toEqual({ min: 1, max: 12, step: 1, settlingBrews: 3 });
		expect(philips.carafes.hot.maxMl).toBe(260);
		expect(philips.defaultDisplayMode).toBe('ml');

		// Jura E8 (1–7 P.A.G.2), Jura Z10 (electronic P.R.G.), Siemens Integral (700 ml), Melitta/Krups (1–5)
		expect(createMachineProfileFromPreset('jura-e8-s8').machine.grinderDial.max).toBe(7);
		expect(createMachineProfileFromPreset('jura-z10').machine.grinderDial.electronic).toBe(true);
		expect(createMachineProfileFromPreset('siemens-eq700-integral').carafes.hot.maxMl).toBe(700);
		expect(createMachineProfileFromPreset('siemens-eq700-integral').machine.milkSystem).toBe(
			'single-carafe'
		);

		const tube = createMachineProfileFromPreset('milk-tube-universal');
		expect(tube.machine.milkSystem).toBe('intake-tube');
		expect(tube.machine.directFromCarton).toBe(true);
		expect(tube.machine.grinderDial.max).toBe(5);
	});

	it('groups presets cleanly by brand and provides milk guides for every preset', () => {
		expect(MACHINE_BRANDS.length).toBeGreaterThanOrEqual(6);

		for (const brand of MACHINE_BRANDS) {
			const presets = getPresetsForBrand(brand.id);
			expect(presets.length).toBeGreaterThan(0);
			expect(getBrandMeta(brand.id).id).toBe(brand.id);
		}

		const brandIds = new Set(MACHINE_BRANDS.map((b) => b.id));
		for (const preset of MACHINE_PRESETS) {
			expect(brandIds.has(preset.brandId)).toBe(true);
			expect(getBrandForPreset(preset.id)).toBe(preset.brandId);
			expect(preset.milkGuide.mechanism.length).toBeGreaterThan(10);
			expect(preset.milkGuide.cleaning.length).toBeGreaterThan(10);
			expect(preset.milkGuide.tip.length).toBeGreaterThan(10);
		}
	});

	it('filters drink menus accurately per coffee machine while preserving custom drinks', () => {
		const allDrinks = createDefaultDrinks();
		const byId = (id: string) => allDrinks.find((d) => d.id === id)!;

		// Magnifica Evo includes MyLatte & Cappuccino, excludes Cortado & Iced drinks
		const evo = createMachineProfileFromPreset('delonghi-magnifica-evo').machine;
		expect(isDrinkSupportedByMachine(byId('mylatte'), evo)).toBe(true);
		expect(isDrinkSupportedByMachine(byId('cappuccino'), evo)).toBe(true);
		expect(isDrinkSupportedByMachine(byId('cortado'), evo)).toBe(false);
		expect(isDrinkSupportedByMachine(byId('iced-cappuccino'), evo)).toBe(false);

		// Magnifica Plus includes Cortado, Espresso Macchiato & Cappuccino Mix, excludes MyLatte & Iced
		const plus = createMachineProfileFromPreset('delonghi-magnifica-plus').machine;
		expect(isDrinkSupportedByMachine(byId('cortado'), plus)).toBe(true);
		expect(isDrinkSupportedByMachine(byId('espresso-macchiato'), plus)).toBe(true);
		expect(isDrinkSupportedByMachine(byId('cappuccino-mix'), plus)).toBe(true);
		expect(isDrinkSupportedByMachine(byId('mylatte'), plus)).toBe(false);
		expect(isDrinkSupportedByMachine(byId('iced-cappuccino'), plus)).toBe(false);

		// Philips LatteGo 5500 supports iced milk drinks even on a single carafe!
		const philips5500 = createMachineProfileFromPreset('philips-lattego-5500').machine;
		expect(isDrinkSupportedByMachine(byId('iced-cappuccino'), philips5500)).toBe(true);
		expect(isDrinkSupportedByMachine(byId('iced-latte-macchiato'), philips5500)).toBe(true);
		expect(isDrinkSupportedByPreset(byId('iced-cappuccino'), 'philips-lattego')).toBe(false);

		// Custom user drinks are always supported regardless of preset
		const customDrink = { ...byId('cappuccino'), id: 'custom-dirty-chai', isCustom: true };
		expect(isDrinkSupportedByMachine(customDrink, evo)).toBe(true);
	});

	it('adapts milk care tasks cleanly when switching milk systems without losing non-milk tasks', () => {
		const baseTasks = createDefaultMaintenanceTasks('2026-12-15T00:00:00Z');

		const singleTasks = adaptMaintenanceTasksForMilkSystem(baseTasks, 'single-carafe');
		expect(singleTasks.some((t) => t.category === 'cool-carafe')).toBe(false);
		expect(singleTasks.find((t) => t.category === 'hot-carafe')?.name).toBe(
			'Milk Carafe Thorough Clean'
		);
		expect(singleTasks.some((t) => t.category === 'descale')).toBe(true);

		const tubeTasks = adaptMaintenanceTasksForMilkSystem(singleTasks, 'intake-tube');
		expect(tubeTasks.some((t) => t.category === 'cool-carafe')).toBe(false);
		expect(tubeTasks.find((t) => t.category === 'hot-carafe')?.name).toBe(
			'Milk Tube & Frother System Clean'
		);

		const restoredDual = adaptMaintenanceTasksForMilkSystem(tubeTasks, 'dual-carafe');
		expect(restoredDual.some((t) => t.category === 'cool-carafe')).toBe(true);
		expect(restoredDual.some((t) => t.category === 'hot-carafe')).toBe(true);
	});
});
