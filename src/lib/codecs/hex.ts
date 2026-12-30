import { describePosition, FormatError } from '#lib/formatters/error.js';

/**
 * Reads hex digits in any case. Spaces, line breaks and , : ; - between them are ignored, and bytes
 * can start with 0x or \x.
 */
export function decodeHex(text: string): Uint8Array<ArrayBuffer> {
	const digits: string[] = [];
	const token = /(0x|\\x)?([\da-f]+)|[\s,:;-]+/iy;
	let end = 0;
	while (token.lastIndex < text.length) {
		const position = token.lastIndex;
		const match = token.exec(text);
		if (!match) {
			const character = String.fromCodePoint(text.codePointAt(position) ?? 0);
			throw new FormatError(
				`${describePosition(text, position)}: "${character}" is not a hex digit`,
				position,
				position + character.length
			);
		}
		const [, prefix, value] = match;
		if (!value) continue;
		// 0x1 is a whole byte.
		digits.push(prefix && value.length % 2 === 1 ? `0${value}` : value);
		end = token.lastIndex;
	}

	const all = digits.join('');
	if (all.length % 2 === 1) {
		throw new FormatError(
			'The last byte is incomplete. Each byte has two hex digits.',
			end - 1,
			end
		);
	}
	return Uint8Array.from({ length: all.length / 2 }, (_, i) =>
		parseInt(all.slice(i * 2, i * 2 + 2), 16)
	);
}
