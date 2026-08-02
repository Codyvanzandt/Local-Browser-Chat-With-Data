export function stubSummarizeResult(_question: string, result: Record<string, unknown>[]) {
	if (result.length === 0) return 'No matching rows were found.';
	if ('faculty_count' in result[0]) return summarizeCountResult(result[0]);
	return summarizeRowResults(result);
}

function summarizeCountResult(row: Record<string, unknown>) {
	return `There are ${row.faculty_count} faculty matching that question.`;
}

function summarizeRowResults(result: Record<string, unknown>[]) {
	const lines = result.slice(0, 5).map((row, index) => formatResultLine(row, index));
	const more = result.length > 5 ? ` …and ${result.length - 5} more.` : '';
	return `Found ${result.length} row(s):\n${lines.join('\n')}${more}`;
}

function formatResultLine(row: Record<string, unknown>, index: number) {
	const name = row.display_name ?? row.aauid;
	const percentile = row.sri_percentile != null ? ` (SRI ${row.sri_percentile})` : '';
	const department = row.department_name ? `, ${row.department_name}` : '';
	return `${index + 1}. ${name}${department}${percentile}`;
}
