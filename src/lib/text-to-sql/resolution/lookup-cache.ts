import type { LookupDimensionConfig } from '../types';
import { queryDuckDb } from '../db/query-duckdb';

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

	const rows = await loadLookupRowsFromDatabase(dimension);
	lookupCache.set(type, rows);
	return rows;
}

async function loadLookupRowsFromDatabase(dimension: LookupDimensionConfig): Promise<LookupRow[]> {
	const source = dimension.source;
	const columns = uniqueColumns([
		source.id_column,
		source.label_column,
		...source.search_columns,
		...(source.context_columns ?? [])
	]);

	const rows = await queryDuckDb<Record<string, unknown>>(`
    SELECT DISTINCT ${columns.join(', ')}
    FROM ${source.table}
    WHERE ${source.label_column} IS NOT NULL
  `);

	return rows.map((row) => toLookupRow(row, source));
}

function uniqueColumns(columns: string[]) {
	return [...new Set(columns)];
}

function toLookupRow(
	row: Record<string, unknown>,
	source: LookupDimensionConfig['source']
): LookupRow {
	return {
		id: row[source.id_column] as string | number,
		value: String(row[source.label_column]),
		searchText: buildSearchText(row, source.search_columns),
		context: buildContext(row, source.context_columns ?? [])
	};
}

function buildSearchText(row: Record<string, unknown>, searchColumns: string[]) {
	return searchColumns
		.map((column) => row[column])
		.filter((value) => value != null)
		.map(String)
		.join(' ');
}

function buildContext(row: Record<string, unknown>, contextColumns: string[]) {
	return Object.fromEntries(contextColumns.map((column) => [column, row[column]]));
}
