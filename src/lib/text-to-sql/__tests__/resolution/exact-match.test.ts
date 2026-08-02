import { describe, expect, it } from 'vitest';
import { exactMatch } from '../../resolution/exact-match';

describe('exactMatch', () => {
	it('matches case-insensitively after normalization', () => {
		expect(exactMatch('Young', ['young faculty'])).toBe(false);
		expect(exactMatch('Young', ['young'])).toBe(true);
	});

	it('matches canonical values with punctuation differences', () => {
		expect(exactMatch('Assistant Professor!', ['Assistant Professor'])).toBe(true);
	});
});
