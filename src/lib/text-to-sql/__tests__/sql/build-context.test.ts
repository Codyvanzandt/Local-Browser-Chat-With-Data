import { describe, expect, it } from 'vitest';
import { buildSqlContext } from '../../sql/build-context';
import { semanticConfig } from '../fixtures/semantic-config';
import type { Extraction, Resolution } from '../../types';

describe('buildSqlContext', () => {
	const extraction: Extraction = {
		metrics: ['sri_percentile'],
		mentions: [
			{ text: 'young', type: 'title' },
			{ text: 'engineering', type: 'school' }
		]
	};

	const resolutions: Resolution[] = [
		{
			status: 'resolved',
			text: 'young',
			type: 'title',
			kind: 'value',
			value: 'Assistant Professor'
		},
		{
			status: 'resolved',
			text: 'engineering',
			type: 'school',
			kind: 'value',
			id: 3,
			value: 'George R. Brown School of Engineering'
		},
		{ status: 'ambiguous', text: 'Michael Wong', type: 'faculty', candidates: [] }
	];

	it('includes full metric definitions for selected metrics', () => {
		const context = buildSqlContext(extraction, resolutions, semanticConfig);
		expect(context.metrics[0].id).toBe('sri_percentile');
		expect(context.metrics[0].direction).toBe('higher_is_better');
	});

	it('includes only resolved mentions', () => {
		const context = buildSqlContext(extraction, resolutions, semanticConfig);
		expect(context.mentions).toHaveLength(2);
		expect(context.mentions.every((mention) => mention.status === 'resolved')).toBe(true);
	});

	it('passes through all configured tables and joins', () => {
		const context = buildSqlContext(extraction, resolutions, semanticConfig);
		expect(context.tables).toEqual(semanticConfig.tables);
		expect(context.joins).toEqual(semanticConfig.joins);
	});
});
