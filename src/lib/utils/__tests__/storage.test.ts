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
		expect(parsed.state?.carafes.hot.maxMl).toBe(345);
		expect(parsed.state?.carafes.hot.notchesMl).toEqual([58, 115, 173, 230, 288]);

		const coolClean = parsed.state?.maintenanceTasks.find((t) => t.id === 'cool-carafe-clean');
		const hotClean = parsed.state?.maintenanceTasks.find((t) => t.id === 'hot-carafe-clean');
		const dripTray = parsed.state?.maintenanceTasks.find((t) => t.id === 'drip-tray-grounds');
		expect(coolClean?.intervalDays).toBe(1);
		expect(hotClean?.intervalDays).toBe(2);
		expect(dripTray?.intervalDays).toBe(3);
	});

	it('imports legacy backups containing 300 ml carafes, emptyWeightGrams, and lacking grinder/onboarding/displayMode', () => {
		const fresh = createDefaultState('2026-12-15T00:00:00Z');
		expect(fresh.onboardingCompleted).toBe(false);
		expect(fresh.settings.displayMode).toBe('lines');

		const legacyObj = JSON.parse(exportStateJson(fresh));
		legacyObj.carafes.hot.maxMl = 300;
		legacyObj.carafes.hot.minMl = 50;
		legacyObj.carafes.hot.notchesMl = [50, 100, 150, 200, 250];
		legacyObj.carafes.hot.emptyWeightGrams = 225;
		legacyObj.carafes.cool.emptyWeightGrams = 220;
		delete legacyObj.grinder;
		delete legacyObj.machine;
		delete legacyObj.onboardingCompleted;
		delete legacyObj.settings.displayMode;

		const parsed = parseAndValidateImportJson(JSON.stringify(legacyObj));
		expect(parsed.ok).toBe(true);
		expect(parsed.state?.machine.presetId).toBe('delonghi-magnifica-duo');
		expect(parsed.state?.machine.milkSystem).toBe('dual-carafe');
		expect(parsed.state?.carafes.hot.maxMl).toBe(345);
		expect(parsed.state?.carafes.hot.notchesMl).toEqual([58, 115, 173, 230, 288]);
		expect('emptyWeightGrams' in (parsed.state?.carafes.hot ?? {})).toBe(false);
		expect(parsed.state?.grinder.beans.length).toBeGreaterThan(0);
		expect(parsed.state?.grinder.activeBeanId).toBe(parsed.state?.grinder.beans[0].id);
		expect(parsed.state?.onboardingCompleted).toBe(true);
		expect(parsed.state?.settings.displayMode).toBe('lines');
	});

	it('preserves non-DeLonghi machine profiles, 1–12 grinder settings, and custom carafe capacities across round-trips', () => {
		const state = createDefaultState('2026-12-15T00:00:00Z');
		state.machine = {
			id: 'machine-philips-lattego',
			presetId: 'philips-lattego',
			brand: 'Philips',
			name: 'LatteGo (2200–5500)',
			milkSystem: 'single-carafe',
			directFromCarton: false,
			grinderDial: { min: 1, max: 12, step: 1, settlingBrews: 3 },
			notes: '12-step ceramic burr'
		};
		state.carafes.hot = {
			id: 'hot',
			name: 'LatteGo Carafe',
			lidLabel: '2-Part Carafe',
			maxMl: 260,
			minMl: 40,
			bufferMl: 10,
			notchesMl: []
		};
		state.grinder.beans[0].grinderSetting = 10;
		state.settings.displayMode = 'ml';

		const parsed = parseAndValidateImportJson(exportStateJson(state));
		expect(parsed.ok).toBe(true);
		expect(parsed.state?.machine.brand).toBe('Philips');
		expect(parsed.state?.machine.milkSystem).toBe('single-carafe');
		expect(parsed.state?.machine.grinderDial.max).toBe(12);
		expect(parsed.state?.grinder.beans[0].grinderSetting).toBe(10);
		expect(parsed.state?.carafes.hot.maxMl).toBe(260);
		expect(parsed.state?.settings.displayMode).toBe('ml');
	});
});
