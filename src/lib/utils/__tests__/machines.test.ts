import { describe, expect, it } from 'vitest';
import { createDefaultMaintenanceTasks } from '$lib/data/defaults';
import {
	adaptMaintenanceTasksForMilkSystem,
	createMachineProfileFromPreset,
	DEFAULT_MACHINE_PRESET_ID,
	getBrandForPreset,
	getBrandMeta,
	getPresetsForBrand,
	MACHINE_BRANDS,
	MACHINE_PRESETS
} from '$lib/data/machines';

describe('coffee machine presets & profile helpers', () => {
	it('provides valid presets covering dual-carafe, single-carafe, and intake-tube systems', () => {
		const systems = new Set(MACHINE_PRESETS.map((p) => p.milkSystem));
		expect(systems.has('dual-carafe')).toBe(true);
		expect(systems.has('single-carafe')).toBe(true);
		expect(systems.has('intake-tube')).toBe(true);

		const duo = createMachineProfileFromPreset(DEFAULT_MACHINE_PRESET_ID);
		expect(duo.machine.brand).toBe("De'Longhi");
		expect(duo.machine.name).toBe('Magnifica Duo');
		expect(duo.carafes.hot.maxMl).toBe(345);
		expect(duo.defaultDisplayMode).toBe('lines');

		const philips = createMachineProfileFromPreset('philips-lattego');
		expect(philips.machine.milkSystem).toBe('single-carafe');
		expect(philips.machine.grinderDial).toEqual({ min: 1, max: 12, step: 1, settlingBrews: 3 });
		expect(philips.carafes.hot.notchesMl).toEqual([]);
		expect(philips.defaultDisplayMode).toBe('ml');

		const tube = createMachineProfileFromPreset('milk-tube-universal');
		expect(tube.machine.milkSystem).toBe('intake-tube');
		expect(tube.machine.directFromCarton).toBe(true);
		expect(tube.carafes.hot.maxMl).toBe(500);
	});

	it('groups presets cleanly by brand and resolves brand metadata for every preset', () => {
		expect(MACHINE_BRANDS.length).toBeGreaterThanOrEqual(6);

		// Every brand has at least one matching preset
		for (const brand of MACHINE_BRANDS) {
			const presets = getPresetsForBrand(brand.id);
			expect(presets.length).toBeGreaterThan(0);
			expect(getBrandMeta(brand.id).id).toBe(brand.id);
		}

		// Every preset maps back to a valid brand in MACHINE_BRANDS
		const brandIds = new Set(MACHINE_BRANDS.map((b) => b.id));
		for (const preset of MACHINE_PRESETS) {
			expect(brandIds.has(preset.brandId)).toBe(true);
			expect(getBrandForPreset(preset.id)).toBe(preset.brandId);
		}

		expect(getBrandForPreset('delonghi-magnifica-duo')).toBe('delonghi');
		expect(getBrandForPreset('philips-lattego')).toBe('philips');
		expect(getBrandForPreset('jura-e8-s8')).toBe('jura');
		expect(getBrandForPreset('siemens-eq-series')).toBe('siemens-bosch');
		expect(getBrandForPreset('custom-machine')).toBe('custom');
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
