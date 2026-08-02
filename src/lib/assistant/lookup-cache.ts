import type { LookupDimensionConfig } from './types';
import { queryDuckDb } from './duckdb';

export type LookupRow = {
	id: string | number;
	value: string;
	searchText: string;
	context?: Record<string, unknown>;
};

const lookupCache = new Map<string, LookupRow[]>();

export function clearLookupCache() {
	lookupCache.clear();
}

export function setLookupCache(type: string, rows: LookupRow[]) {
	lookupCache.set(type, rows);
}

export async function getLookupRows(
	type: string,
	dimension: LookupDimensionConfig
): Promise<LookupRow[]> {
	const cached = lookupCache.get(type);
	if (cached) return cached;

	const source = dimension.source;
	const columns = [
		source.id_column,
		source.label_column,
		...source.search_columns,
		...(source.context_columns ?? [])
	];
	const uniqueColumns = [...new Set(columns)];

	const rows = await queryDuckDb<Record<string, unknown>>(`
    SELECT DISTINCT ${uniqueColumns.join(', ')}
    FROM ${source.table}
    WHERE ${source.label_column} IS NOT NULL
  `);

	const lookupRows = rows.map((row) => ({
		id: row[source.id_column] as string | number,
		value: String(row[source.label_column]),
		searchText: source.search_columns
			.map((column) => row[column])
			.filter((value) => value != null)
			.map(String)
			.join(' '),
		context: Object.fromEntries(
			(source.context_columns ?? []).map((column) => [column, row[column]])
		)
	}));

	lookupCache.set(type, lookupRows);
	return lookupRows;
}
