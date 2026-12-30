<script lang="ts">
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { foldedRanges, unfoldEffect } from '@codemirror/language';
	import {
		Compartment,
		EditorState,
		Prec,
		type Extension,
		type StateEffect
	} from '@codemirror/state';
	import { EditorView, keymap } from '@codemirror/view';
	import { editorSetup } from '#lib/editor-setup.js';
	import { darkMode } from '#lib/preferences.svelte.js';

	interface Props {
		value: string;
		/** Extensions that can change, such as highlighting and linting */
		language: Extension;
		label: string;
		/** Whether the text can only be read, searched and copied */
		readOnly?: boolean;
		onsubmit?: () => void;
	}

	let { value = $bindable(), language, label, readOnly = false, onsubmit }: Props = $props();

	const languageSlot = new Compartment();
	const themeSlot = new Compartment();
	let view = $state.raw<EditorView>();

	const mount: Attachment<HTMLElement> = (parent) => {
		// Read initial values only. The effects below apply later changes without recreating the editor.
		const editor = untrack(
			() =>
				new EditorView({
					parent,
					doc: value,
					extensions: [
						editorSetup,
						EditorState.readOnly.of(readOnly),
						Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => (onsubmit?.(), true) }])),
						EditorView.lineWrapping,
						EditorView.contentAttributes.of({ 'aria-label': label }),
						languageSlot.of(language),
						themeSlot.of(EditorView.darkTheme.of(darkMode.on)),
						EditorView.updateListener.of((update) => {
							if (update.docChanged) value = update.state.doc.toString();
						})
					]
				})
		);
		view = editor;

		return () => {
			editor.destroy();
			view = undefined;
		};
	};

	/** Scrolls to a position in the text, unfolding the code around it. */
	export function scrollTo(position: number) {
		if (!view) return;
		const effects: StateEffect<unknown>[] = [EditorView.scrollIntoView(position, { y: 'center' })];
		foldedRanges(view.state).between(position, position, (from, to) => {
			effects.push(unfoldEffect.of({ from, to }));
		});
		view.dispatch({ effects });
	}

	$effect(() => {
		view?.dispatch({ effects: languageSlot.reconfigure(language) });
	});

	$effect(() => {
		view?.dispatch({ effects: themeSlot.reconfigure(EditorView.darkTheme.of(darkMode.on)) });
	});

	$effect(() => {
		if (view && value !== view.state.doc.toString()) {
			view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: value } });
		}
	});
</script>

<div class="editor" {@attach mount}></div>

<style>
	.editor {
		flex: 1;
		min-height: 0;
	}
</style>
