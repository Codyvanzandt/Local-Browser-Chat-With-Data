import type { Extraction, SemanticConfig } from './types';
import { buildSqlContext } from './sql-context';
import { normalizeText } from './resolution';

declare global {
	interface Window {
		ai?: {
			languageModel?: {
				availability: () => Promise<string>;
				create: () => Promise<{
					prompt: (input: string) => Promise<string>;
					destroy?: () => void;
				}>;
			};
		};
		LanguageModel?: {
			availability: () => Promise<string>;
			create: (options?: unknown) => Promise<{
				prompt: (input: string) => Promise<string>;
				destroy?: () => void;
			}>;
		};
	}
}

type Session = { prompt: (input: string) => Promise<string>; destroy?: () => void };

let sessionPromise: Promise<Session | null> | null = null;
let usingStub = false;

export function isUsingStubModel() {
	return usingStub;
}

async function getSession(): Promise<Session | null> {
	if (sessionPromise) return sessionPromise;

	sessionPromise = (async () => {
		try {
			const api = window.LanguageModel ?? window.ai?.languageModel;
			if (!api) return null;

			const availability = await api.availability();
			if (availability !== 'available' && availability !== 'readily') return null;

			return await api.create();
		} catch {
			return null;
		}
	})();

	return sessionPromise;
}

function extractJson(text: string) {
	const match = text.match(/\{[\s\S]*\}/);
	if (!match) throw new Error('Model did not return JSON');
	return JSON.parse(match[0]);
}

function extractSql(text: string) {
	const fenced = text.match(/```(?:sql)?\s*([\s\S]*?)```/i);
	if (fenced) return fenced[1].trim();
	return text.trim().replace(/^sql\s*/i, '');
}

function stubExtract(question: string, config: SemanticConfig): Extraction {
	const q = normalizeText(question);
	const metrics: string[] = [];
	const mentions: { text: string; type: string }[] = [];
	const used = new Set<string>();

	for (const [id, metric] of Object.entries(config.metrics)) {
		for (const alias of metric.aliases) {
			const a = normalizeText(alias);
			if (q.includes(a) && !metrics.includes(id)) {
				metrics.push(id);
				break;
			}
		}
	}

	if (metrics.length === 0 && /\bhow many\b|\bcount\b|\bnumber of\b/.test(q)) {
		metrics.push('faculty_count');
	}
	if (metrics.length === 0 && /\btop\b|\bbest\b|\bperform/.test(q)) {
		metrics.push('sri_percentile');
	}

	for (const [type, dimension] of Object.entries(config.dimensions)) {
		for (const alias of dimension.object_aliases ?? []) {
			const a = normalizeText(alias);
			if (!a || used.has(a)) continue;
			if (new RegExp(`\\b${a}\\b`).test(q)) {
				const original = question.match(new RegExp(alias, 'i'))?.[0] ?? alias;
				mentions.push({ text: original, type });
				used.add(a);
			}
		}

		if (dimension.source.kind === 'static') {
			for (const [canonical, aliases] of Object.entries(dimension.source.values)) {
				for (const alias of [canonical, ...aliases]) {
					const a = normalizeText(alias);
					if (!a || used.has(a) || a.length < 3) continue;
					if (new RegExp(`\\b${a}\\b`).test(q)) {
						const original = question.match(new RegExp(alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))?.[0] ?? alias;
						mentions.push({ text: original, type });
						used.add(a);
						break;
					}
				}
			}
		}
	}

	const lookupHints: { type: string; patterns: RegExp[] }[] = [
		{ type: 'school', patterns: [/\bengineering\b/i, /\bhumanities\b/i, /\bnatural sciences\b/i, /\bsciences\b/i] },
		{
			type: 'department',
			patterns: [
				/\bcomputer science\b/i,
				/\bcomp sci\b/i,
				/\bhistory\b/i,
				/\bchemistry\b/i,
				/\beconomics\b/i,
				/\bbioengineering\b/i
			]
		},
		{ type: 'faculty', patterns: [/\bmichael wong\b/i, /\bsarah chen\b/i, /\bjames park\b/i, /\baisha khan\b/i] }
	];

	for (const hint of lookupHints) {
		for (const pattern of hint.patterns) {
			const match = question.match(pattern);
			if (!match) continue;
			const text = match[0];
			if (used.has(normalizeText(text))) continue;
			mentions.push({ text, type: hint.type });
			used.add(normalizeText(text));
		}
	}

	return { metrics, mentions };
}

function stubSql(question: string, context: ReturnType<typeof buildSqlContext>) {
	const metric = context.metrics[0];
	const title = context.mentions.find((m) => m.type === 'title' && m.kind === 'value');
	const school = context.mentions.find((m) => m.type === 'school' && m.kind === 'value');
	const department = context.mentions.find((m) => m.type === 'department' && m.kind === 'value');
	const person = context.mentions.find((m) => m.type === 'faculty' && m.kind === 'value');
	const wantsTop = /\btop\b|\bbest\b|\bhighest\b/i.test(question);

	if (metric?.id === 'faculty_count') {
		const wheres: string[] = [];
		if (title?.value) wheres.push(`f.title = '${title.value}'`);
		if (school?.id != null) wheres.push(`s.school_id = ${school.id}`);
		if (department?.id != null) wheres.push(`d.department_id = ${department.id}`);
		const where = wheres.length ? `WHERE ${wheres.join(' AND ')}` : '';
		return `
SELECT COUNT(DISTINCT f.aauid) AS faculty_count
FROM faculty f
JOIN departments d ON f.department_id = d.department_id
JOIN schools s ON d.school_id = s.school_id
${where}
`.trim();
	}

	const wheres: string[] = [];
	if (title?.value) wheres.push(`f.title = '${title.value}'`);
	if (school?.id != null) wheres.push(`s.school_id = ${school.id}`);
	if (department?.id != null) wheres.push(`d.department_id = ${department.id}`);
	if (person?.id != null) wheres.push(`f.aauid = ${person.id}`);
	const where = wheres.length ? `WHERE ${wheres.join(' AND ')}` : '';
	const order =
		metric?.direction === 'higher_is_better'
			? 'ORDER BY m.sri_percentile DESC'
			: metric?.direction === 'lower_is_better'
				? 'ORDER BY m.sri_percentile ASC'
				: wantsTop
					? 'ORDER BY m.sri_percentile DESC'
					: '';
	const limit = wantsTop ? 'LIMIT 10' : 'LIMIT 25';

	return `
SELECT DISTINCT f.aauid, f.display_name, f.title, d.department_name, s.school_name, m.sri_percentile
FROM faculty f
JOIN faculty_metrics_current m ON f.aauid = m.aauid AND f.department_id = m.department_id
JOIN departments d ON f.department_id = d.department_id
JOIN schools s ON d.school_id = s.school_id
${where}
${order}
${limit}
`.trim();
}

function stubSummary(question: string, result: Record<string, unknown>[]) {
	if (result.length === 0) return 'No matching rows were found.';

	if ('faculty_count' in result[0]) {
		return `There are ${result[0].faculty_count} faculty matching that question.`;
	}

	const lines = result.slice(0, 5).map((row, i) => {
		const name = row.display_name ?? row.aauid;
		const pct = row.sri_percentile != null ? ` (SRI ${row.sri_percentile})` : '';
		const dept = row.department_name ? `, ${row.department_name}` : '';
		return `${i + 1}. ${name}${dept}${pct}`;
	});

	const more = result.length > 5 ? ` …and ${result.length - 5} more.` : '';
	return `Found ${result.length} row(s):\n${lines.join('\n')}${more}`;
}

export async function runJsonPrompt<T>(prompt: string, fallback: () => T): Promise<T> {
	const session = await getSession();
	if (!session) {
		usingStub = true;
		return fallback();
	}

	try {
		const text = await session.prompt(prompt);
		return extractJson(text) as T;
	} catch {
		usingStub = true;
		return fallback();
	}
}

export async function runTextPrompt(prompt: string, fallback: () => string): Promise<string> {
	const session = await getSession();
	if (!session) {
		usingStub = true;
		return fallback();
	}

	try {
		const text = await session.prompt(prompt);
		return text.trim();
	} catch {
		usingStub = true;
		return fallback();
	}
}

export async function extractQuestion(question: string, config: SemanticConfig): Promise<Extraction> {
	const { buildExtractionPrompt } = await import('./prompts');
	return runJsonPrompt(buildExtractionPrompt(question, config), () => stubExtract(question, config));
}

export async function generateSql(
	question: string,
	context: ReturnType<typeof buildSqlContext>
): Promise<string> {
	const { buildSqlPrompt } = await import('./prompts');
	const text = await runTextPrompt(buildSqlPrompt(question, context), () => stubSql(question, context));
	return extractSql(text);
}

export async function repairSql(input: {
	question: string;
	sql: string;
	errors: string[];
	context: ReturnType<typeof buildSqlContext>;
}): Promise<string> {
	const { buildRepairPrompt } = await import('./prompts');
	const text = await runTextPrompt(buildRepairPrompt(input), () => stubSql(input.question, input.context));
	return extractSql(text);
}

export async function summarizeResult(question: string, result: Record<string, unknown>[]) {
	const { buildSummaryPrompt } = await import('./prompts');
	return runTextPrompt(buildSummaryPrompt(question, result), () => stubSummary(question, result));
}

export { stubExtract, stubSql, stubSummary, extractSql };
