import type {
	CarafeConfig,
	CarafeId,
	DrinkRecipe,
	DrinkSize,
	MachineProfile,
	MilkSystemType
} from '$lib/types/domain';
import { carafeLineToMl, getSortedNotches } from '$lib/utils/carafe';

export const GITHUB_REPO = 'ChrisR1701/BaristaPilot';
export const CALIBRATION_REPORT_MARKER = 'baristapilot-calibration-v1';

/**
 * Optional serverless relay endpoint (e.g. Cloudflare Worker) for 1-click background submission.
 * When empty, community reports open a 100% pre-filled GitHub Issue with zero typing required.
 */
export const COMMUNITY_SUBMIT_ENDPOINT = '';

export type CommunityMilkType = 'dairy' | 'plant';

export interface FinishLineOption {
	endLine: number;
	label: string;
	shortLabel: string;
	usedLines: number;
	usedMl: number;
}

export interface CommunityCalibrationPayload {
	schemaVersion: 1;
	machinePresetId: string;
	machineBrand: string;
	machineName: string;
	milkSystem: MilkSystemType;
	carafeId: CarafeId;
	carafeMaxMl: number;
	carafeNotchCount: number;
	drinkId: string;
	drinkName: string;
	size: DrinkSize;
	startLine: number;
	endLine: number;
	usedLines: number;
	usedMl: number;
	frothDial: 'MIN' | 'MED' | 'MAX';
	milkType: CommunityMilkType;
}

export interface CommunityVerifiedEntry {
	ml: number;
	usedLines: number;
	reports: number;
	updatedAt: string;
}

export interface CommunityCalibrationDataset {
	schemaVersion: 1;
	updatedAt: string;
	machines: Record<string, Record<string, Partial<Record<DrinkSize, CommunityVerifiedEntry>>>>;
}

export function formatLineNumber(line: number): string {
	if (line <= 0) return 'Empty';
	return Number.isInteger(line) ? `Line ${line}` : `Line ${line.toFixed(1)}`;
}

/**
 * Generates tactile 0.5-line finishing-stop options from the highest mark below MAX down to Empty.
 * Example for a 5-notch carafe (MAX = 6): 5.5, 5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1, 0.5, Empty.
 */
export function getFinishLineOptions(carafe: CarafeConfig): FinishLineOption[] {
	const notches = getSortedNotches(carafe);
	const maxLine = notches.length + 1;
	const options: FinishLineOption[] = [];

	// Step down in practical 0.5-line increments from (maxLine - 0.5) down to 0
	for (let step = maxLine * 2 - 1; step >= 0; step--) {
		const endLine = step / 2;
		const usedLines = Math.round((maxLine - endLine) * 10) / 10;
		const endMl = endLine <= 0 ? 0 : carafeLineToMl(endLine, carafe);
		const usedMl = Math.max(5, Math.round(carafe.maxMl - endMl));
		const shortLabel =
			endLine === 0 ? 'Empty' : Number.isInteger(endLine) ? `${endLine}` : endLine.toFixed(1);
		const label =
			endLine === 0
				? 'Empty'
				: Number.isInteger(endLine)
					? `Line ${endLine}`
					: `${Math.floor(endLine)}.5`;

		options.push({
			endLine,
			label,
			shortLabel,
			usedLines,
			usedMl
		});
	}

	return options;
}

export function buildCommunityPayload(params: {
	machine: MachineProfile;
	carafe: CarafeConfig;
	drink: DrinkRecipe;
	size: DrinkSize;
	endLine: number;
	frothDial: 'MIN' | 'MED' | 'MAX';
	milkType: CommunityMilkType;
}): CommunityCalibrationPayload {
	const notches = getSortedNotches(params.carafe);
	const startLine = notches.length + 1;
	const clampedEnd = Math.max(0, Math.min(startLine - 0.5, Math.round(params.endLine * 2) / 2));
	const usedLines = Math.round((startLine - clampedEnd) * 10) / 10;
	const endMl = clampedEnd <= 0 ? 0 : carafeLineToMl(clampedEnd, params.carafe);
	const usedMl = Math.max(5, Math.round(params.carafe.maxMl - endMl));

	return {
		schemaVersion: 1,
		machinePresetId: params.machine.presetId,
		machineBrand: params.machine.brand,
		machineName: params.machine.name,
		milkSystem: params.machine.milkSystem,
		carafeId: params.carafe.id,
		carafeMaxMl: params.carafe.maxMl,
		carafeNotchCount: notches.length,
		drinkId: params.drink.id,
		drinkName: params.drink.name,
		size: params.size,
		startLine,
		endLine: clampedEnd,
		usedLines,
		usedMl,
		frothDial: params.frothDial,
		milkType: params.milkType
	};
}

export function buildGitHubReportUrl(payload: CommunityCalibrationPayload): string {
	const machineLabel =
		payload.machineBrand &&
		payload.machineBrand !== 'Custom' &&
		payload.machineBrand !== 'Universal'
			? `${payload.machineBrand} ${payload.machineName}`
			: payload.machineName;

	const title = `[Calibration] ${machineLabel}: ${payload.drinkName} (${payload.size}) = ${payload.usedLines} lines`;
	const finishLabel = formatLineNumber(payload.endLine);
	const milkLabel = payload.milkType === 'dairy' ? 'Dairy' : 'Oat / Plant';

	const body = [
		`### Pour Report`,
		``,
		`| Field | Value |`,
		`| :--- | :--- |`,
		`| **Machine** | ${machineLabel} (\`${payload.machinePresetId}\`) |`,
		`| **Drink** | ${payload.drinkName} (**${payload.size}**) |`,
		`| **Carafe** | ${payload.carafeId === 'hot' ? 'Hot' : 'Cool'} (${payload.carafeMaxMl} ml, ${payload.carafeNotchCount} lines) |`,
		`| **Drop** | MAX to **${finishLabel}** (**${payload.usedLines} lines**, ~${payload.usedMl} ml) |`,
		`| **Froth Dial** | ${payload.frothDial} |`,
		`| **Milk Type** | ${milkLabel} |`,
		``,
		`<!-- ${CALIBRATION_REPORT_MARKER} -->`,
		'```json',
		JSON.stringify(payload, null, 2),
		'```'
	].join('\n');

	const params = new URLSearchParams({
		labels: 'calibration-report',
		title,
		body
	});

	return `https://github.com/${GITHUB_REPO}/issues/new?${params.toString()}`;
}

export async function submitCommunityReport(
	payload: CommunityCalibrationPayload,
	endpointUrl = COMMUNITY_SUBMIT_ENDPOINT
): Promise<{ mode: 'api' | 'github-issue'; ok: boolean; url?: string; error?: string }> {
	if (endpointUrl) {
		try {
			const res = await fetch(endpointUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});
			if (!res.ok) {
				return { mode: 'api', ok: false, error: `Server responded with ${res.status}` };
			}
			return { mode: 'api', ok: true };
		} catch (err) {
			return {
				mode: 'api',
				ok: false,
				error: err instanceof Error ? err.message : 'Network request failed'
			};
		}
	}

	return {
		mode: 'github-issue',
		ok: true,
		url: buildGitHubReportUrl(payload)
	};
}

/**
 * Merges community-verified measurements into uncalibrated drink sizes for the active machine.
 * Never overwrites a size that the user has already calibrated locally.
 */
export function applyCommunityCalibrations(
	drinks: DrinkRecipe[],
	machinePresetId: string,
	dataset: CommunityCalibrationDataset
): { drinks: DrinkRecipe[]; updatedCount: number } {
	const machineEntries = dataset.machines?.[machinePresetId];
	if (!machineEntries) {
		return { drinks, updatedCount: 0 };
	}

	let updatedCount = 0;
	const next = drinks.map((drink) => {
		const drinkEntries = machineEntries[drink.id];
		if (!drinkEntries) return drink;

		let changed = false;
		const nextSizes = { ...drink.sizes };

		for (const size of ['S', 'M', 'L', 'XL'] as const) {
			const verified = drinkEntries[size];
			const current = drink.sizes[size];
			if (
				verified &&
				typeof verified.ml === 'number' &&
				verified.ml > 0 &&
				!current.calibrated
			) {
				nextSizes[size] = {
					ml: Math.round(verified.ml),
					calibrated: true,
					calibrationCount: Math.max(1, verified.reports ?? 1),
					lastCalibratedAt: verified.updatedAt
				};
				changed = true;
				updatedCount++;
			}
		}

		return changed ? { ...drink, sizes: nextSizes } : drink;
	});

	return { drinks: next, updatedCount };
}
