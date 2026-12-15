import type { MaintenanceTask } from '$lib/types/domain';

export type MaintenanceStatus = 'good' | 'due-soon' | 'overdue';

export interface MaintenanceEvaluation {
	status: MaintenanceStatus;
	progressPercent: number;
	daysElapsed: number;
	daysRemaining: number;
	brewsRemaining: number | null;
	limitingFactor: 'days' | 'brews';
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function evaluateMaintenanceTask(
	task: MaintenanceTask,
	nowMs = Date.now()
): MaintenanceEvaluation {
	const lastMs = Date.parse(task.lastCompletedAt);
	const safeElapsedMs = Number.isFinite(lastMs) ? Math.max(0, nowMs - lastMs) : 0;
	const daysElapsed = Math.floor(safeElapsedMs / MS_PER_DAY);
	const safeIntervalDays = Math.max(1, task.intervalDays);
	const daysRemaining = safeIntervalDays - daysElapsed;
	const dayRatio = safeElapsedMs / (safeIntervalDays * MS_PER_DAY);

	let brewRatio = 0;
	let brewsRemaining: number | null = null;
	if (typeof task.intervalBrews === 'number' && task.intervalBrews > 0) {
		brewsRemaining = task.intervalBrews - task.brewsSinceLast;
		brewRatio = task.brewsSinceLast / task.intervalBrews;
	}

	const limitingFactor: 'days' | 'brews' = brewRatio > dayRatio ? 'brews' : 'days';
	const maxRatio = Math.max(dayRatio, brewRatio);
	const progressPercent = Math.min(100, Math.max(0, Math.round(maxRatio * 100)));

	let status: MaintenanceStatus = 'good';
	if (maxRatio >= 1) {
		status = 'overdue';
	} else if (maxRatio >= 0.75) {
		status = 'due-soon';
	}

	return {
		status,
		progressPercent,
		daysElapsed,
		daysRemaining,
		brewsRemaining,
		limitingFactor
	};
}

export function countAttentionTasks(
	tasks: MaintenanceTask[],
	nowMs = Date.now()
): { overdue: number; dueSoon: number } {
	let overdue = 0;
	let dueSoon = 0;
	for (const task of tasks) {
		const evalResult = evaluateMaintenanceTask(task, nowMs);
		if (evalResult.status === 'overdue') overdue++;
		else if (evalResult.status === 'due-soon') dueSoon++;
	}
	return { overdue, dueSoon };
}
