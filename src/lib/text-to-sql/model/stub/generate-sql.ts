import type { Resolution, SqlContext } from '../../types';

export function stubGenerateSql(question: string, context: SqlContext) {
	const metric = context.metrics[0];
	const title = findResolvedValue(context.mentions, 'title');
	const school = findResolvedValue(context.mentions, 'school');
	const department = findResolvedValue(context.mentions, 'department');
	const person = findResolvedValue(context.mentions, 'faculty');
	const wantsTop = /\btop\b|\bbest\b|\bhighest\b/i.test(question);

	if (metric?.id === 'faculty_count') {
		return buildFacultyCountSql({ title, school, department });
	}

	return buildFacultyRankingSql({ title, school, department, person, metric, wantsTop });
}

function findResolvedValue(mentions: Resolution[], type: string) {
	return mentions.find((mention) => mention.status === 'resolved' && mention.type === type && mention.kind === 'value');
}

function buildFacultyCountSql(filters: {
	title?: Resolution;
	school?: Resolution;
	department?: Resolution;
}) {
	const where = buildWhereClause(filters);
	return `
SELECT COUNT(DISTINCT f.aauid) AS faculty_count
FROM faculty f
JOIN departments d ON f.department_id = d.department_id
JOIN schools s ON d.school_id = s.school_id
${where}
`.trim();
}

function buildFacultyRankingSql(input: {
	title?: Resolution;
	school?: Resolution;
	department?: Resolution;
	person?: Resolution;
	metric?: SqlContext['metrics'][number];
	wantsTop: boolean;
}) {
	const where = buildWhereClause(input);
	const order = buildOrderClause(input.metric, input.wantsTop);
	const limit = input.wantsTop ? 'LIMIT 10' : 'LIMIT 25';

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

function buildWhereClause(filters: {
	title?: Resolution;
	school?: Resolution;
	department?: Resolution;
	person?: Resolution;
}) {
	const wheres: string[] = [];
	if (filters.title?.status === 'resolved' && filters.title.value) {
		wheres.push(`f.title = '${filters.title.value}'`);
	}
	if (filters.school?.status === 'resolved' && filters.school.id != null) {
		wheres.push(`s.school_id = ${filters.school.id}`);
	}
	if (filters.department?.status === 'resolved' && filters.department.id != null) {
		wheres.push(`d.department_id = ${filters.department.id}`);
	}
	if (filters.person?.status === 'resolved' && filters.person.id != null) {
		wheres.push(`f.aauid = ${filters.person.id}`);
	}
	return wheres.length ? `WHERE ${wheres.join(' AND ')}` : '';
}

function buildOrderClause(metric: SqlContext['metrics'][number] | undefined, wantsTop: boolean) {
	if (metric?.direction === 'higher_is_better') return 'ORDER BY m.sri_percentile DESC';
	if (metric?.direction === 'lower_is_better') return 'ORDER BY m.sri_percentile ASC';
	if (wantsTop) return 'ORDER BY m.sri_percentile DESC';
	return '';
}
