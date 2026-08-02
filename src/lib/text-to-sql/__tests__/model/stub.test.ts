import { describe, expect, it } from 'vitest';
import { extractSql } from '../../model/generate-sql';
import { stubExtractQuestion as stubExtract } from '../../model/stub/extract-question';
import { stubGenerateSql as stubSql } from '../../model/stub/generate-sql';
import { stubSummarizeResult as stubSummary } from '../../model/stub/summarize-result';
import { buildSqlContext } from '../../sql/build-context';
import { semanticConfig } from '../fixtures/semantic-config';
import type { Resolution } from '../../types';

describe('stubExtract', () => {
	it('selects sri_percentile for top performing questions', () => {
		const extraction = stubExtract('Show me the top performing young engineering faculty.', semanticConfig);
		expect(extraction.metrics).toContain('sri_percentile');
		expect(extraction.mentions.some((mention) => mention.text.toLowerCase() === 'young')).toBe(true);
		expect(extraction.mentions.some((mention) => mention.type === 'school')).toBe(true);
		expect(extraction.mentions.some((mention) => mention.type === 'faculty')).toBe(true);
	});

	it('selects faculty_count for count questions', () => {
		const extraction = stubExtract('How many faculty are in Computer Science?', semanticConfig);
		expect(extraction.metrics).toContain('faculty_count');
		expect(extraction.mentions.some((mention) => mention.type === 'department')).toBe(true);
	});

	it('extracts named faculty mentions', () => {
		const extraction = stubExtract('Tell me about Michael Wong', semanticConfig);
		expect(extraction.mentions).toContainEqual({ text: 'Michael Wong', type: 'faculty' });
	});
});

describe('stubSql', () => {
	const resolvedMentions: Resolution[] = [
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

	it('builds a ranked faculty query for performance questions', () => {
		const context = buildSqlContext(
			{ metrics: ['sri_percentile'], mentions: [] },
			resolvedMentions,
			semanticConfig
		);
		const sql = stubSql('Show me the top performing young engineering faculty.', context);
		expect(sql).toContain("f.title = 'Assistant Professor'");
		expect(sql).toContain('s.school_id = 3');
		expect(sql).toContain('ORDER BY m.sri_percentile DESC');
		expect(sql).toContain('LIMIT 10');
	});

	it('builds a count query for faculty_count', () => {
		const context = buildSqlContext(
			{ metrics: ['faculty_count'], mentions: [] },
			[
				{
					status: 'resolved',
					text: 'Computer Science',
					type: 'department',
					kind: 'value',
					id: 30,
					value: 'Computer Science'
				}
			],
			semanticConfig
		);
		const sql = stubSql('How many faculty are in Computer Science?', context);
		expect(sql).toContain('COUNT(DISTINCT f.aauid)');
		expect(sql).toContain('d.department_id = 30');
	});
});

describe('stubSummary', () => {
	it('summarizes empty results', () => {
		expect(stubSummary('question', [])).toBe('No matching rows were found.');
	});

	it('summarizes count results', () => {
		expect(stubSummary('How many?', [{ faculty_count: 4 }])).toContain('4');
	});

	it('summarizes row results with names and scores', () => {
		const summary = stubSummary('Top faculty', [
			{
				display_name: 'Sarah Chen',
				department_name: 'Computer Science',
				sri_percentile: 92.4
			}
		]);
		expect(summary).toContain('Sarah Chen');
		expect(summary).toContain('92.4');
	});
});

describe('extractSql', () => {
	it('extracts fenced sql blocks', () => {
		expect(extractSql('```sql\nSELECT 1\n```')).toBe('SELECT 1');
	});

	it('strips a leading sql label from plain text', () => {
		expect(extractSql('sql\nSELECT 1')).toBe('SELECT 1');
	});
});
