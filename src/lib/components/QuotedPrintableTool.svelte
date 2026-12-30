<script lang="ts">
	import { byteFormats, showBytes, type ByteFormat } from '#lib/codecs/bytes.js';
	import { decodeQuotedPrintable, encodeQuotedPrintable } from '#lib/codecs/quoted-printable.js';
	import { choice } from '#lib/preferences.svelte.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const to = choice<ByteFormat>('quoted-printable-to', ['text', 'hex', 'binary'], 'text');

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const format = to.value;
		return [
			{
				label: 'Decode',
				result: 'Decoded',
				icon: icons.decode,
				run: (text: string) => showBytes(decodeQuotedPrintable(text), format)
			},
			{ label: 'Encode', result: 'Encoded', icon: icons.lock, run: encodeQuotedPrintable }
		];
	});
</script>

<CodecTool
	name="Quoted-Printable"
	purpose="Decode & Encode"
	icon={icons.mail}
	description="Convert the text encoding of emails to plain text and back."
	{actions}
	reversible
>
	{#snippet options()}
		<Select label="Decode to" icon={icons.text} options={byteFormats} bind:value={to.value} />
	{/snippet}
</CodecTool>
