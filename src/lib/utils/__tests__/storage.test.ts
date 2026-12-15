import { describe, expect, it } from 'vitest';
import { createDefaultState } from '$lib/data/defaults';
import { exportStateJson, parseAndValidateImportJson } from '$lib/utils/storage';

describe('storage serialization & backup validation', () => {
	it('round-trips valid AppState JSON cleanly', () => {
		const state = createDefaultState('2026-12-15T00:00:00Z');
		state.settings.themeMode = 'light';
		const raw = exportStateJson(state);
		const parsed = parseAndValidateImportJson(raw);

		expect(parsed.ok).toBe(true);
		expect(parsed.state?.settings.themeMode).toBe('light');
		expect(parsed.state?.settings.unit).toBe('ml');
		expect(parsed.state?.drinks.length).toBe(state.drinks.length);
	});

	it('rejects malformed JSON and invalid schemas safely', () => {
		expect(parseAndValidateImportJson('{not valid json').ok).toBe(false);
		expect(parseAndValidateImportJson(JSON.stringify({ schemaVersion: 99 })).ok).toBe(false);
		expect(
			parseAndValidateImportJson(JSON.stringify({ schemaVersion: 1, drinks: [] })).ok
		).toBe(false);
	});

	it('upgrades untouched legacy carafe & maintenance defaults to manual specs', () => {
		const legacy = createDefaultState('2026-12-15T00:00:00Z');
		legacy.carafes.hot.maxMl = 280;
		legacy.carafes.hot.minMl = 40;
		legacy.carafes.hot.notchesMl = [100, 200];
		legacy.maintenanceTasks = legacy.maintenanceTasks
			.filter((t) => t.id !== 'drip-tray-grounds' && t.id !== 'water-tank-clean')
			.map((t) =>
				t.id === 'hot-carafe-clean' || t.id === 'cool-carafe-clean'
					? { ...t, intervalDays: 3 }
					: t
			);

		const parsed = parseAndValidateImportJson(exportStateJson(legacy));
		expect(parsed.ok).toBe(true);
		expect(parsed.state?.carafes.hot.maxMl).toBe(300);
		expect(parsed.state?.carafes.hot.notchesMl).toEqual([50, 100, 150, 200, 250]);

		const coolClean = parsed.state?.maintenanceTasks.find((t) => t.id === 'cool-carafe-clean');
		const hotClean = parsed.state?.maintenanceTasks.find((t) => t.id === 'hot-carafe-clean');
		const dripTray = parsed.state?.maintenanceTasks.find((t) => t.id === 'drip-tray-grounds');
		expect(coolClean?.intervalDays).toBe(1);
		expect(hotClean?.intervalDays).toBe(2);
		expect(dripTray?.intervalDays).toBe(3);
	});
});
