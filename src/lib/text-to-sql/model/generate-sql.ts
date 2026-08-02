import type { SqlContext } from '../types';
import { buildSqlPrompt } from '../prompts/build-prompts';
import { promptText } from './prompt-api';
import { parseSqlFromModelResponse } from './parse-sql-response';

export async function generateSql(question: string, context: SqlContext): Promise<string> {
	const text = await promptText(buildSqlPrompt(question, context));
	return parseSqlFromModelResponse(text);
}

export { parseSqlFromModelResponse as extractSql };
