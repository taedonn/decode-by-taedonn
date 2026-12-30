<script lang="ts">
	import { toBytes } from '#lib/codecs/bytes.js';
	import { md5 } from '#lib/codecs/md5.js';
	import { icons } from '#lib/icons.js';
	import CodecTool from './CodecTool.svelte';

	const actions = [
		{
			label: 'Hash',
			result: 'MD5 hash',
			icon: icons.hash,
			run: (text: string) => md5(toBytes(text))
		}
	];
</script>

<CodecTool
	name="MD5"
	purpose="Hash"
	icon={icons.hash}
	description="Get the MD5 hash of a text. It is not safe for passwords."
	{actions}
/>
