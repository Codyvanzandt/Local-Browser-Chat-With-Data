import { extractionSchema } from '../semantic/schema';
import type { Extraction, SemanticConfig } from '../types';

export function validateExtraction(extraction: Extraction, config: SemanticConfig): Extraction {
	const parsed = extractionSchema.parse(extraction);
	return {
		metrics: parsed.metrics.filter((id) => id in config.metrics),
		mentions: parsed.mentions.filter((mention) => mention.type in config.dimensions)
	};
}
