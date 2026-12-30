<script lang="ts">
	import { byteFormats, showBytes, toBytes, type ByteFormat } from '#lib/codecs/bytes.js';
	import { decodeUtf16, encodeUtf16 } from '#lib/codecs/utf16.js';
	import { choice } from '#lib/preferences.svelte.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const escapeOptions = [
		{ value: 'all', label: 'Everything' },
		{ value: 'ascii', label: 'Non-ASCII only' }
	] as const;
	const escape = choice('utf16-escape', ['all', 'ascii'], 'all');
	const to = choice<ByteFormat>('utf16-to', ['text', 'hex', 'binary'], 'text');

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const format = to.value;
		const scope = escape.value;
		return [
			{
				label: 'Decode',
				result: 'Decoded',
				icon: icons.decode,
				run: (text: string) => showBytes(toBytes(decodeUtf16(text)), format)
			},
			{
				label: 'Encode',
				result: 'Encoded',
				icon: icons.lock,
				run: (text: string) => encodeUtf16(text, scope)
			}
		];
	});
</script>

<CodecTool
	name="UTF-16"
	purpose="Decode & Encode"
	icon={icons.type}
	description="Convert escapes such as \u30ab to text and back."
	{actions}
	reversible
>
	{#snippet options()}
		<Select label="Escape" icon={icons.type} options={escapeOptions} bind:value={escape.value} />
		<Select label="Decode to" icon={icons.text} options={byteFormats} bind:value={to.value} />
	{/snippet}
</CodecTool>
