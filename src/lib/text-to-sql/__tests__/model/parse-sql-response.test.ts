import { describe, expect, it } from 'vitest';
import { extractSql } from '../../model/generate-sql';

describe('parseSqlFromModelResponse', () => {
	it('extracts fenced sql blocks', () => {
		expect(extractSql('```sql\nSELECT 1\n```')).toBe('SELECT 1');
	});

	it('strips a leading sql label from plain text', () => {
		expect(extractSql('sql\nSELECT 1')).toBe('SELECT 1');
	});
});
