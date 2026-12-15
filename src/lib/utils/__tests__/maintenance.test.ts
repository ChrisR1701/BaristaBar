import { describe, expect, it } from 'vitest';
import { countAttentionTasks, evaluateMaintenanceTask } from '$lib/utils/maintenance';
import type { MaintenanceTask } from '$lib/types/domain';

describe('maintenance engine', () => {
	const baseTime = Date.parse('2026-12-15T12:00:00Z');

	const sampleTask: MaintenanceTask = {
		id: 'hot-clean',
		name: 'Hot Carafe Clean',
		category: 'hot-carafe',
		intervalDays: 4,
		intervalBrews: 8,
		brewsSinceLast: 2,
		lastCompletedAt: '2026-12-14T12:00:00Z', // 1 day ago
		notes: ''
	};

	it('marks task good when well within both day and brew limits', () => {
		const res = evaluateMaintenanceTask(sampleTask, baseTime);
		expect(res.status).toBe('good');
		expect(res.daysElapsed).toBe(1);
		expect(res.daysRemaining).toBe(3);
		expect(res.brewsRemaining).toBe(6);
	});

	it('marks task due-soon when brew count reaches 75%', () => {
		const res = evaluateMaintenanceTask({ ...sampleTask, brewsSinceLast: 6 }, baseTime);
		expect(res.status).toBe('due-soon');
		expect(res.limitingFactor).toBe('brews');
		expect(res.progressPercent).toBe(75);
	});

	it('marks task overdue when days exceed interval', () => {
		const overdueTask: MaintenanceTask = {
			...sampleTask,
			lastCompletedAt: '2026-12-10T12:00:00Z' // 5 days ago > 4 day interval
		};
		const res = evaluateMaintenanceTask(overdueTask, baseTime);
		expect(res.status).toBe('overdue');
		expect(res.progressPercent).toBe(100);
		expect(countAttentionTasks([sampleTask, overdueTask], baseTime)).toEqual({
			overdue: 1,
			dueSoon: 0
		});
	});
});
