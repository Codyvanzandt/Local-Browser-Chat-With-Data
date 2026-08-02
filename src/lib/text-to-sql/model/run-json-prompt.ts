import { getPromptSession } from './prompt-session';
import { markUsingStubModel } from './using-stub';
import { parseJsonFromModelResponse } from './parse-json-response';

export async function runJsonPrompt<T>(prompt: string, fallback: () => T): Promise<T> {
	const session = await getPromptSession();
	if (!session) {
		markUsingStubModel();
		return fallback();
	}

	try {
		const text = await session.prompt(prompt);
		return parseJsonFromModelResponse(text) as T;
	} catch {
		markUsingStubModel();
		return fallback();
	}
}
