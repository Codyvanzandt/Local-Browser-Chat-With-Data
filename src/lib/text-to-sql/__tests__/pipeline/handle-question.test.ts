import { beforeEach, describe, expect, it, vi } from 'vitest';
import { continueAfterResolution } from '../../pipeline/continue-after-resolution';
import { handleQuestion } from '../../pipeline/handle-question';
import { seedLookupCache } from '../fixtures/lookup-cache';
import { semanticConfig } from '../fixtures/semantic-config';
import type { Extraction, Resolution } from '../../types';

const queryDuckDb = vi.hoisted(() => vi.fn());
const extractQuestion = vi.hoisted(() => vi.fn());
const generateSql = vi.hoisted(() => vi.fn());
const repairSql = vi.hoisted(() => vi.fn());
const summarizeResult = vi.hoisted(() => vi.fn());
const validateSql = vi.hoisted(() => vi.fn());

vi.mock('../../db/query-duckdb', () => ({ queryDuckDb }));
vi.mock('../../model/extract-question', () => ({ extractQuestion }));
vi.mock('../../model/generate-sql', () => ({ generateSql }));
vi.mock('../../model/repair-sql', () => ({ repairSql }));
vi.mock('../../model/summarize-result', () => ({ summarizeResult }));
vi.mock('../../sql/validate-sql', () => ({ validateSql }));

beforeEach(() => {
	seedLookupCache();
	vi.clearAllMocks();
	validateSql.mockResolvedValue({ valid: true, errors: [] });
	generateSql.mockResolvedValue('SELECT 1');
	repairSql.mockResolvedValue('SELECT 1');
	queryDuckDb.mockResolvedValue([{ display_name: 'Sarah Chen', sri_percentile: 92.4 }]);
	summarizeResult.mockResolvedValue('Found 1 row.');
});

describe('handleQuestion', () => {
	it('returns needs_clarification when a mention is ambiguous', async () => {
		extractQuestion.mockResolvedValue({
			metrics: ['sri_percentile'],
			mentions: [{ text: 'Michael Wong', type: 'faculty' }]
		});

		const result = await handleQuestion('Tell me about Michael Wong', semanticConfig);
		expect(result.status).toBe('needs_clarification');
		if (result.status === 'needs_clarification') {
			expect(result.ambiguities).toHaveLength(1);
		}
	});

	it('filters unknown metric and mention ids from extraction', async () => {
		extractQuestion.mockResolvedValue({
			metrics: ['sri_percentile', 'unknown_metric'],
			mentions: [
				{ text: 'young', type: 'title' },
				{ text: 'foo', type: 'unknown' }
			]
		});

		const result = await handleQuestion('young faculty', semanticConfig);
		expect(result.status).toBe('complete');
		expect(generateSql).toHaveBeenCalled();
	});
});

describe('continueAfterResolution', () => {
	const extraction: Extraction = {
		metrics: ['sri_percentile'],
		mentions: [
			{ text: 'young', type: 'title' },
			{ text: 'engineering', type: 'school' }
		]
	};

	const resolved: Resolution[] = [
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
		}
	];

	it('completes when all mentions are resolved', async () => {
		const result = await continueAfterResolution(
			'Show me the top performing young engineering faculty.',
			extraction,
			resolved,
			semanticConfig
		);
		expect(result.status).toBe('complete');
		if (result.status === 'complete') {
			expect(result.sql).toBe('SELECT 1');
			expect(result.answer).toBe('Found 1 row.');
		}
	});

	it('returns unresolved when a mention cannot be resolved', async () => {
		const result = await continueAfterResolution(
			'question',
			extraction,
			[{ status: 'unresolved', text: 'foo', type: 'unknown' }],
			semanticConfig
		);
		expect(result.status).toBe('unresolved');
	});

	it('repairs invalid sql at most twice before failing', async () => {
		validateSql
			.mockResolvedValueOnce({ valid: false, errors: ['bad sql'] })
			.mockResolvedValueOnce({ valid: false, errors: ['still bad'] })
			.mockResolvedValueOnce({ valid: false, errors: ['still bad'] });

		const result = await continueAfterResolution('question', extraction, resolved, semanticConfig);
		expect(result.status).toBe('sql_error');
		expect(repairSql).toHaveBeenCalledTimes(2);
	});
});
