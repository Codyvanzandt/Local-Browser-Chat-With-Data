export type {
	SemanticConfig,
	PipelineResult,
	Candidate,
	Resolution,
	Extraction,
	SqlContext
} from './types';

export { loadSemanticConfig, parseSemanticConfig } from './semantic/load-config';
export { buildSemanticIndex } from './semantic/build-index';

export { initDuckDb } from './db/init-duckdb';
export { queryDuckDb } from './db/query-duckdb';

export { handleQuestion } from './pipeline/handle-question';
export { continueAfterResolution } from './pipeline/continue-after-resolution';
export { applyClarification } from './pipeline/apply-clarification';

export {
	isPromptApiSupported,
	checkAvailability,
	probeModelStatus,
	prepareLocalModel,
	promptText,
	promptJson,
	destroyLocalModel,
	type ModelStatus
} from './model/prompt-api';
export { PromptApiUnavailableError, PromptApiError } from './model/model-error';

export { clearLookupCache } from './resolution/lookup-cache';

export { normalizeText } from './resolution/normalize-text';
export { exactMatch } from './resolution/exact-match';
export { fuzzySearch } from './resolution/fuzzy-search';
export { chooseCandidate } from './resolution/choose-candidate';
export { resolveMention } from './resolution/resolve-mention';
export { resolveStaticDimension } from './resolution/resolve-static-dimension';

export { buildSqlContext } from './sql/build-context';
export { validateSql } from './sql/validate-sql';
export { collectReadOnlySqlErrors } from './sql/collect-read-only-errors';

export {
	buildExtractionPrompt,
	buildSqlPrompt,
	buildRepairPrompt,
	buildSummaryPrompt
} from './prompts/build-prompts';

export { extractSql } from './model/generate-sql';
