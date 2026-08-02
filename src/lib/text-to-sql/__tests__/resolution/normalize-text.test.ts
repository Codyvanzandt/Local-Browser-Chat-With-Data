import { describe, expect, it } from 'vitest';
import { normalizeText } from '../../resolution/normalize-text';

describe('normalizeText', () => {
	it('lowercases and trims text', () => {
		expect(normalizeText('  Young Faculty  ')).toBe('young faculty');
	});

	it('removes accents and punctuation', () => {
		expect(normalizeText('Café!!!')).toBe('cafe');
	});

	it('collapses repeated whitespace', () => {
		expect(normalizeText('computer   science')).toBe('computer science');
	});
});
