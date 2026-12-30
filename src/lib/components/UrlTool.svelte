<script lang="ts">
	import { decodeUrl, encodeUrl } from '#lib/codecs/url.js';
	import { choice } from '#lib/preferences.svelte.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const spaceOptions = [
		{ value: 'percent', label: '%20' },
		{ value: 'plus', label: '+' }
	] as const;
	const space = choice('url-space', ['percent', 'plus'], 'percent');
	const plusOptions = [
		{ value: 'space', label: 'Space' },
		{ value: 'plus', label: '+' }
	] as const;
	const plus = choice('url-plus', ['space', 'plus'], 'space');

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const encodedSpace = space.value;
		const decodedPlus = plus.value;
		return [
			{
				label: 'Decode',
				result: 'Decoded',
				icon: icons.decode,
				run: (text: string) => decodeUrl(text, decodedPlus)
			},
			{
				label: 'Encode',
				result: 'Encoded',
				icon: icons.lock,
				run: (text: string) => encodeUrl(text, encodedSpace)
			}
		];
	});
</script>

<CodecTool
	name="URL"
	purpose="Decode & Encode"
	icon={icons.link}
	description="Convert percent-encoded text to plain text and back."
	{actions}
	reversible
>
	{#snippet options()}
		<Select label="Decode + as" icon={icons.plus} options={plusOptions} bind:value={plus.value} />
		<Select
			label="Encode space as"
			icon={icons.space}
			options={spaceOptions}
			bind:value={space.value}
		/>
	{/snippet}
</CodecTool>
