import { describe, expect, it } from 'vitest';
import { createDefaultDrinks, createDefaultMaintenanceTasks } from '$lib/data/defaults';
import {
	adaptMaintenanceTasksForMilkSystem,
	buildEvenNotches,
	createMachineProfileFromPreset,
	DEFAULT_MACHINE_PRESET_ID,
	exportMachineTemplateJson,
	getAllMachinePresets,
	getBrandForPreset,
	getBrandMeta,
	getPresetsForBrand,
	isDrinkSupportedByMachine,
	MACHINE_BRANDS,
	MACHINE_PRESETS,
	parseMachineTemplateJson,
	templateToMachinePreset
} from '$lib/data/machines';
import type { CustomMachineTemplate } from '$lib/types/domain';

function makeSampleTemplate(overrides: Partial<CustomMachineTemplate> = {}): CustomMachineTemplate {
	return {
		id: 'tpl-sample-1',
		brand: 'Philips',
		name: 'LatteGo 5500',
		milkSystem: 'single-carafe',
		directFromCarton: false,
		defaultDisplayMode: 'ml',
		grinderDial: { min: 1, max: 12, step: 1, settlingBrews: 3 },
		waterTankLiters: 1.8,
		beanHopperGrams: 275,
		hotCarafe: {
			id: 'hot',
			name: 'Milk Carafe',
			lidLabel: '260 ml',
			maxMl: 260,
			minMl: 40,
			bufferMl: 10,
			notchesMl: []
		},
		coolCarafe: {
			id: 'cool',
			name: 'Milk Carafe',
			lidLabel: 'Unused',
			maxMl: 260,
			minMl: 40,
			bufferMl: 10,
			notchesMl: []
		},
		supportedDrinkIds: ['cappuccino', 'latte-macchiato', 'iced-cappuccino'],
		supportsColdMilk: true,
		milkNotes: '2-part tubeless carafe.',
		createdAt: '2026-12-15T00:00:00Z',
		updatedAt: '2026-12-15T00:00:00Z',
		...overrides
	};
}

describe('coffee machine presets & custom template creator', () => {
	it('ships with De’Longhi Magnifica Duo as the sole built-in preset alongside Custom templates', () => {
		expect(MACHINE_PRESETS).toHaveLength(1);
		expect(MACHINE_PRESETS[0].id).toBe(DEFAULT_MACHINE_PRESET_ID);
		expect(MACHINE_BRANDS.map((b) => b.id)).toEqual(['delonghi', 'custom']);
		expect(getBrandMeta('delonghi').name).toBe("De'Longhi");
		expect(getBrandMeta('custom').name).toBe('My Custom Machines');

		const duo = createMachineProfileFromPreset(DEFAULT_MACHINE_PRESET_ID);
		expect(duo.machine.brand).toBe("De'Longhi");
		expect(duo.machine.name).toBe('Magnifica Duo');
		expect(duo.machine.milkSystem).toBe('dual-carafe');
		expect(duo.carafes.hot.maxMl).toBe(345);
		expect(duo.defaultDisplayMode).toBe('lines');
	});

	it('converts custom templates into full machine presets and filters drinks accurately', () => {
		const tpl = makeSampleTemplate();
		const preset = templateToMachinePreset(tpl);
		expect(preset.brandId).toBe('custom');
		expect(preset.isCustomTemplate).toBe(true);
		expect(preset.shortTag).toContain('260 ml');
		expect(preset.shortTag).toContain('1–12');

		expect(getAllMachinePresets([tpl])).toHaveLength(2);
		expect(getPresetsForBrand('custom', [tpl])).toHaveLength(1);
		expect(getBrandForPreset(tpl.id, [tpl])).toBe('custom');

		const applied = createMachineProfileFromPreset(tpl.id, [tpl]);
		expect(applied.machine.name).toBe('LatteGo 5500');
		expect(applied.machine.grinderDial.max).toBe(12);
		expect(applied.carafes.hot.maxMl).toBe(260);

		const allDrinks = createDefaultDrinks();
		const byId = (id: string) => allDrinks.find((d) => d.id === id)!;

		// Single-carafe custom template with iced milk support enabled
		expect(isDrinkSupportedByMachine(byId('cappuccino'), applied.machine, [tpl])).toBe(true);
		expect(isDrinkSupportedByMachine(byId('iced-cappuccino'), applied.machine, [tpl])).toBe(true);
		expect(isDrinkSupportedByMachine(byId('cortado'), applied.machine, [tpl])).toBe(false);

		// Custom drinks are always visible
		const customDrink = { ...byId('cappuccino'), id: 'custom-oat-flat-white', isCustom: true };
		expect(isDrinkSupportedByMachine(customDrink, applied.machine, [tpl])).toBe(true);
	});

	it('generates evenly spaced carafe notches and round-trips template JSON export/import', () => {
		expect(buildEvenNotches(300, 5)).toEqual([50, 100, 150, 200, 250]);
		expect(buildEvenNotches(345, 5)).toEqual([58, 115, 173, 230, 288]);
		expect(buildEvenNotches(300, 0)).toEqual([]);

		const tubeTpl = makeSampleTemplate({
			id: 'tpl-jura-z10',
			brand: 'Jura',
			name: 'Z10',
			milkSystem: 'intake-tube',
			directFromCarton: true,
			grinderDial: { min: 1, max: 6, step: 1, settlingBrews: 2, electronic: true }
		});
		const json = exportMachineTemplateJson(tubeTpl);
		const parsed = parseMachineTemplateJson(json);
		expect(parsed.ok).toBe(true);
		expect(parsed.template?.brand).toBe('Jura');
		expect(parsed.template?.name).toBe('Z10');
		expect(parsed.template?.milkSystem).toBe('intake-tube');
		expect(parsed.template?.directFromCarton).toBe(true);
		expect(parsed.template?.grinderDial.electronic).toBe(true);

		expect(parseMachineTemplateJson('{not valid').ok).toBe(false);
		expect(parseMachineTemplateJson('{}').ok).toBe(false);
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
