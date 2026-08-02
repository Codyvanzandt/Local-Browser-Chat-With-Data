import { extractionSchema } from './semantic-schema';
import { extractQuestion, generateSql, repairSql, summarizeResult } from './model';
import { resolveMention } from './resolution';
import { buildSqlContext } from './sql-context';
import { validateSql } from './sql-validation';
import { queryDuckDb } from './duckdb';
import type {
	Candidate,
	Extraction,
	PipelineResult,
	Resolution,
	SemanticConfig
} from './types';

function validateExtraction(extraction: Extraction, config: SemanticConfig): Extraction {
	const parsed = extractionSchema.parse(extraction);
	const metrics = parsed.metrics.filter((id) => id in config.metrics);
	const mentions = parsed.mentions.filter((mention) => mention.type in config.dimensions);
	return { metrics, mentions };
}

export async function handleQuestion(
	question: string,
	config: SemanticConfig
): Promise<PipelineResult> {
	const extraction = validateExtraction(await extractQuestion(question, config), config);

	const resolutions = await Promise.all(
		extraction.mentions.map((mention) => resolveMention(mention, config))
	);

	return continueAfterResolution(question, extraction, resolutions, config);
}

export async function continueAfterResolution(
	question: string,
	extraction: Extraction,
	resolutions: Resolution[],
	config: SemanticConfig
): Promise<PipelineResult> {
	const ambiguities = resolutions.filter((item) => item.status === 'ambiguous');
	if (ambiguities.length) {
		return {
			status: 'needs_clarification',
			question,
			extraction,
			resolutions,
			ambiguities
		};
	}

	const unresolved = resolutions.filter((item) => item.status === 'unresolved');
	if (unresolved.length) {
		return { status: 'unresolved', unresolved };
	}

	const context = buildSqlContext(extraction, resolutions, config);
	let sql = await generateSql(question, context);

	for (let attempt = 0; attempt < 2; attempt += 1) {
		const validation = await validateSql(sql);
		if (validation.valid) break;
		sql = await repairSql({ question, sql, errors: validation.errors, context });
	}

	const finalValidation = await validateSql(sql);
	if (!finalValidation.valid) {
		return { status: 'sql_error', sql, errors: finalValidation.errors };
	}

	const result = await queryDuckDb(sql);
	const answer = await summarizeResult(question, result);

	return { status: 'complete', sql, result, answer };
}

export function applyClarification(
	resolutions: Resolution[],
	text: string,
	type: string,
	candidate: Candidate
): Resolution[] {
	return resolutions.map((item) => {
		if (item.status !== 'ambiguous' || item.text !== text || item.type !== type) return item;
		return {
			status: 'resolved',
			text,
			type,
			kind: 'value',
			id: candidate.id,
			value: candidate.value
		};
	});
}
