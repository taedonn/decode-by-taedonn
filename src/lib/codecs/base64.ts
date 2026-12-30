import { describePosition, FormatError } from '#lib/formatters/error.js';

export type Alphabet = 'standard' | 'url';

/** Encodes bytes. The URL-safe alphabet uses - and _ and leaves out the padding. */
export function encodeBase64(bytes: Uint8Array, alphabet: Alphabet = 'standard'): string {
	const parts: string[] = [];
	// In chunks, because the number of arguments is limited.
	for (let i = 0; i < bytes.length; i += 0x8000) {
		parts.push(String.fromCharCode(...bytes.subarray(i, i + 0x8000)));
	}
	const result = btoa(parts.join(''));
	if (alphabet === 'standard') return result;
	return result.replace(/=+$/, '').replaceAll('+', '-').replaceAll('/', '_');
}

/** Decodes both alphabets. Line breaks and missing padding are allowed. */
export function decodeBase64(text: string): Uint8Array<ArrayBuffer> {
	const invalid = text.search(/[^\w+/=\s-]/);
	if (invalid !== -1) {
		// A whole character, which can be two code units.
		const character = String.fromCodePoint(text.codePointAt(invalid) ?? 0);
		throw new FormatError(
			`${describePosition(text, invalid)}: "${character}" is not a Base64 character`,
			invalid,
			invalid + character.length
		);
	}
	// Not a single pattern, because that is very slow for a long row of = characters.
	const padding = text.indexOf('=');
	if (padding !== -1 && /[^\s=]/.test(text.slice(padding))) {
		throw new FormatError(
			`${describePosition(text, padding)}: "=" is only allowed at the end`,
			padding,
			padding + 1
		);
	}

	const digits = text.replace(/[\s=]/g, '').replaceAll('-', '+').replaceAll('_', '/');
	if (digits.length % 4 === 1) {
		const end = text.trimEnd().length;
		throw new FormatError('The Base64 text is incomplete.', end - 1, end);
	}
	return Uint8Array.from(atob(digits), (character) => character.charCodeAt(0));
}
