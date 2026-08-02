import { describe, expect, it } from 'vitest';
import { applyClarification } from '../../pipeline/apply-clarification';
import type { Candidate, Resolution } from '../../types';

describe('applyClarification', () => {
	const resolutions: Resolution[] = [
		{
			status: 'ambiguous',
			text: 'Michael Wong',
			type: 'faculty',
			candidates: [
				{ id: 1003, value: 'Michael Wong', score: 0.1 },
				{ id: 1004, value: 'Michael Wong', score: 0.12 }
			]
		},
		{
			status: 'resolved',
			text: 'engineering',
			type: 'school',
			kind: 'value',
			id: 3,
			value: 'George R. Brown School of Engineering'
		}
	];

	const candidate: Candidate = {
		id: 1003,
		value: 'Michael Wong',
		score: 0.1,
		context: { department_name: 'Computer Science' }
	};

	it('replaces only the matching ambiguous mention', () => {
		const updated = applyClarification(resolutions, 'Michael Wong', 'faculty', candidate);
		expect(updated[0]).toMatchObject({
			status: 'resolved',
			kind: 'value',
			id: 1003,
			value: 'Michael Wong'
		});
		expect(updated[1]).toEqual(resolutions[1]);
	});

	it('leaves other ambiguous mentions unchanged when text or type do not match', () => {
		const updated = applyClarification(resolutions, 'Other Person', 'faculty', candidate);
		expect(updated[0].status).toBe('ambiguous');
	});
});
