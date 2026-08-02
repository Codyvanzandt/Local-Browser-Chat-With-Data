export function parseSqlFromModelResponse(text: string) {
	const fenced = text.match(/```(?:sql)?\s*([\s\S]*?)```/i);
	if (fenced) return fenced[1].trim();
	return text.trim().replace(/^sql\s*/i, '');
}
