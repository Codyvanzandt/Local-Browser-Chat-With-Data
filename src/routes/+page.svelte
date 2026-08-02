<script lang="ts">
	import { onMount } from 'svelte';
	import {
		loadSemanticConfig,
		initDuckDb,
		handleQuestion,
		continueAfterResolution,
		applyClarification,
		probeModelStatus,
		prepareLocalModel,
		type SemanticConfig,
		type PipelineResult,
		type Candidate,
		type Resolution,
		type Extraction,
		type ModelStatus
	} from '$lib/text-to-sql';

	const examples = [
		'Show me the top performing young engineering faculty.',
		'How many faculty are in Computer Science?',
		'Tell me about Michael Wong'
	];

	type ChatItem = {
		question: string;
		result: PipelineResult | null;
		error?: string;
	};

	let config = $state.raw<SemanticConfig | null>(null);
	let ready = $state(false);
	let startupError = $state<string | null>(null);
	let modelStatus = $state<ModelStatus>({ state: 'checking' });
	let input = $state('');
	let busy = $state(false);
	let progress = $state<string | null>(null);
	let messages = $state.raw<ChatItem[]>([]);
	let pending = $state.raw<{
		question: string;
		extraction: Extraction;
		resolutions: Resolution[];
		ambiguities: Resolution[];
	} | null>(null);

	const ambiguity = $derived(
		pending?.ambiguities.find((item) => item.status === 'ambiguous') ?? null
	);
	const canAsk = $derived(ready && modelStatus.state === 'ready' && !busy);

	onMount(async () => {
		try {
			const [cfg, , status] = await Promise.all([
				loadSemanticConfig(),
				initDuckDb(),
				probeModelStatus()
			]);
			config = cfg;
			modelStatus = status;
			ready = true;
		} catch (e) {
			startupError = e instanceof Error ? e.message : 'Failed to start';
		}
	});

	async function downloadModel() {
		busy = true;
		modelStatus = { state: 'downloading', progress: 0 };
		try {
			await prepareLocalModel((progress) => {
				modelStatus = { state: 'downloading', progress };
			});
			modelStatus = { state: 'ready' };
		} catch (e) {
			modelStatus = {
				state: 'unavailable',
				reason: e instanceof Error ? e.message : 'Failed to prepare Gemini Nano'
			};
		} finally {
			busy = false;
		}
	}

	function candidateLabel(candidate: Candidate) {
		const parts = [candidate.value];
		if (candidate.context) {
			for (const value of Object.values(candidate.context)) {
				if (value != null && String(value)) parts.push(String(value));
			}
		}
		return parts.join(' — ');
	}

	function columns(rows: Record<string, unknown>[]) {
		return rows.length ? Object.keys(rows[0]) : [];
	}

	function applyResult(question: string, result: PipelineResult) {
		if (result.status === 'needs_clarification') {
			pending = {
				question: result.question,
				extraction: result.extraction,
				resolutions: result.resolutions,
				ambiguities: result.ambiguities
			};
			messages = [...messages, { question, result }];
			return;
		}
		pending = null;
		messages = [...messages, { question, result }];
	}

	async function ask(question = input.trim()) {
		if (!config || !question || !canAsk) return;
		busy = true;
		progress = 'Extracting';
		input = '';
		pending = null;
		const stages = ['Extracting', 'Resolving', 'Running'] as const;
		let stage = 0;
		const timer = setInterval(() => {
			stage = Math.min(stage + 1, stages.length - 1);
			progress = stages[stage];
		}, 350);
		try {
			const result = await handleQuestion(question, config);
			applyResult(question, result);
		} catch (e) {
			messages = [
				...messages,
				{ question, result: null, error: e instanceof Error ? e.message : 'Request failed' }
			];
		} finally {
			clearInterval(timer);
			progress = null;
			busy = false;
		}
	}

	async function chooseCandidate(candidate: Candidate) {
		if (!config || !pending || !ambiguity || ambiguity.status !== 'ambiguous' || busy) return;
		busy = true;
		progress = 'Resolving';
		const question = pending.question;
		try {
			const resolutions = applyClarification(
				pending.resolutions,
				ambiguity.text,
				ambiguity.type,
				candidate
			);
			progress = 'Running';
			const result = await continueAfterResolution(
				question,
				pending.extraction,
				resolutions,
				config
			);
			messages = messages.slice(0, -1);
			applyResult(question, result);
		} catch (e) {
			messages = [
				...messages.slice(0, -1),
				{
					question,
					result: null,
					error: e instanceof Error ? e.message : 'Clarification failed'
				}
			];
			pending = null;
		} finally {
			progress = null;
			busy = false;
		}
	}
</script>

<main class="mx-auto min-h-screen max-w-2xl bg-gray-50 px-4 py-8 text-gray-900">
	<header class="mb-6 flex items-center justify-between gap-3">
		<h1 class="text-xl font-semibold tracking-tight">Local Text-to-SQL</h1>
		{#if modelStatus.state === 'ready'}
			<span class="rounded border border-green-300 bg-green-50 px-2 py-0.5 text-xs text-green-800"
				>Gemini Nano ready</span
			>
		{:else if modelStatus.state === 'downloading'}
			<span class="rounded border border-blue-300 bg-blue-50 px-2 py-0.5 text-xs text-blue-800"
				>Downloading {Math.round(modelStatus.progress * 100)}%</span
			>
		{/if}
	</header>

	{#if startupError}
		<p class="text-sm text-red-700">{startupError}</p>
	{:else if !ready}
		<p class="text-sm text-gray-500">Loading…</p>
	{:else}
		{#if modelStatus.state === 'checking'}
			<p class="mb-4 text-sm text-gray-500">Checking Gemini Nano availability…</p>
		{:else if modelStatus.state === 'downloadable'}
			<div class="mb-4 rounded border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
				<p class="mb-2">Gemini Nano can run locally in Chrome but needs a one-time download.</p>
				<button
					type="button"
					class="rounded border border-blue-700 bg-blue-700 px-3 py-1.5 text-white disabled:opacity-50"
					disabled={busy}
					onclick={downloadModel}
				>
					Download Gemini Nano
				</button>
			</div>
		{:else if modelStatus.state === 'downloading'}
			<p class="mb-4 text-sm text-blue-700">
				Downloading Gemini Nano… {Math.round(modelStatus.progress * 100)}%
			</p>
		{:else if modelStatus.state === 'unavailable'}
			<div class="mb-4 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
				<p class="font-medium">Gemini Nano is unavailable in this browser.</p>
				<p class="mt-1">{modelStatus.reason}</p>
				<p class="mt-2 text-xs">
					Requires Chrome 148+ desktop, 16 GB RAM, 4+ CPU cores, and ~22 GB free disk. The model
					downloads on first use via the Chrome Prompt API.
				</p>
			</div>
		{/if}

		<div class="mb-4 flex flex-wrap gap-2">
			{#each examples as example (example)}
				<button
					type="button"
					class="rounded border border-gray-300 bg-white px-2.5 py-1 text-left text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-50"
					disabled={!canAsk}
					onclick={() => (input = example)}
				>
					{example}
				</button>
			{/each}
		</div>

		<form
			class="mb-6 flex gap-2"
			onsubmit={(e) => {
				e.preventDefault();
				ask();
			}}
		>
			<input
				class="min-w-0 flex-1 rounded border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-gray-500 disabled:bg-gray-100"
				placeholder="Ask a question…"
				bind:value={input}
				disabled={!canAsk}
			/>
			<button
				type="submit"
				class="rounded border border-gray-800 bg-gray-900 px-3 py-2 text-sm text-white disabled:opacity-50"
				disabled={!canAsk || !input.trim()}
			>
				Ask
			</button>
		</form>

		{#if progress}
			<p class="mb-4 text-sm text-gray-500">{progress}…</p>
		{/if}

		<div class="space-y-5">
			{#each messages as item, i (i)}
				<div class="space-y-2 border-t border-gray-200 pt-4">
					<p class="text-sm font-medium">{item.question}</p>

					{#if item.error}
						<p class="text-sm text-red-700">{item.error}</p>
					{:else if item.result?.status === 'needs_clarification' && i === messages.length - 1 && ambiguity && ambiguity.status === 'ambiguous'}
						<p class="text-sm text-gray-600">
							Which <span class="font-medium">“{ambiguity.text}”</span>?
						</p>
						<div class="flex flex-col gap-2">
							{#each ambiguity.candidates.slice(0, 3) as candidate (candidate.id ?? candidate.value)}
								<button
									type="button"
									class="rounded border border-gray-300 bg-white px-3 py-2 text-left text-sm hover:bg-gray-100 disabled:opacity-50"
									disabled={busy}
									onclick={() => chooseCandidate(candidate)}
								>
									{candidateLabel(candidate)}
								</button>
							{/each}
						</div>
					{:else if item.result?.status === 'needs_clarification'}
						<p class="text-sm text-gray-500">Waiting for clarification…</p>
					{:else if item.result?.status === 'unresolved'}
						<p class="text-sm text-red-700">
							Could not resolve: {item.result.unresolved.map((u) => u.text).join(', ')}
						</p>
					{:else if item.result?.status === 'sql_error'}
						<p class="text-sm text-red-700">{item.result.errors.join('; ')}</p>
						<pre
							class="overflow-x-auto rounded border border-gray-200 bg-white p-3 text-xs text-gray-800">{item.result.sql}</pre>
					{:else if item.result?.status === 'complete'}
						<p class="whitespace-pre-line text-sm leading-relaxed">{item.result.answer}</p>
						<pre
							class="overflow-x-auto rounded border border-gray-200 bg-white p-3 text-xs text-gray-800">{item.result.sql}</pre>
						{#if item.result.result.length}
							{@const cols = columns(item.result.result)}
							<div class="overflow-x-auto">
								<table class="w-full border-collapse text-left text-xs">
									<thead>
										<tr>
											{#each cols as col (col)}
												<th class="border-b border-gray-300 px-2 py-1 font-medium">{col}</th>
											{/each}
										</tr>
									</thead>
									<tbody>
										{#each item.result.result as row, ri (ri)}
											<tr>
												{#each cols as col (col)}
													<td class="border-b border-gray-100 px-2 py-1">{String(row[col] ?? '')}</td>
												{/each}
											</tr>
										{/each}
									</tbody>
								</table>
							</div>
						{/if}
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</main>
