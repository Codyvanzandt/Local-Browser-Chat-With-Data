import { describe, expect, it } from 'vitest';
import {
	buildExtractionPrompt,
	buildRepairPrompt,
	buildSqlPrompt,
	buildSummaryPrompt
} from '../../prompts/build-prompts';
import { buildSqlContext } from '../../sql/build-context';
import { semanticConfig } from '../fixtures/semantic-config';

describe('prompt builders', () => {
	it('includes the question and semantic index in the extraction prompt', () => {
		const prompt = buildExtractionPrompt('How many faculty?', semanticConfig);
		expect(prompt).toContain('How many faculty?');
		expect(prompt).toContain('sri_percentile');
		expect(prompt).toContain('mention type');
	});

	it('includes resolved context in the sql prompt', () => {
		const context = buildSqlContext(
			{ metrics: ['faculty_count'], mentions: [] },
			[],
			semanticConfig
		);
		const prompt = buildSqlPrompt('How many faculty?', context);
		expect(prompt).toContain('How many faculty?');
		expect(prompt).toContain('faculty_count');
		expect(prompt).toContain('Generate one read-only DuckDB SQL query');
	});

	it('includes repair errors in the repair prompt', () => {
		const context = buildSqlContext(
			{ metrics: ['faculty_count'], mentions: [] },
			[],
			semanticConfig
		);
		const prompt = buildRepairPrompt({
			question: 'How many faculty?',
			sql: 'SELECT bad',
			errors: ['syntax error'],
			context
		});
		expect(prompt).toContain('syntax error');
		expect(prompt).toContain('SELECT bad');
	});

	it('includes result rows in the summary prompt', () => {
		const prompt = buildSummaryPrompt('How many faculty?', [{ faculty_count: 4 }]);
		expect(prompt).toContain('faculty_count');
		expect(prompt).toContain('How many faculty?');
	});
});
