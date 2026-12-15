import {
	ROAST_LEVEL_OPTIONS,
	type GrinderDialSpec,
	type GrinderVerdict,
	type RoastLevel,
	type ShotCrema,
	type ShotFlowSpeed,
	type ShotPuck,
	type ShotTaste
} from '$lib/types/domain';

export const DEFAULT_GRINDER_DIAL: GrinderDialSpec = {
	min: 1,
	max: 7,
	step: 0.5,
	settlingBrews: 3
};

export const GRINDER_MIN = DEFAULT_GRINDER_DIAL.min;
export const GRINDER_MAX = DEFAULT_GRINDER_DIAL.max;
export const GRINDER_SETTLING_BREWS = DEFAULT_GRINDER_DIAL.settlingBrews;

export const TARGET_SHOT_MIN_SEC = 18;
export const TARGET_SHOT_MAX_SEC = 26;

export interface ShotDiagnosisInput {
	currentSetting: number;
	aromaLevel: 1 | 2 | 3 | 4 | 5;
	flow: ShotFlowSpeed;
	crema: ShotCrema;
	taste: ShotTaste;
	puck?: ShotPuck;
	shotSeconds?: number | null;
	settlingBrewsRemaining?: number;
	dial?: GrinderDialSpec;
}

export interface ShotDiagnosisResult {
	verdict: GrinderVerdict;
	/** Extraction score: negative = under-extracted (too coarse), positive = over-extracted (too fine) */
	score: number;
	recommendedSetting: number;
	deltaClicks: number;
	headline: string;
	summary: string;
	actionStep: string;
	secondaryTip?: string;
	waitForSettling: boolean;
	atDialLimit: boolean;
}

export interface ShotTimeEvaluation {
	zone: 'very-fast' | 'slightly-fast' | 'sweet-spot' | 'slightly-slow' | 'very-slow';
	label: string;
	score: number;
}

export function clampGrinderSetting(
	value: number,
	dial: GrinderDialSpec = DEFAULT_GRINDER_DIAL
): number {
	const mid = dial.min + (dial.max - dial.min) / 2;
	const safeVal = Number.isFinite(value) ? value : mid;
	const clamped = Math.min(dial.max, Math.max(dial.min, safeVal));
	const step = dial.step === 1 ? 1 : 0.5;
	const snapped = Math.round((clamped - dial.min) / step) * step + dial.min;
	return Math.round(Math.min(dial.max, Math.max(dial.min, snapped)) * 10) / 10;
}

export function formatGrinderSetting(
	value: number,
	dial: GrinderDialSpec = DEFAULT_GRINDER_DIAL
): string {
	const safe = clampGrinderSetting(value, dial);
	return Number.isInteger(safe) ? `${safe}` : safe.toFixed(1);
}

export function getRoastPreset(roastLevel: RoastLevel) {
	return (
		ROAST_LEVEL_OPTIONS.find((r) => r.id === roastLevel) ??
		ROAST_LEVEL_OPTIONS[1]
	);
}

/**
 * Scales the roast starting dial cleanly to any machine's grinder range
 * (e.g. 1–7 De'Longhi, 1–12 Philips, 1–6 Jura/Siemens).
 */
export function getRoastSuggestedDial(
	roastLevel: RoastLevel,
	dial: GrinderDialSpec = DEFAULT_GRINDER_DIAL
): number {
	const preset = getRoastPreset(roastLevel);
	if (dial.min === 1 && dial.max === 7 && dial.step === 0.5) {
		return preset.suggestedDial;
	}
	const normalized = (preset.suggestedDial - 1) / 6; // 0..1 on the reference 1–7 scale
	const scaled = dial.min + normalized * (dial.max - dial.min);
	return clampGrinderSetting(scaled, dial);
}

export function getDialStops(dial: GrinderDialSpec = DEFAULT_GRINDER_DIAL): number[] {
	const stops: number[] = [];
	const start = Math.round(dial.min);
	const end = Math.round(dial.max);
	for (let i = start; i <= end; i++) {
		stops.push(i);
	}
	return stops;
}

export function evaluateShotTime(seconds: number): ShotTimeEvaluation {
	if (seconds < 15) {
		return { zone: 'very-fast', label: 'Too fast (< 15 s)', score: -2 };
	}
	if (seconds < TARGET_SHOT_MIN_SEC) {
		return { zone: 'slightly-fast', label: 'Slightly fast (15–17 s)', score: -1 };
	}
	if (seconds <= TARGET_SHOT_MAX_SEC) {
		return { zone: 'sweet-spot', label: 'Sweet spot (18–26 s)', score: 0 };
	}
	if (seconds <= 31) {
		return { zone: 'slightly-slow', label: 'Slightly slow (27–31 s)', score: 1 };
	}
	return { zone: 'very-slow', label: 'Too slow / choking (> 31 s)', score: 2 };
}

/**
 * Evaluates espresso extraction signals on a conical/ceramic burr grinder
 * (min = finest, max = coarsest) and recommends at most 1 full click per adjustment.
 */
export function diagnoseShot(input: ShotDiagnosisInput): ShotDiagnosisResult {
	const dial = input.dial ?? DEFAULT_GRINDER_DIAL;
	const current = clampGrinderSetting(input.currentSetting, dial);
	const settling = Math.max(0, Math.round(input.settlingBrewsRemaining ?? 0));
	const waitForSettling = settling > 0;
	const targetSettling = Math.max(1, dial.settlingBrews);

	const flowScore = input.flow === 'gushing' ? -2 : input.flow === 'slow' ? 2 : 0;
	const cremaScore = input.crema === 'pale-thin' ? -1.5 : input.crema === 'dark-hollow' ? 1.5 : 0;
	const tasteScore = input.taste === 'sour-watery' ? -2 : input.taste === 'bitter-harsh' ? 2 : 0;
	const puckScore =
		input.puck === 'dry-crumbly' ? -0.5 : input.puck === 'muddy' ? 0.5 : 0;

	const hasTimer =
		typeof input.shotSeconds === 'number' &&
		Number.isFinite(input.shotSeconds) &&
		input.shotSeconds > 0;
	const timeEval = hasTimer ? evaluateShotTime(input.shotSeconds!) : null;
	const timeScore = timeEval ? timeEval.score : 0;

	const totalScore = Math.round((flowScore + cremaScore + tasteScore + puckScore + timeScore) * 10) / 10;

	// Detect strong conflicting cues
	const flowTasteConflict =
		(input.flow === 'slow' && input.taste === 'sour-watery') ||
		(input.flow === 'gushing' && input.taste === 'bitter-harsh');

	if (flowTasteConflict) {
		const isSlowSour = input.flow === 'slow' && input.taste === 'sour-watery';
		return {
			verdict: 'mixed',
			score: totalScore,
			recommendedSetting: current,
			deltaClicks: 0,
			headline: 'Mixed Signals — Hold Dial Steady',
			summary: isSlowSour
				? 'Slow flow with sour taste usually points to uneven extraction (channeling), a very light/dense roast, or low brew temperature rather than too coarse a grind.'
				: 'Fast flow with bitter taste often comes from very dark/oily beans, high aroma dose, or bitter-sour confusion.',
			actionStep: isSlowSour
				? `Keep the dial at ${formatGrinderSetting(current, dial)} for now. Try bumping aroma or temperature up, or rinse the brew unit if flow stays uneven.`
				: `Keep the dial at ${formatGrinderSetting(current, dial)} and try lowering coffee aroma by 1 bean first, or step slightly finer if crema is also pale.`,
			secondaryTip:
				`If you recently changed the grinder, pull ${targetSettling} shots so retained grounds clear before chasing taste.`,
			waitForSettling,
			atDialLimit: false
		};
	}

	// Sweet spot check
	if (Math.abs(totalScore) < 1.5) {
		const slightNote =
			totalScore !== 0 && timeEval && timeEval.zone !== 'sweet-spot'
				? `Time was ${timeEval.label.toLowerCase()}, but taste and flow are right on target — trust your cup.`
				: 'Flow, crema, and taste are well balanced.';
		return {
			verdict: 'sweet-spot',
			score: totalScore,
			recommendedSetting: current,
			deltaClicks: 0,
			headline: 'Sweet Spot — Dialed In!',
			summary: slightNote,
			actionStep: `Keep your grinder locked at setting ${formatGrinderSetting(current, dial)} for this bag.`,
			secondaryTip:
				'As beans age over 2–3 weeks they degas and flow slightly faster — nudge 1 small step finer if shots speed up later.',
			waitForSettling: false,
			atDialLimit: false
		};
	}

	const needsFiner = totalScore < 0;
	const fineStep = dial.step;
	const strongStep = dial.step === 1 ? 1 : 1;
	const magnitude = Math.abs(totalScore) >= 3.5 ? strongStep : fineStep;
	const rawTarget = needsFiner ? current - magnitude : current + magnitude;
	const recommendedSetting = clampGrinderSetting(rawTarget, dial);
	const deltaClicks = Math.round((recommendedSetting - current) * 10) / 10;
	const atDialLimit = deltaClicks === 0;

	const reasons: string[] = [];
	if (needsFiner) {
		if (input.flow === 'gushing') reasons.push('fast/gushing flow');
		if (input.crema === 'pale-thin') reasons.push('pale, thin crema');
		if (input.taste === 'sour-watery') reasons.push('sour or watery taste');
		if (timeEval && timeEval.score < 0) reasons.push(`short ${Math.round(input.shotSeconds!)} s pour`);
	} else {
		if (input.flow === 'slow') reasons.push('slow drips');
		if (input.crema === 'dark-hollow') reasons.push('dark/hollow crema');
		if (input.taste === 'bitter-harsh') reasons.push('bitter or harsh taste');
		if (timeEval && timeEval.score > 0) reasons.push(`long ${Math.round(input.shotSeconds!)} s pour`);
	}

	const reasonText =
		reasons.length > 0
			? `Your ${reasons.join(', ')} indicate ${needsFiner ? 'under-extraction (grind is too coarse)' : 'over-extraction (grind is too fine)'}.`
			: needsFiner
				? 'Signs point to under-extraction (grind is too coarse).'
				: 'Signs point to over-extraction (grind is too fine).';

	if (atDialLimit) {
		return {
			verdict: needsFiner ? 'finer' : 'coarser',
			score: totalScore,
			recommendedSetting: current,
			deltaClicks: 0,
			headline: needsFiner ? `Already at Finest (${dial.min})` : `Already at Coarsest (${dial.max})`,
			summary: reasonText,
			actionStep: needsFiner
				? input.aromaLevel < 5
					? `The dial is already at ${dial.min}. Increase Coffee Aroma from ${input.aromaLevel}/5 to ${input.aromaLevel + 1}/5 beans for a larger dose and richer body.`
					: `The dial is at ${dial.min} and aroma is maxed. Use fresher medium/medium-dark beans or a slightly shorter espresso volume.`
				: input.aromaLevel > 1
					? `The dial is already at ${dial.max}. Lower Coffee Aroma from ${input.aromaLevel}/5 to ${input.aromaLevel - 1}/5 beans to reduce resistance and bitterness.`
					: `The dial is at ${dial.max} and aroma is at minimum. Check that beans aren’t overly oily and rinse the brew unit.`,
			secondaryTip: `Never force the grinder dial past its ${dial.min} or ${dial.max} stops.`,
			waitForSettling,
			atDialLimit: true
		};
	}

	const clickLabel = Math.abs(deltaClicks) === 1 ? '1 click' : '½ click';
	const directionWord = needsFiner ? 'finer' : 'coarser';
	const arrowDirection = needsFiner ? `toward ${dial.min}` : `toward ${dial.max}`;

	return {
		verdict: needsFiner ? 'finer' : 'coarser',
		score: totalScore,
		recommendedSetting,
		deltaClicks,
		headline: `Turn ${clickLabel} ${directionWord} (${formatGrinderSetting(current, dial)} → ${formatGrinderSetting(recommendedSetting, dial)})`,
		summary: reasonText,
		actionStep: `ONLY while the grinder is actively running, turn the dial ${clickLabel} ${arrowDirection} to ${formatGrinderSetting(recommendedSetting, dial)}. Then brew ${targetSettling} coffees before adjusting again.`,
		secondaryTip:
			waitForSettling
				? `Heads up: you still have ${settling} settling ${settling === 1 ? 'brew' : 'brews'} left from your last dial change. Wait until the chute clears before turning again.`
				: `Small adjustments avoid choking the brew unit — let ${targetSettling} shots settle so old grounds clear the chute.`,
		waitForSettling,
		atDialLimit: false
	};
}
