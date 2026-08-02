import { buildSummaryPrompt } from '../prompts/build-prompts';
import { runTextPrompt } from './run-text-prompt';
import { stubSummarizeResult } from './stub/summarize-result';

export async function summarizeResult(question: string, result: Record<string, unknown>[]) {
	return runTextPrompt(buildSummaryPrompt(question, result), () => stubSummarizeResult(question, result));
}
