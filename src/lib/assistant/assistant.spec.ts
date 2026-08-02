import { readFileSync } from 'node:fs';
import { describe, expect, it, beforeEach } from 'vitest';
import { parseSemanticConfig } from './load-semantic-layer';
import { resolveMention, resolveStaticDimension, chooseCandidate, fuzzySearch } from './resolution';
import { clearLookupCache, setLookupCache } from './lookup-cache';
import { stubExtract } from './model';
import { validateSql } from './sql-validation';
import type { SemanticConfig, StaticDimensionConfig } from './types';

const yaml = readFileSync('static/semantic-layer.yaml', 'utf8');
const config = parseSemanticConfig(yaml) as SemanticConfig;

beforeEach(() => {
	clearLookupCache();
	setLookupCache('school', [
		{ id: 1, value: 'School of Humanities', searchText: 'School of Humanities' },
		{ id: 2, value: 'Wiess School of Natural Sciences', searchText: 'Wiess School of Natural Sciences' },
		{
			id: 3,
			value: 'George R. Brown School of Engineering',
			searchText: 'George R. Brown School of Engineering'
		}
	]);
	setLookupCache('department', [
		{
			id: 30,
			value: 'Computer Science',
			searchText: 'Computer Science',
			context: { school_name: 'George R. Brown School of Engineering' }
		},
		{
			id: 10,
			value: 'History',
			searchText: 'History',
			context: { school_name: 'School of Humanities' }
		},
		{
			id: 20,
			value: 'Chemistry',
			searchText: 'Chemistry',
			context: { school_name: 'Wiess School of Natural Sciences' }
		}
	]);
	setLookupCache('faculty', [
		{
			id: 1003,
			value: 'Michael Wong',
			searchText: 'Michael Wong mwong.cs@example.edu',
			context: {
				title: 'Professor',
				department_name: 'Computer Science',
				school_name: 'George R. Brown School of Engineering'
			}
		},
		{
			id: 1004,
			value: 'Michael Wong',
			searchText: 'Michael Wong mwong.bio@example.edu',
			context: {
				title: 'Associate Professor',
				department_name: 'Bioengineering',
				school_name: 'George R. Brown School of Engineering'
			}
		},
		{
			id: 1001,
			value: 'Sarah Chen',
			searchText: 'Sarah Chen schen@example.edu',
			context: {
				title: 'Assistant Professor',
				department_name: 'Computer Science',
				school_name: 'George R. Brown School of Engineering'
			}
		}
	]);
});

describe('semantic config', () => {
	it('loads valid yaml', () => {
		expect(config.version).toBe(1);
		expect(config.metrics.sri_percentile).toBeTruthy();
	});

	it('rejects malformed yaml', () => {
		expect(() => parseSemanticConfig('version: 2\n')).toThrow();
	});
});

describe('extraction stub', () => {
	it('selects sri_percentile for top performing', () => {
		const extraction = stubExtract('Show me the top performing young engineering faculty.', config);
		expect(extraction.metrics).toContain('sri_percentile');
		expect(extraction.mentions.some((m) => m.text.toLowerCase() === 'young' && m.type === 'title')).toBe(
			true
		);
		expect(
			extraction.mentions.some((m) => m.text.toLowerCase() === 'engineering' && m.type === 'school')
		).toBe(true);
		expect(extraction.mentions.some((m) => m.type === 'faculty')).toBe(true);
	});
});

describe('resolution', () => {
	it('resolves young to Assistant Professor', async () => {
		const result = await resolveMention({ text: 'young', type: 'title' }, config);
		expect(result).toMatchObject({
			status: 'resolved',
			kind: 'value',
			value: 'Assistant Professor'
		});
	});

	it('resolves faculty object alias', async () => {
		const result = await resolveMention({ text: 'faculty', type: 'faculty' }, config);
		expect(result).toMatchObject({ status: 'resolved', kind: 'object' });
	});

	it('resolves engineering school', async () => {
		const result = await resolveMention({ text: 'engineering', type: 'school' }, config);
		expect(result.status).toBe('resolved');
		if (result.status === 'resolved') {
			expect(result.id).toBe(3);
			expect(result.value).toContain('Engineering');
		}
	});

	it('returns ambiguity for Michael Wong', async () => {
		const result = await resolveMention({ text: 'Michael Wong', type: 'faculty' }, config);
		expect(result.status).toBe('ambiguous');
		if (result.status === 'ambiguous') {
			expect(result.candidates.length).toBeGreaterThanOrEqual(2);
			expect(result.candidates.every((c) => c.value === 'Michael Wong')).toBe(true);
		}
	});

	it('resolves close department misspelling', async () => {
		const result = await resolveMention({ text: 'computer sciense', type: 'department' }, config);
		expect(result.status).toBe('resolved');
		if (result.status === 'resolved') {
			expect(result.value).toBe('Computer Science');
		}
	});

	it('does not confidently resolve unrelated text', () => {
		const dimension = config.dimensions.title as StaticDimensionConfig;
		const result = resolveStaticDimension('banana smoothie', 'title', dimension);
		expect(result.status === 'unresolved' || result.status === 'ambiguous').toBe(true);
	});

	it('uses score and margin for candidates', () => {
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

		const clear = chooseCandidate(
			'x',
			'title',
			[
				{ value: 'A', score: 0.1 },
				{ value: 'B', score: 0.3 }
			],
			0.25,
			0.1
		);
		expect(clear).toMatchObject({ status: 'resolved', value: 'A' });
	});

	it('ranks with fuse', () => {
		const ranked = fuzzySearch('engineering', [
			{ value: 'School of Humanities', searchText: 'School of Humanities' },
			{
				id: 3,
				value: 'George R. Brown School of Engineering',
				searchText: 'George R. Brown School of Engineering'
			}
		]);
		expect(ranked[0].value).toContain('Engineering');
	});
});

describe('sql validation', () => {
	it('rejects modifying statements', async () => {
		const result = await validateSql('DELETE FROM faculty');
		expect(result.valid).toBe(false);
		expect(result.errors.some((e) => e.includes('Forbidden') || e.includes('SELECT'))).toBe(true);
	});

	it('rejects drop statements', async () => {
		const result = await validateSql('DROP TABLE faculty');
		expect(result.valid).toBe(false);
	});
});
