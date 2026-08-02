import { generateSql } from '../model/generate-sql';
import { repairSql } from '../model/repair-sql';
import { summarizeResult } from '../model/summarize-result';
import { buildSqlContext } from '../sql/build-context';
import { validateSql } from '../sql/validate-sql';
import { queryDuckDb } from '../db/query-duckdb';
import type { Extraction, PipelineResult, Resolution, SemanticConfig } from '../types';

const MAX_SQL_REPAIR_ATTEMPTS = 2;

export async function continueAfterResolution(
	question: string,
	extraction: Extraction,
	resolutions: Resolution[],
	config: SemanticConfig
): Promise<PipelineResult> {
	const clarification = findClarificationResult(question, extraction, resolutions);
	if (clarification) return clarification;

	const unresolved = findUnresolvedMentions(resolutions);
	if (unresolved.length) return { status: 'unresolved', unresolved };

	const context = buildSqlContext(extraction, resolutions, config);
	const sql = await repairSqlUntilValid(question, context);
	const finalValidation = await validateSql(sql);
	if (!finalValidation.valid) {
		return { status: 'sql_error', sql, errors: finalValidation.errors };
	}

	const result = await queryDuckDb(sql);
	const answer = await summarizeResult(question, result);
	return { status: 'complete', sql, result, answer };
}

function findClarificationResult(
	question: string,
	extraction: Extraction,
	resolutions: Resolution[]
): PipelineResult | null {
	const ambiguities = resolutions.filter((resolution) => resolution.status === 'ambiguous');
	if (!ambiguities.length) return null;

	return {
		status: 'needs_clarification',
		question,
		extraction,
		resolutions,
		ambiguities
	};
}

function findUnresolvedMentions(resolutions: Resolution[]) {
	return resolutions.filter((resolution) => resolution.status === 'unresolved');
}

async function repairSqlUntilValid(question: string, context: ReturnType<typeof buildSqlContext>) {
	let sql = await generateSql(question, context);

	for (let attempt = 0; attempt < MAX_SQL_REPAIR_ATTEMPTS; attempt += 1) {
		const validation = await validateSql(sql);
		if (validation.valid) return sql;
		sql = await repairSql({ question, sql, errors: validation.errors, context });
	}

	return sql;
}
