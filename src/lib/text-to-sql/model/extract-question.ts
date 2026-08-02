import type { Extraction, SemanticConfig } from '../types';
import { buildExtractionPrompt } from '../prompts/build-prompts';
import { runJsonPrompt } from './run-json-prompt';
import { stubExtractQuestion } from './stub/extract-question';

export async function extractQuestion(question: string, config: SemanticConfig): Promise<Extraction> {
	return runJsonPrompt(buildExtractionPrompt(question, config), () => stubExtractQuestion(question, config));
}
