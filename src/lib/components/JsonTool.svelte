<script lang="ts">
	import { closeBrackets, closeBracketsKeymap } from '@codemirror/autocomplete';
	import { json } from '@codemirror/lang-json';
	import { keymap } from '@codemirror/view';
	import { formatJson, minifyJson } from '#lib/formatters/json.js';
	import { icons } from '#lib/icons.js';
	import { indentChoice } from '#lib/preferences.svelte.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const indents = [
		{ value: '2', label: '2 spaces' },
		{ value: '4', label: '4 spaces' },
		{ value: 'tab', label: 'Tab' }
	] as const;
	const indent = indentChoice('json');
	// Only here, because in other tools the added characters would be encoded too.
	const language = [json(), closeBrackets(), keymap.of(closeBracketsKeymap)];

	/** A byte order mark at the start of a file is not valid JSON. A space keeps error positions. */
	const clean = (text: string) => text.replace(/^\ufeff/, ' ');

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const width = indent.value;
		return [
			{
				label: 'Format',
				result: 'Formatted',
				icon: icons.format,
				run: (text: string) => formatJson(clean(text), width)
			},
			{
				label: 'Minify',
				result: 'Minified',
				icon: icons.minify,
				run: (text: string) => minifyJson(clean(text))
			}
		];
	});
</script>

<CodecTool
	name="JSON"
	purpose="Formatter"
	icon={icons.json}
	description="Format or minify JSON."
	accept=".json,application/json"
	{language}
	normalizeLineBreaks
	{actions}
>
	{#snippet options()}
		<Select label="Indent" icon={icons.indent} options={indents} bind:value={indent.value} />
	{/snippet}
</CodecTool>
