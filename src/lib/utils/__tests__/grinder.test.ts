import { describe, expect, it } from 'vitest';
import {
	clampGrinderSetting,
	diagnoseShot,
	evaluateShotTime,
	formatGrinderSetting,
	getRoastPreset
} from '$lib/utils/grinder';

describe('grinder dial-in engine', () => {
	it('clamps and formats dial settings to 1–7 in 0.5 increments', () => {
		expect(clampGrinderSetting(0)).toBe(1);
		expect(clampGrinderSetting(9)).toBe(7);
		expect(clampGrinderSetting(3.4)).toBe(3.5);
		expect(formatGrinderSetting(4)).toBe('4');
		expect(formatGrinderSetting(3.5)).toBe('3.5');
	});

	it('evaluates shot extraction times against the 18–26 s sweet spot', () => {
		expect(evaluateShotTime(12).zone).toBe('very-fast');
		expect(evaluateShotTime(16).zone).toBe('slightly-fast');
		expect(evaluateShotTime(22).zone).toBe('sweet-spot');
		expect(evaluateShotTime(29).zone).toBe('slightly-slow');
		expect(evaluateShotTime(36).zone).toBe('very-slow');
	});

	it('recommends finer by 1 click for clearly under-extracted shots', () => {
		const res = diagnoseShot({
			currentSetting: 4,
			aromaLevel: 3,
			flow: 'gushing',
			crema: 'pale-thin',
			taste: 'sour-watery',
			shotSeconds: 13
		});

		expect(res.verdict).toBe('finer');
		expect(res.recommendedSetting).toBe(3);
		expect(res.deltaClicks).toBe(-1);
		expect(res.atDialLimit).toBe(false);
	});

	it('recommends coarser by 1 click for clearly over-extracted shots', () => {
		const res = diagnoseShot({
			currentSetting: 3.5,
			aromaLevel: 3,
			flow: 'slow',
			crema: 'dark-hollow',
			taste: 'bitter-harsh',
			shotSeconds: 34
		});

		expect(res.verdict).toBe('coarser');
		expect(res.recommendedSetting).toBe(4.5);
		expect(res.deltaClicks).toBe(1);
	});

	it('recommends a half-click fine-tune for mild imbalance', () => {
		const res = diagnoseShot({
			currentSetting: 4,
			aromaLevel: 3,
			flow: 'steady',
			crema: 'hazelnut',
			taste: 'sour-watery',
			shotSeconds: 17
		});

		expect(res.verdict).toBe('finer');
		expect(res.recommendedSetting).toBe(3.5);
		expect(res.deltaClicks).toBe(-0.5);
	});

	it('identifies sweet-spot balanced shots', () => {
		const res = diagnoseShot({
			currentSetting: 3.5,
			aromaLevel: 3,
			flow: 'steady',
			crema: 'hazelnut',
			taste: 'balanced',
			puck: 'firm',
			shotSeconds: 23
		});

		expect(res.verdict).toBe('sweet-spot');
		expect(res.recommendedSetting).toBe(3.5);
		expect(res.deltaClicks).toBe(0);
	});

	it('flags mixed signals instead of blindly moving the dial', () => {
		const res = diagnoseShot({
			currentSetting: 4,
			aromaLevel: 3,
			flow: 'slow',
			crema: 'hazelnut',
			taste: 'sour-watery'
		});

		expect(res.verdict).toBe('mixed');
		expect(res.recommendedSetting).toBe(4);
		expect(res.deltaClicks).toBe(0);
	});

	it('handles dial limits gracefully by suggesting aroma adjustments', () => {
		const atFinest = diagnoseShot({
			currentSetting: 1,
			aromaLevel: 3,
			flow: 'gushing',
			crema: 'pale-thin',
			taste: 'sour-watery'
		});
		expect(atFinest.atDialLimit).toBe(true);
		expect(atFinest.recommendedSetting).toBe(1);
		expect(atFinest.actionStep).toContain('4/5');

		const atCoarsest = diagnoseShot({
			currentSetting: 7,
			aromaLevel: 4,
			flow: 'slow',
			crema: 'dark-hollow',
			taste: 'bitter-harsh'
		});
		expect(atCoarsest.atDialLimit).toBe(true);
		expect(atCoarsest.recommendedSetting).toBe(7);
		expect(atCoarsest.actionStep).toContain('3/5');
	});

	it('returns sensible roast starting presets', () => {
		expect(getRoastPreset('light').suggestedDial).toBeLessThan(
			getRoastPreset('dark').suggestedDial
		);
	});

	it('adapts clamping, roast suggestions, and shot diagnosis to 1–12 and 1–6 grinder dials', () => {
		const philipsDial = { min: 1, max: 12, step: 1 as const, settlingBrews: 3 };
		expect(clampGrinderSetting(5.6, philipsDial)).toBe(6);
		expect(clampGrinderSetting(14, philipsDial)).toBe(12);
		expect(formatGrinderSetting(6, philipsDial)).toBe('6');

		const res = diagnoseShot({
			currentSetting: 6,
			aromaLevel: 3,
			flow: 'gushing',
			crema: 'pale-thin',
			taste: 'sour-watery',
			shotSeconds: 12,
			dial: philipsDial
		});
		expect(res.verdict).toBe('finer');
		expect(res.recommendedSetting).toBe(5);
		expect(res.deltaClicks).toBe(-1);

		const atPhilipsMax = diagnoseShot({
			currentSetting: 12,
			aromaLevel: 4,
			flow: 'slow',
			crema: 'dark-hollow',
			taste: 'bitter-harsh',
			dial: philipsDial
		});
		expect(atPhilipsMax.atDialLimit).toBe(true);
		expect(atPhilipsMax.recommendedSetting).toBe(12);
	});
});
