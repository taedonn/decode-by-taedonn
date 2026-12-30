<script lang="ts">
	import { showBytes, toBytes, toHex } from '#lib/codecs/bytes.js';
	import { decodeHex } from '#lib/codecs/hex.js';
	import { choice } from '#lib/preferences.svelte.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const separatorOptions = [
		{ value: 'space', label: 'Space' },
		{ value: 'none', label: 'None' }
	] as const;
	const separator = choice('hex-separator', ['space', 'none'], 'space');

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const between = separator.value;
		return [
			{
				label: 'Decode',
				result: 'Decoded',
				icon: icons.decode,
				run: (text: string) => showBytes(decodeHex(text))
			},
			{
				label: 'Encode',
				result: 'Encoded',
				icon: icons.lock,
				run: (text: string) => toHex(toBytes(text), between === 'space' ? ' ' : '')
			}
		];
	});
</script>

<CodecTool
	name="Hex"
	purpose="Decode & Encode"
	icon={icons.hexagon}
	description="Convert hex bytes to text and back."
	{actions}
	reversible
>
	{#snippet options()}
		<Select
			label="Separator"
			icon={icons.space}
			options={separatorOptions}
			bind:value={separator.value}
		/>
	{/snippet}
</CodecTool>
