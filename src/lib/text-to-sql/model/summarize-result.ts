import { buildSummaryPrompt } from '../prompts/build-prompts';
import { promptText } from './prompt-api';

export async function summarizeResult(question: string, result: Record<string, unknown>[]) {
	return promptText(buildSummaryPrompt(question, result));
}
