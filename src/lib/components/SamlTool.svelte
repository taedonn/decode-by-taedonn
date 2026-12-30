<script lang="ts">
	import { xml } from '@codemirror/lang-xml';
	import { byteFormats, showBytes } from '#lib/codecs/bytes.js';
	import { decodeSaml, encodeSaml } from '#lib/codecs/saml.js';
	import { findXmlError, formatXml } from '#lib/formatters/xml.js';
	import { choice } from '#lib/preferences.svelte.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const encodingOptions = [
		{ value: 'deflate', label: 'Deflate + Base64' },
		{ value: 'url', label: 'Deflate + Base64 + URL' },
		{ value: 'base64', label: 'Base64' }
	] as const;
	const encoding = choice('saml-as', ['deflate', 'url', 'base64'], 'deflate');
	const toOptions = [
		...byteFormats.slice(0, 1),
		{ value: 'formatted', label: 'Formatted XML' },
		...byteFormats.slice(1)
	] as const;
	const to = choice('saml-to', ['text', 'formatted', 'hex', 'binary'], 'text');
	const language = xml();

	async function decode(text: string, format: typeof to.value) {
		const bytes = await decodeSaml(text);
		if (format !== 'formatted') return showBytes(bytes, format);
		const result = showBytes(bytes);
		// Show XML with a mistake as it is.
		return findXmlError(result) ? result : formatXml(result);
	}

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const format = to.value;
		const type = encoding.value;
		return [
			{
				label: 'Decode',
				result: 'Decoded',
				icon: icons.decode,
				run: (text: string) => decode(text, format)
			},
			{
				label: 'Encode',
				result: 'Encoded',
				icon: icons.lock,
				run: (text: string) => encodeSaml(text, type)
			}
		];
	});
</script>

<CodecTool
	name="SAML"
	purpose="Decode & Encode"
	icon={icons.shield}
	description="Read SAML requests and responses, or encode them."
	{actions}
	reversible
	{language}
>
	{#snippet options()}
		<Select
			label="Encode as"
			icon={icons.shield}
			options={encodingOptions}
			bind:value={encoding.value}
		/>
		<Select label="Decode to" icon={icons.text} options={toOptions} bind:value={to.value} />
	{/snippet}
</CodecTool>
