import type { SqlContext } from '../types';
import { buildSqlPrompt } from '../prompts/build-prompts';
import { runTextPrompt } from './run-text-prompt';
import { parseSqlFromModelResponse } from './parse-sql-response';
import { stubGenerateSql } from './stub/generate-sql';

export async function generateSql(question: string, context: SqlContext): Promise<string> {
	const text = await runTextPrompt(buildSqlPrompt(question, context), () => stubGenerateSql(question, context));
	return parseSqlFromModelResponse(text);
}

export { parseSqlFromModelResponse as extractSql };
