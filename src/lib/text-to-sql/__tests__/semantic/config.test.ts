import { describe, expect, it } from 'vitest';
import { parseSemanticConfig } from '../../semantic/load-config';
import { semanticConfig, semanticYaml } from '../fixtures/semantic-config';

describe('parseSemanticConfig', () => {
	it('loads the example semantic layer', () => {
		expect(semanticConfig.version).toBe(1);
		expect(semanticConfig.metrics.sri_percentile).toBeTruthy();
		expect(semanticConfig.dimensions.title.source.kind).toBe('static');
		expect(semanticConfig.dimensions.faculty.source.kind).toBe('lookup');
	});

	it('parses yaml text into a validated config', () => {
		const config = parseSemanticConfig(semanticYaml);
		expect(config.tables.faculty.table).toBe('faculty');
		expect(config.joins.length).toBeGreaterThan(0);
	});

	it('rejects unsupported config versions', () => {
		expect(() => parseSemanticConfig('version: 2\nmetrics: {}\ndimensions: {}\ntables: {}\njoins: []')).toThrow();
	});

	it('rejects metrics without source or expression', () => {
		const yaml = `
version: 1
tables: {}
joins: []
metrics:
  broken:
    description: broken
    aliases: []
dimensions: {}
`;
		expect(() => parseSemanticConfig(yaml)).toThrow();
	});

	it('rejects lookup dimensions without search columns', () => {
		const yaml = `
version: 1
tables: {}
joins: []
metrics:
  count:
    description: count
    aliases: []
    expression: COUNT(*)
dimensions:
  faculty:
    description: faculty
    source:
      kind: lookup
      table: faculty
      id_column: aauid
      label_column: display_name
      search_columns: []
`;
		expect(() => parseSemanticConfig(yaml)).toThrow();
	});
});
