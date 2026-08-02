import YAML from 'yaml';
import { semanticConfigSchema } from './semantic-schema';
import type { SemanticConfig } from './types';

export async function loadSemanticConfig(): Promise<SemanticConfig> {
	const response = await fetch('/semantic-layer.yaml');
	if (!response.ok) throw new Error('Unable to load semantic-layer.yaml');

	const raw = YAML.parse(await response.text());
	return semanticConfigSchema.parse(raw) as SemanticConfig;
}

export function parseSemanticConfig(yamlText: string): SemanticConfig {
	const raw = YAML.parse(yamlText);
	return semanticConfigSchema.parse(raw) as SemanticConfig;
}
