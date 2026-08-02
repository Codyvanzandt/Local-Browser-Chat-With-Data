export function parseJsonFromModelResponse(text: string) {
	const match = text.match(/\{[\s\S]*\}/);
	if (!match) throw new Error('Model did not return JSON');
	return JSON.parse(match[0]);
}
