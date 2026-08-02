import type { Extraction, SemanticConfig } from '../types';
import { buildExtractionPrompt } from '../prompts/build-prompts';
import { promptJson } from './prompt-api';
import { extractionResponseSchema } from './extraction-response-schema';

export async function extractQuestion(question: string, config: SemanticConfig): Promise<Extraction> {
	return promptJson<Extraction>(buildExtractionPrompt(question, config), extractionResponseSchema);
}
