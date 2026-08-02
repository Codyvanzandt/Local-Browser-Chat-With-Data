import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_wasm_eh from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';
import { seedDatabase } from './seed';

const MANUAL_BUNDLES: duckdb.DuckDBBundles = {
	mvp: { mainModule: duckdb_wasm, mainWorker: mvp_worker },
	eh: { mainModule: duckdb_wasm_eh, mainWorker: eh_worker }
};

let connPromise: Promise<duckdb.AsyncDuckDBConnection> | null = null;

export async function initDuckDb() {
	if (connPromise) return connPromise;

	connPromise = (async () => {
		const bundle = await duckdb.selectBundle(MANUAL_BUNDLES);
		const worker = new Worker(bundle.mainWorker!);
		const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
		const db = new duckdb.AsyncDuckDB(logger, worker);
		await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
		const conn = await db.connect();
		await seedDatabase(conn);
		return conn;
	})();

	return connPromise;
}

export async function queryDuckDb<T extends Record<string, unknown> = Record<string, unknown>>(
	sql: string
): Promise<T[]> {
	const conn = await initDuckDb();
	const result = await conn.query(sql);
	return result.toArray().map((row) => {
		const json = row.toJSON() as Record<string, unknown>;
		for (const [key, value] of Object.entries(json)) {
			if (typeof value === 'bigint') json[key] = Number(value);
		}
		return json as T;
	});
}
