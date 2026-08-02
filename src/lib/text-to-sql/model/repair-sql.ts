import type { SqlContext } from '../types';
import { buildRepairPrompt } from '../prompts/build-prompts';
import { promptText } from './prompt-api';
import { parseSqlFromModelResponse } from './parse-sql-response';

export async function repairSql(input: {
	question: string;
	sql: string;
	errors: string[];
	context: SqlContext;
}): Promise<string> {
	const text = await promptText(buildRepairPrompt(input));
	return parseSqlFromModelResponse(text);
}
