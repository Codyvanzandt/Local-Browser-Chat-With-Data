import { readFileSync } from 'node:fs';
import { parseSemanticConfig } from '../../semantic/load-config';
import type { SemanticConfig } from '../../types';

export const semanticYaml = readFileSync('static/semantic-layer.yaml', 'utf8');
export const semanticConfig = parseSemanticConfig(semanticYaml) as SemanticConfig;
