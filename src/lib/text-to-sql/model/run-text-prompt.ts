import { getPromptSession } from './prompt-session';
import { markUsingStubModel } from './using-stub';

export async function runTextPrompt(prompt: string, fallback: () => string): Promise<string> {
	const session = await getPromptSession();
	if (!session) {
		markUsingStubModel();
		return fallback();
	}

	try {
		const text = await session.prompt(prompt);
		return text.trim();
	} catch {
		markUsingStubModel();
		return fallback();
	}
}
