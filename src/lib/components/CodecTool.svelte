<script lang="ts" module>
	/** Something to do with the input, as a button in the toolbar. */
	export interface Action {
		label: string;
		/** Title of the output, such as "Decoded" */
		result: string;
		/** Path data from icons.ts */
		icon: string;
		run: (text: string) => string | Promise<string>;
	}
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';
	import { linter, lintGutter, type Diagnostic } from '@codemirror/lint';
	import { Prec, type Extension } from '@codemirror/state';
	import { readText } from '#lib/codecs/bytes.js';
	import { FormatError } from '#lib/formatters/error.js';
	import { icons } from '#lib/icons.js';
	import { editorHeight } from '#lib/preferences.svelte.js';
	import { siteName } from '#lib/site.js';
	import Editor from './Editor.svelte';
	import Icon from './Icon.svelte';
	import ResizeHandle from './ResizeHandle.svelte';
	import Tooltip from './Tooltip.svelte';

	const privacy = 'Your input is never sent to a server.';
	/** Time without typing before the output is updated, in milliseconds */
	const updateDelay = 250;

	type TextError = Pick<FormatError, 'message' | 'from' | 'to'>;

	interface Props {
		name: string;
		/** What the page does, after the name in the title */
		purpose: string;
		/** Path data from icons.ts */
		icon: string;
		description: string;
		/** File types offered by the file picker */
		accept?: string;
		/** Highlighting for the input and the output */
		language?: Extension;
		/**
		 * The first one is the main one. A new list, for example after an option changed, updates the
		 * output.
		 */
		actions: readonly Action[];
		/** Whether there are two actions that undo each other */
		reversible?: boolean;
		/** Whether line breaks in files make no difference. If not, carriage returns are kept and shown. */
		normalizeLineBreaks?: boolean;
		/** Extra options for a specific tool */
		options?: Snippet;
	}

	let {
		name,
		purpose,
		icon,
		description,
		accept,
		language = [],
		actions,
		reversible = false,
		normalizeLineBreaks = false,
		options
	}: Props = $props();

	let editor = $state<{ scrollTo: (position: number) => void }>();
	let editorArea = $state<HTMLElement>();
	let fileInput = $state<HTMLInputElement>();
	let text = $state('');
	let output = $state('');
	/** Index of the last used action. After that, the output follows every edit. */
	let active = $state<number>();
	let error = $state('');
	/** An error found while typing, which is shown without moving the editors */
	let typingError = $state('');
	let notice = $state('');
	const title = $derived(`${name} ${purpose} · ${siteName}`);
	const summary = $derived(`${description} ${privacy}`);

	/** The last input that failed. The mark goes away as soon as the text changes. */
	let failure = $state.raw<{ text: string; error: TextError }>();
	const errorMarks = $derived.by(() => {
		const failed = failure;
		return linter(
			(view): Diagnostic[] =>
				failed?.text === view.state.doc.toString()
					? [
							{
								from: failed.error.from,
								to: failed.error.to,
								message: failed.error.message,
								severity: 'error'
							}
						]
					: [],
			{ delay: 0 }
		);
	});
	const extensions = $derived([
		language,
		Prec.high(lintGutter()), // Left of the line numbers
		errorMarks
	]);

	/** The action that just succeeded. Its button shows a check mark for a moment. */
	let done = $state<number | 'copy'>();
	let doneTimer: ReturnType<typeof setTimeout> | undefined;

	function clearMessages() {
		error = '';
		typingError = '';
		notice = '';
	}

	function succeed(action: number | 'copy') {
		clearMessages();
		done = action;
		clearTimeout(doneTimer);
		doneTimer = setTimeout(() => (done = undefined), 800);
	}

	function fail(message: string) {
		clearMessages();
		done = undefined;
		error = message;
	}

	/** What the output belongs to, to update it only when something changed. */
	let processed: { text: string; actions: readonly Action[] } | undefined;

	async function run(index: number, typing = false) {
		const current = { text, actions };
		processed = current;
		active = index;
		try {
			const result = await actions[index].run(current.text);
			if (processed !== current) return; // Something newer is running.
			output = result;
			failure = undefined;
			if (typing) error = typingError = '';
			else succeed(index);
		} catch (cause) {
			if (processed !== current) return;
			output = '';
			const message = cause instanceof Error ? cause.message : String(cause);
			failure = cause instanceof FormatError ? { text: current.text, error: cause } : undefined;
			if (typing && !error) typingError = message;
			else fail(message);
			if (!typing && failure) editor?.scrollTo(failure.error.from);
		}
	}

	function submit() {
		if (text !== '') void run(active ?? 0);
	}

	// Follow edits and options.
	$effect(() => {
		const input = text;
		const list = actions;
		const index = active;
		if (index === undefined) return;
		if (processed?.text === input && processed.actions === list) return;
		if (input === '') {
			processed = undefined;
			output = '';
			error = typingError = '';
			return;
		}
		const delay = processed?.text === input ? 0 : updateDelay;
		const timer = setTimeout(() => void run(index, true), delay);
		return () => clearTimeout(timer);
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(output);
			succeed('copy');
		} catch {
			fail('Could not copy to the clipboard.');
		}
	}

	async function openFile(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const file = input.files?.[0];
		if (!file) return;
		try {
			const content = readText(await file.arrayBuffer());
			// Other files would be changed by turning them into text, which gives a wrong result.
			if (content === undefined) fail(`${file.name} is not a UTF-8 text file.`);
			else {
				text = normalizeLineBreaks ? content.replaceAll('\r\n', '\n') : content;
				clearMessages();
				notice = `Opened ${file.name}.`;
			}
		} catch {
			fail('Could not read the file.');
		}
		input.value = ''; // Allow the same file to be selected again.
	}

	/** Continues with the output as the input, using the other action. */
	function swap() {
		if (active === undefined) return;
		text = output;
		void run(1 - active);
	}

	function clear() {
		text = output = '';
		active = undefined;
		processed = undefined;
		clearMessages();
	}
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={summary} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={summary} />
</svelte:head>

<div class="intro">
	<span class="tile"><Icon path={icon} size={24} /></span>
	<div>
		<h1>{name} {purpose}</h1>
		<p>
			{description}
			<span class="privacy"><Icon path={icons.lock} size={14} />{privacy}</span>
		</p>
	</div>
</div>

<div class="toolbar">
	{#each actions as action, index (action.label)}
		<button class={{ primary: index === 0 }} disabled={text === ''} onclick={() => run(index)}>
			<Icon path={done === index ? icons.success : action.icon} size={15} />{action.label}
		</button>
	{/each}
	{#if reversible}
		<button disabled={output === ''} onclick={swap}>
			<Icon path={icons.swap} size={15} />Swap
		</button>
	{/if}
	<button class="minor" disabled={text === ''} onclick={clear}>
		<Icon path={icons.clear} size={15} />Clear
	</button>
	{@render options?.()}
</div>

{#if error}
	<div class="error" role="alert">
		<Icon path={icons.error} />
		<span>{error}</span>
		<button aria-label="Dismiss error" onclick={() => (error = '')}>
			<Icon path={icons.close} />
			<Tooltip text="Dismiss" />
		</button>
	</div>
{/if}

<div
	class={['editor-area', editorHeight.value && 'resized']}
	style:height={editorHeight.value && `${editorHeight.value}px`}
	bind:this={editorArea}
>
	<div class="pane">
		<div class="title">
			<h2>Input</h2>
			<button class="square" aria-label="Open file" onclick={() => fileInput?.click()}>
				<Icon path={icons.open} />
				<Tooltip text="Open file" />
			</button>
			<input bind:this={fileInput} type="file" {accept} onchange={openFile} hidden />
		</div>
		<Editor
			bind:this={editor}
			bind:value={text}
			language={extensions}
			label={`${name} input`}
			onsubmit={submit}
		/>
	</div>
	<div class="pane">
		<div class="title">
			<h2>{active === undefined || output === '' ? 'Output' : actions[active].result}</h2>
			<span class="typing-error" title={typingError}>{typingError}</span>
			<button
				class={['square', done === 'copy' && 'done']}
				aria-label="Copy output"
				disabled={output === ''}
				onclick={copy}
			>
				<Icon path={done === 'copy' ? icons.success : icons.copy} />
				<Tooltip text="Copy" />
			</button>
		</div>
		<!-- Not bound, so that the copied text is always exactly the result. -->
		<Editor value={output} {language} label={`${name} output`} readOnly onsubmit={submit} />
	</div>
</div>

<ResizeHandle bind:height={editorHeight.value} target={editorArea} />

<p class="status" role="status">
	{#if notice}
		<Icon path={icons.success} />
		<span>{notice}</span>
	{/if}
</p>

<!-- Success is only shown visually, so announce it to screen readers. -->
<span class="visually-hidden" role="status">
	{done === undefined ? '' : done === 'copy' ? 'Copied.' : `${actions[done].result}.`}
</span>

<style>
	.intro {
		display: flex;
		align-items: center;
		gap: 0.875rem;
		margin: 0.25rem 0 1.25rem;
	}

	.tile {
		display: grid;
		flex: none;
		place-items: center;
		width: 3rem;
		height: 3rem;
		border-radius: 11px;
		background: var(--accent);
		color: var(--on-accent);
	}

	h1 {
		margin: 0;
		font-size: 1.5rem;
		line-height: 1.25;
		letter-spacing: -0.025em;
	}

	.intro p {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.125rem 0.75rem;
		margin: 0.125rem 0 0;
		color: var(--muted);
		font-size: 0.9375rem;
	}

	.privacy {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		color: var(--on-accent-soft);
		font-size: 0.8125rem;
		font-weight: 500;
	}

	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 0.375rem;
		margin-bottom: 0.75rem;
		font-size: 0.875rem;
	}

	button {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding-inline: 0.625rem;
		font-weight: 500;
	}

	button:not(:disabled):hover {
		border-color: var(--accent);
	}

	.primary {
		font-weight: 600;
		background: var(--accent);
		border-color: var(--accent);
		color: var(--on-accent);
	}

	.minor {
		color: var(--muted);
		font-weight: 400;
	}

	.square {
		position: relative;
		flex: none;
		justify-content: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border-color: transparent;
		color: var(--muted);
	}

	.square:not(:disabled):hover {
		color: var(--text);
	}

	.square.done,
	.square.done:hover {
		color: var(--accent);
	}

	.error {
		display: flex;
		align-items: flex-start;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
		padding: 0.5rem 0.5rem 0.5rem 0.75rem;
		border: 1px solid color-mix(in srgb, var(--error) 35%, transparent);
		border-radius: 8px;
		background: var(--error-soft);
		color: var(--error);
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1.5rem;
	}

	.error > :global(svg) {
		flex: none;
		margin-top: 0.25rem;
	}

	.error span {
		flex: 1;
		min-width: 0;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}

	.error button {
		position: relative;
		flex: none;
		justify-content: center;
		width: 1.5rem;
		height: 1.5rem;
		padding: 0;
		border-color: transparent;
		background: none;
		color: inherit;
	}

	.error button:hover {
		border-color: transparent;
		background: color-mix(in srgb, var(--error) 15%, transparent);
	}

	.editor-area {
		display: flex;
		flex: 1;
		min-height: 20rem;
		border: 1px solid var(--border);
		border-radius: 11px;
		overflow: hidden;
	}

	.editor-area:focus-within:has(:global(.cm-focused)) {
		border-color: var(--accent);
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 15%, transparent);
	}

	.editor-area.resized {
		flex: none;
		min-height: 0;
	}

	.pane {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}

	.pane + .pane {
		border-left: 1px solid var(--border);
	}

	/* Space taken by the floating search panel, which has one row, or two with replace. */
	.pane:has(:global(.search-panel)) {
		--search-space: calc(3.125rem + 2px);
	}

	.pane:has(:global(.search-panel.replacing)) {
		--search-space: calc(5.375rem + 2px);
	}

	/* Side by side, the editors would be too narrow on phones. */
	@media (max-width: 43rem) {
		.editor-area {
			flex-direction: column;
			min-height: 28rem;
		}

		.pane + .pane {
			border-top: 1px solid var(--border);
			border-left: none;
		}
	}

	.title {
		display: flex;
		flex: none;
		align-items: center;
		gap: 0.5rem;
		/* Room for the tooltip of the button, which is wider than the button. */
		padding: 0.25rem 0.75rem 0.25rem 0.875rem;
		border-bottom: 1px solid var(--border);
	}

	h2 {
		margin: 0;
		color: var(--muted);
		font-size: 0.8125rem;
		font-weight: 600;
	}

	.title .square {
		margin-left: auto;
	}

	.typing-error {
		overflow: hidden;
		color: var(--error);
		font-size: 0.8125rem;
		font-weight: 500;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	.status {
		display: flex;
		align-items: flex-start;
		gap: 0.4rem;
		/* One line plus the padding, so the editor does not shift when a message appears. */
		min-height: calc(1.5em + 1rem);
		margin: 0;
		padding-bottom: 1rem;
		color: var(--on-accent-soft);
		font-size: 0.875rem;
		font-weight: 500;
	}

	.status :global(svg) {
		margin-top: 0.15em;
	}

	.status span {
		min-width: 0;
		overflow-wrap: anywhere;
	}
</style>
