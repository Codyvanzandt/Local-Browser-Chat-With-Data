import { queryDuckDb } from './duckdb';

export async function validateSql(sql: string) {
	const errors: string[] = [];
	const normalized = sql.trim().toLowerCase();

	if (!normalized.startsWith('select') && !normalized.startsWith('with')) {
		errors.push('Query must be a SELECT or WITH query.');
	}

	const forbidden = [
		'insert ',
		'update ',
		'delete ',
		'drop ',
		'alter ',
		'create ',
		'attach ',
		'detach ',
		'copy ',
		'install ',
		'load '
	];

	for (const keyword of forbidden) {
		if (normalized.includes(keyword)) {
			errors.push(`Forbidden SQL operation: ${keyword.trim()}`);
		}
	}

	if (errors.length === 0) {
		try {
			await queryDuckDb(`EXPLAIN ${sql}`);
		} catch (error) {
			errors.push(`DuckDB validation failed: ${String(error)}`);
		}
	}

	return { valid: errors.length === 0, errors };
}
