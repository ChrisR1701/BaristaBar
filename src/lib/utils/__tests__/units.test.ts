import { describe, expect, it } from 'vitest';
import {
	formatVolume,
	fromDisplayVolume,
	gramsToMl,
	mlToOz,
	ozToMl,
	toDisplayVolume
} from '$lib/utils/units';

describe('units utilities', () => {
	it('converts ml to fl oz and back accurately', () => {
		expect(mlToOz(100)).toBe(3.4);
		expect(mlToOz(280)).toBe(9.5);
		expect(ozToMl(4)).toBe(118);
	});

	it('formats volumes cleanly in ml and fl oz', () => {
		expect(formatVolume(125.4, 'ml')).toBe('125 ml');
		expect(formatVolume(125, 'oz')).toBe('4.2 fl oz');
	});

	it('converts display input values safely', () => {
		expect(toDisplayVolume(150, 'ml')).toBe(150);
		expect(toDisplayVolume(150, 'oz')).toBe(5.1);
		expect(fromDisplayVolume(5, 'oz')).toBe(148);
		expect(fromDisplayVolume(-10, 'ml')).toBe(0);
	});

	it('converts milk weight grams to ml using milk density', () => {
		expect(gramsToMl(103, 1.03)).toBe(100);
		expect(gramsToMl(150, 1.0)).toBe(150);
		expect(gramsToMl(0, 1.03)).toBe(0);
	});
});
