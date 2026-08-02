import { initDuckDb } from './init-duckdb';

export async function queryDuckDb<T extends Record<string, unknown> = Record<string, unknown>>(
	sql: string
): Promise<T[]> {
	const conn = await initDuckDb();
	const result = await conn.query(sql);
	return result.toArray().map((row) => serializeRow(row.toJSON() as Record<string, unknown>) as T);
}

function serializeRow(row: Record<string, unknown>) {
	for (const [key, value] of Object.entries(row)) {
		if (typeof value === 'bigint') row[key] = Number(value);
	}
	return row;
}
