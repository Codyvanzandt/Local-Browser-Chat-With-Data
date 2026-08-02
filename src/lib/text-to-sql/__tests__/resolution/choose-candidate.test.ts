import { describe, expect, it } from 'vitest';
import { chooseCandidate } from '../../resolution/choose-candidate';

describe('chooseCandidate', () => {
	it('returns unresolved when there are no candidates', () => {
		expect(chooseCandidate('x', 'title', [], 0.25, 0.1)).toMatchObject({
			status: 'unresolved'
		});
	});

	it('returns ambiguous when the margin is too small', () => {
		const result = chooseCandidate(
			'x',
			'title',
			[
				{ value: 'A', score: 0.1 },
				{ value: 'B', score: 0.12 }
			],
			0.25,
			0.1
		);
		expect(result.status).toBe('ambiguous');
	});

	it('returns resolved when the top score and margin are strong enough', () => {
		const result = chooseCandidate(
			'x',
			'title',
			[
				{ value: 'A', score: 0.1 },
				{ value: 'B', score: 0.3 }
			],
			0.25,
			0.1
		);
		expect(result).toMatchObject({ status: 'resolved', value: 'A' });
	});

	it('returns ambiguous when the top score is too weak', () => {
		const result = chooseCandidate(
			'x',
			'title',
			[{ value: 'A', score: 0.9 }],
			0.25,
			0.1
		);
		expect(result.status).toBe('ambiguous');
	});

	it('returns at most three clarification candidates', () => {
		const result = chooseCandidate(
			'x',
			'title',
			[
				{ value: 'A', score: 0.9 },
				{ value: 'B', score: 0.91 },
				{ value: 'C', score: 0.92 },
				{ value: 'D', score: 0.93 }
			],
			0.25,
			0.1
		);
		if (result.status === 'ambiguous') {
			expect(result.candidates).toHaveLength(3);
		}
	});
});
