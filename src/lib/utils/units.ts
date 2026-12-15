import type { VolumeUnit } from '$lib/types/domain';

export const ML_PER_FL_OZ = 29.5735;

export function mlToOz(ml: number): number {
	return Math.round((ml / ML_PER_FL_OZ) * 10) / 10;
}

export function ozToMl(oz: number): number {
	return Math.round(oz * ML_PER_FL_OZ);
}

export function toDisplayVolume(ml: number, unit: VolumeUnit): number {
	if (unit === 'oz') {
		return mlToOz(ml);
	}
	return Math.round(ml);
}

export function fromDisplayVolume(value: number, unit: VolumeUnit): number {
	if (!Number.isFinite(value) || value < 0) return 0;
	if (unit === 'oz') {
		return ozToMl(value);
	}
	return Math.round(value);
}

export function formatVolume(ml: number, unit: VolumeUnit): string {
	if (unit === 'oz') {
		return `${mlToOz(ml).toFixed(1)} fl oz`;
	}
	return `${Math.round(ml)} ml`;
}

export function formatShortUnit(unit: VolumeUnit): string {
	return unit === 'oz' ? 'fl oz' : 'ml';
}

export function gramsToMl(grams: number, density = 1.03): number {
	if (!Number.isFinite(grams) || grams <= 0) return 0;
	const safeDensity = density > 0 ? density : 1;
	return Math.round(grams / safeDensity);
}
