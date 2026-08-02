import { beforeEach, describe, expect, it } from 'vitest';
import { resolveMention } from '../../resolution/resolve-mention';
import { resolveStaticDimension } from '../../resolution/resolve-static-dimension';
import { seedLookupCache } from '../fixtures/lookup-cache';
import { semanticConfig } from '../fixtures/semantic-config';
import type { StaticDimensionConfig } from '../../types';

beforeEach(() => {
	seedLookupCache();
});

describe('resolveMention', () => {
	it('resolves young to Assistant Professor', async () => {
		const result = await resolveMention({ text: 'young', type: 'title' }, semanticConfig);
		expect(result).toMatchObject({
			status: 'resolved',
			kind: 'value',
			value: 'Assistant Professor'
		});
	});

	it('resolves faculty as a semantic object', async () => {
		const result = await resolveMention({ text: 'faculty', type: 'faculty' }, semanticConfig);
		expect(result).toMatchObject({ status: 'resolved', kind: 'object' });
	});

	it('resolves engineering to the engineering school', async () => {
		const result = await resolveMention({ text: 'engineering', type: 'school' }, semanticConfig);
		expect(result.status).toBe('resolved');
		if (result.status === 'resolved') {
			expect(result.id).toBe(3);
			expect(result.value).toContain('Engineering');
		}
	});

	it('returns ambiguity for two Michael Wong records', async () => {
		const result = await resolveMention({ text: 'Michael Wong', type: 'faculty' }, semanticConfig);
		expect(result.status).toBe('ambiguous');
		if (result.status === 'ambiguous') {
			expect(result.candidates.length).toBeGreaterThanOrEqual(2);
			expect(result.candidates.every((candidate) => candidate.value === 'Michael Wong')).toBe(true);
		}
	});

	it('resolves a close department misspelling', async () => {
		const result = await resolveMention({ text: 'computer sciense', type: 'department' }, semanticConfig);
		expect(result.status).toBe('resolved');
		if (result.status === 'resolved') {
			expect(result.value).toBe('Computer Science');
		}
	});

	it('returns unresolved for unknown mention types', async () => {
		const result = await resolveMention({ text: 'foo', type: 'unknown' }, semanticConfig);
		expect(result).toMatchObject({ status: 'unresolved', text: 'foo', type: 'unknown' });
	});
});

describe('resolveStaticDimension', () => {
	it('does not confidently resolve unrelated text', () => {
		const dimension = semanticConfig.dimensions.title as StaticDimensionConfig;
		const result = resolveStaticDimension('banana smoothie', 'title', dimension);
		expect(result.status === 'unresolved' || result.status === 'ambiguous').toBe(true);
	});

	it('resolves exact static aliases without fuzzy search', () => {
		const dimension = semanticConfig.dimensions.title as StaticDimensionConfig;
		const result = resolveStaticDimension('junior faculty', 'title', dimension);
		expect(result).toMatchObject({
			status: 'resolved',
			kind: 'value',
			value: 'Assistant Professor'
		});
	});
});
