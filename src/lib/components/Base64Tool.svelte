<script lang="ts">
	import { decodeBase64, encodeBase64 } from '#lib/codecs/base64.js';
	import { byteFormats, showBytes, toBytes, type ByteFormat } from '#lib/codecs/bytes.js';
	import { choice } from '#lib/preferences.svelte.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const alphabetOptions = [
		{ value: 'standard', label: 'Standard' },
		{ value: 'url', label: 'URL-safe' }
	] as const;
	const alphabet = choice('base64-alphabet', ['standard', 'url'], 'standard');
	const to = choice<ByteFormat>('base64-to', ['text', 'hex', 'binary'], 'text');

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const format = to.value;
		const variant = alphabet.value;
		return [
			{
				label: 'Decode',
				result: 'Decoded',
				icon: icons.decode,
				run: (text: string) => showBytes(decodeBase64(text), format)
			},
			{
				label: 'Encode',
				result: 'Encoded',
				icon: icons.lock,
				run: (text: string) => encodeBase64(toBytes(text), variant)
			}
		];
	});
</script>

<CodecTool
	name="Base64"
	purpose="Decode & Encode"
	icon={icons.binary}
	description="Convert Base64 and Base64URL to text and back."
	{actions}
	reversible
>
	{#snippet options()}
		<Select
			label="Alphabet"
			icon={icons.type}
			options={alphabetOptions}
			bind:value={alphabet.value}
		/>
		<Select label="Decode to" icon={icons.text} options={byteFormats} bind:value={to.value} />
	{/snippet}
</CodecTool>
