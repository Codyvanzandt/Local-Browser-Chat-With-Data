declare global {
	interface Window {
		ai?: {
			languageModel?: {
				availability: () => Promise<string>;
				create: () => Promise<PromptSession>;
			};
		};
		LanguageModel?: {
			availability: () => Promise<string>;
			create: (options?: unknown) => Promise<PromptSession>;
		};
	}
}

export type PromptSession = {
	prompt: (input: string) => Promise<string>;
	destroy?: () => void;
};

let sessionPromise: Promise<PromptSession | null> | null = null;

export async function getPromptSession(): Promise<PromptSession | null> {
	if (sessionPromise) return sessionPromise;

	sessionPromise = createPromptSession();
	return sessionPromise;
}

async function createPromptSession(): Promise<PromptSession | null> {
	try {
		const api = window.LanguageModel ?? window.ai?.languageModel;
		if (!api) return null;

		const availability = await api.availability();
		if (availability !== 'available' && availability !== 'readily') return null;

		return await api.create();
	} catch {
		return null;
	}
}
