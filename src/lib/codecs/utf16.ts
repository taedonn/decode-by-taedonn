import { describePosition, FormatError } from '#lib/formatters/error.js';

/**
 * Writes UTF-16 code units as \uXXXX. With `ascii`, printable ASCII characters stay as they are,
 * except for the backslash, so that the result can always be decoded again.
 */
export function encodeUtf16(text: string, escape: 'all' | 'ascii' = 'all'): string {
	return text.replace(
		escape === 'all' ? /[^]/g : /[^\n -[\]-~]/g,
		(unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`
	);
}

/** Replaces \uXXXX and \u{X} escapes. Other text stays as it is. */
export function decodeUtf16(text: string): string {
	return text.replace(
		/\\u(?:([\da-f]{4})|\{0*([\da-f]{1,6})\})?/gi,
		(match, unit: string | undefined, codePoint: string | undefined, position: number) => {
			const code = parseInt(unit ?? codePoint ?? '', 16);
			if (Number.isNaN(code) || code > 0x10ffff) {
				throw new FormatError(
					`${describePosition(text, position)}: Expected four hex digits, as in \\u30ab`,
					position,
					position + match.length
				);
			}
			return String.fromCodePoint(code);
		}
	);
}
