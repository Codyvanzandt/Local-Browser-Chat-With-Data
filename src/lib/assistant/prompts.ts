import { buildSemanticIndex } from './build-semantic-index';
import type { SemanticConfig } from './types';
import { buildSqlContext } from './sql-context';

export function buildExtractionPrompt(question: string, config: SemanticConfig) {
	return `
You extract semantic references from analytical questions.

Return:
1. Relevant metric IDs.
2. Important phrases from the question and their most likely mention type.

Rules:
- Use only supplied metric IDs.
- Use only supplied mention type IDs.
- Copy mention text directly from the question.
- Do not resolve mentions to database values.
- Do not decide whether mentions are filters, groupings, outputs, or sorting fields.
- Do not generate SQL.
- Return JSON only.

Required shape:
{
  "metrics": ["metric_id"],
  "mentions": [
    { "text": "exact phrase", "type": "mention_type_id" }
  ]
}

Semantic index:
${JSON.stringify(buildSemanticIndex(config), null, 2)}

Question:
${question}
`;
}

export function buildSqlPrompt(
	question: string,
	context: ReturnType<typeof buildSqlContext>
) {
	return `
Generate one read-only DuckDB SQL query.

Original question:
${question}

Resolved semantic context:
${JSON.stringify(context, null, 2)}

Rules:
- Determine each resolved item's role from the original question.
- A resolved value is not automatically a filter.
- A semantic object is not automatically a grouping or output.
- Use canonical resolved values and IDs exactly as supplied.
- Follow metric direction, grain, and business rules.
- Generate SELECT SQL only.
- Use LIMIT 10 when the user requests top results without specifying a number.
- Return SQL only.
`;
}

export function buildRepairPrompt(input: {
	question: string;
	sql: string;
	errors: string[];
	context: ReturnType<typeof buildSqlContext>;
}) {
	return `
Repair this DuckDB SQL so it is valid and read-only.

Question:
${input.question}

Invalid SQL:
${input.sql}

Errors:
${input.errors.join('\n')}

Resolved semantic context:
${JSON.stringify(input.context, null, 2)}

Return SQL only.
`;
}

export function buildSummaryPrompt(question: string, result: Record<string, unknown>[]) {
	return `
Answer the question briefly using only this query result.

Question:
${question}

Result rows (JSON):
${JSON.stringify(result.slice(0, 20), null, 2)}

Return a short natural-language answer only.
`;
}
