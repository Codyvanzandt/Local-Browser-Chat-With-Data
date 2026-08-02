import { describe, expect, it } from 'vitest';
import { collectReadOnlySqlErrors } from '../../sql/collect-read-only-errors';

describe('collectReadOnlySqlErrors', () => {
	it('accepts select and with queries', () => {
		expect(collectReadOnlySqlErrors('SELECT 1')).toEqual([]);
		expect(collectReadOnlySqlErrors('WITH x AS (SELECT 1) SELECT * FROM x')).toEqual([]);
	});

	it('rejects non-read-only statements', () => {
		for (const sql of [
			'DELETE FROM faculty',
			'DROP TABLE faculty',
			'INSERT INTO faculty VALUES (1)',
			'UPDATE faculty SET title = x',
			'CREATE TABLE evil (id INT)'
		]) {
			expect(collectReadOnlySqlErrors(sql).length).toBeGreaterThan(0);
		}
	});
});
