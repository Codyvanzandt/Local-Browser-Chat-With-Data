import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_wasm_eh from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';
import { seedDatabase } from './seed-database';

const MANUAL_BUNDLES: duckdb.DuckDBBundles = {
	mvp: { mainModule: duckdb_wasm, mainWorker: mvp_worker },
	eh: { mainModule: duckdb_wasm_eh, mainWorker: eh_worker }
};

let connectionPromise: Promise<duckdb.AsyncDuckDBConnection> | null = null;

export async function initDuckDb() {
	if (connectionPromise) return connectionPromise;
	connectionPromise = createConnection();
	return connectionPromise;
}

async function createConnection() {
	const bundle = await duckdb.selectBundle(MANUAL_BUNDLES);
	const worker = new Worker(bundle.mainWorker!);
	const logger = new duckdb.ConsoleLogger(duckdb.LogLevel.WARNING);
	const db = new duckdb.AsyncDuckDB(logger, worker);
	await db.instantiate(bundle.mainModule, bundle.pthreadWorker);
	const conn = await db.connect();
	await seedDatabase(conn);
	return conn;
}
