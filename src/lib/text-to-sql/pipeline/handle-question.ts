import { extractQuestion } from '../model/extract-question';
import { resolveMention } from '../resolution/resolve-mention';
import type { PipelineResult, SemanticConfig } from '../types';
import { continueAfterResolution } from './continue-after-resolution';
import { validateExtraction } from './validate-extraction';

export async function handleQuestion(
	question: string,
	config: SemanticConfig
): Promise<PipelineResult> {
	const extraction = await extractAndValidateQuestion(question, config);
	const resolutions = await resolveAllMentions(extraction.mentions, config);
	return continueAfterResolution(question, extraction, resolutions, config);
}

async function extractAndValidateQuestion(question: string, config: SemanticConfig) {
	const extraction = await extractQuestion(question, config);
	return validateExtraction(extraction, config);
}

async function resolveAllMentions(
	mentions: { text: string; type: string }[],
	config: SemanticConfig
) {
	return Promise.all(mentions.map((mention) => resolveMention(mention, config)));
}
