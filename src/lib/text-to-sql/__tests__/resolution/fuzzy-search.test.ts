import { describe, expect, it } from 'vitest';
import { fuzzySearch } from '../../resolution/fuzzy-search';

describe('fuzzySearch', () => {
	it('ranks the engineering school above unrelated schools', () => {
		const ranked = fuzzySearch('engineering', [
			{ value: 'School of Humanities', searchText: 'School of Humanities' },
			{
				id: 3,
				value: 'George R. Brown School of Engineering',
				searchText: 'George R. Brown School of Engineering'
			}
		]);
		expect(ranked[0].value).toContain('Engineering');
		if (ranked[1]) {
			expect(ranked[0].score).toBeLessThan(ranked[1].score);
		}
	});

	it('returns lower scores for better matches', () => {
		const ranked = fuzzySearch('computer science', [
			{ value: 'History', searchText: 'History' },
			{ value: 'Computer Science', searchText: 'Computer Science' }
		]);
		expect(ranked[0].value).toBe('Computer Science');
	});
});
