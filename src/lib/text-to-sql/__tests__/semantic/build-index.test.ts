import { describe, expect, it } from 'vitest';
import { buildSemanticIndex } from '../../semantic/build-index';
import { semanticConfig } from '../fixtures/semantic-config';

describe('buildSemanticIndex', () => {
	it('includes metric ids, descriptions, and aliases', () => {
		const index = buildSemanticIndex(semanticConfig);
		const sri = index.metrics.find((metric) => metric.id === 'sri_percentile');
		expect(sri?.aliases).toContain('top performing');
		expect(sri?.description).toContain('percentile');
	});

	it('includes dimension ids and descriptions as mention types', () => {
		const index = buildSemanticIndex(semanticConfig);
		const title = index.mentionTypes.find((type) => type.id === 'title');
		expect(title?.description).toContain('Faculty title');
	});

	it('does not include tables, joins, or static value lists', () => {
		const index = buildSemanticIndex(semanticConfig);
		const serialized = JSON.stringify(index);
		expect(serialized).not.toContain('faculty_metrics_current');
		expect(serialized).not.toContain('Assistant Professor');
		expect(serialized).not.toContain('joins');
	});
});
