/** Ways to show decoded bytes, for the "Decode to" option. */
export const byteFormats = [
	{ value: 'text', label: 'Text' },
	{ value: 'hex', label: 'Hex' },
	{ value: 'binary', label: 'Binary' }
] as const;

export type ByteFormat = (typeof byteFormats)[number]['value'];

const encoder = new TextEncoder();
// Strict, so that bytes that are not text are never replaced without notice. Keeps a byte order mark.
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });

/** Encodes text as UTF-8. */
export function toBytes(text: string): Uint8Array<ArrayBuffer> {
	return encoder.encode(text);
}

/** Decodes UTF-8, or returns undefined if the bytes are something else. */
export function readText(bytes: BufferSource): string | undefined {
	try {
		return decoder.decode(bytes);
	} catch {
		return undefined;
	}
}

export function toHex(bytes: Uint8Array, separator = ''): string {
	return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join(separator);
}

/** Shows bytes in the selected format. Throws an error if they are not text but should be. */
export function showBytes(bytes: Uint8Array<ArrayBuffer>, format: ByteFormat = 'text'): string {
	if (format === 'hex') return toHex(bytes, ' ');
	if (format === 'binary') {
		return Array.from(bytes, (byte) => byte.toString(2).padStart(8, '0')).join(' ');
	}
	const text = readText(bytes);
	if (text === undefined) throw new NotTextError();
	return text;
}

export class NotTextError extends Error {
	override name = 'NotTextError';

	constructor() {
		super('The decoded data is not UTF-8 text.');
	}
}
