import { queryDuckDb } from '../db/query-duckdb';
import { collectReadOnlySqlErrors } from './collect-read-only-errors';

export async function validateSql(sql: string) {
	const errors = collectReadOnlySqlErrors(sql);

	if (errors.length === 0) {
		try {
			await queryDuckDb(`EXPLAIN ${sql}`);
		} catch (error) {
			errors.push(`DuckDB validation failed: ${String(error)}`);
		}
	}

	return { valid: errors.length === 0, errors };
}
