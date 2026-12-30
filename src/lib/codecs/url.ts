import { describePosition, FormatError } from '#lib/formatters/error.js';
import { NotTextError, toBytes, readText } from './bytes';

/** Encodes everything except letters, digits and - _ . ! ~ * ' ( ) */
export function encodeUrl(text: string, space: 'percent' | 'plus' = 'percent'): string {
	// Half of a surrogate pair cannot be encoded. UTF-8 replaces it.
	const encoded = encodeURIComponent(readText(toBytes(text)) ?? text);
	return space === 'plus' ? encoded.replaceAll('%20', '+') : encoded;
}

export function decodeUrl(text: string, plus: 'space' | 'plus' = 'space'): string {
	const invalid = text.search(/%(?![\da-f]{2})/i);
	if (invalid !== -1) {
		throw new FormatError(
			`${describePosition(text, invalid)}: "%" must be followed by two hex digits`,
			invalid,
			invalid + 1
		);
	}
	try {
		return decodeURIComponent(plus === 'space' ? text.replaceAll('+', ' ') : text);
	} catch {
		throw new NotTextError();
	}
}
