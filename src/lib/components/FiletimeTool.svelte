<script lang="ts">
	import { decodeFiletime, encodeFiletime } from '#lib/codecs/filetime.js';
	import { choice } from '#lib/preferences.svelte.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';
	import Select from './Select.svelte';

	const zoneOptions = [
		{ value: 'utc', label: 'UTC' },
		{ value: 'local', label: 'Local' }
	] as const;
	const zone = choice('filetime-zone', ['utc', 'local'], 'utc');

	// Read here, so that changing an option updates the output.
	const actions = $derived.by(() => {
		const timeZone = zone.value;
		return [
			{
				label: 'Decode',
				result: 'Decoded',
				icon: icons.decode,
				run: (text: string) => decodeFiletime(text, timeZone)
			},
			{
				label: 'Encode',
				result: 'Encoded',
				icon: icons.lock,
				run: (text: string) => encodeFiletime(text, timeZone)
			}
		];
	});
</script>

<CodecTool
	name="FILETIME"
	purpose="Decode & Encode"
	icon={icons.clock}
	description="Convert pwdLastSet and other Windows timestamps to dates and back."
	{actions}
	reversible
>
	{#snippet options()}
		<Select label="Time zone" icon={icons.clock} options={zoneOptions} bind:value={zone.value} />
	{/snippet}
</CodecTool>
