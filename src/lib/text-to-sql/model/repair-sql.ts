import type { SqlContext } from '../types';
import { buildRepairPrompt } from '../prompts/build-prompts';
import { runTextPrompt } from './run-text-prompt';
import { parseSqlFromModelResponse } from './parse-sql-response';
import { stubGenerateSql } from './stub/generate-sql';

export async function repairSql(input: {
	question: string;
	sql: string;
	errors: string[];
	context: SqlContext;
}): Promise<string> {
	const text = await runTextPrompt(buildRepairPrompt(input), () => stubGenerateSql(input.question, input.context));
	return parseSqlFromModelResponse(text);
}
