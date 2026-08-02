import { beforeEach, describe, expect, it, vi } from 'vitest';
import { validateSql } from '../../sql/validate-sql';

const queryDuckDb = vi.hoisted(() => vi.fn());

vi.mock('../../db/query-duckdb', () => ({
	queryDuckDb
}));

beforeEach(() => {
	queryDuckDb.mockReset();
	queryDuckDb.mockResolvedValue([]);
});

describe('validateSql', () => {
	it('accepts select queries that explain successfully', async () => {
		const result = await validateSql('SELECT 1');
		expect(result.valid).toBe(true);
		expect(queryDuckDb).toHaveBeenCalledWith('EXPLAIN SELECT 1');
	});

	it('accepts with queries', async () => {
		const result = await validateSql('WITH x AS (SELECT 1) SELECT * FROM x');
		expect(result.valid).toBe(true);
	});

	it('rejects non-read-only statements', async () => {
		const result = await validateSql('DELETE FROM faculty');
		expect(result.valid).toBe(false);
		expect(result.errors.some((error) => error.includes('Forbidden') || error.includes('SELECT'))).toBe(
			true
		);
	});

	it('rejects drop statements', async () => {
		const result = await validateSql('DROP TABLE faculty');
		expect(result.valid).toBe(false);
	});

	it('rejects insert, update, and create statements', async () => {
		for (const sql of [
			'INSERT INTO faculty VALUES (1)',
			'UPDATE faculty SET title = x',
			'CREATE TABLE evil (id INT)'
		]) {
			const result = await validateSql(sql);
			expect(result.valid).toBe(false);
		}
	});

	it('reports duckdb explain failures', async () => {
		queryDuckDb.mockRejectedValueOnce(new Error('syntax error'));
		const result = await validateSql('SELECT FROM broken');
		expect(result.valid).toBe(false);
		expect(result.errors[0]).toContain('DuckDB validation failed');
	});
});
