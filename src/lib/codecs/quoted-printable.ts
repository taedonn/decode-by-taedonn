import { describePosition, FormatError } from '#lib/formatters/error.js';
import { toBytes } from './bytes';

const maxLineLength = 76;

/** Encodes text as described in RFC 2045. Line breaks stay as they are. */
export function encodeQuotedPrintable(text: string): string {
	const parts = text.split(/(\r?\n)/);
	return parts.map((part, i) => (i % 2 === 1 ? part : encodeLine(part))).join('');
}

function encodeLine(line: string): string {
	const bytes = toBytes(line);
	const lines: string[] = [];
	let current = '';
	bytes.forEach((byte, i) => {
		const isSpace = byte === 0x20 || byte === 0x09;
		const isPrintable = byte > 0x20 && byte < 0x7f && byte !== 0x3d;
		// Spaces at the end of a line can get lost in transit.
		const isLiteral = isPrintable || (isSpace && i < bytes.length - 1);
		const encoded = isLiteral
			? String.fromCharCode(byte)
			: `=${byte.toString(16).toUpperCase().padStart(2, '0')}`;
		// Leaves room for the = that continues the line.
		if (current.length + encoded.length > maxLineLength - 1) {
			lines.push(current);
			current = '';
		}
		current += encoded;
	});
	return [...lines, current].join('=\n');
}

export function decodeQuotedPrintable(text: string): Uint8Array<ArrayBuffer> {
	// The decoded text is never longer than the encoded one.
	const result = new Uint8Array(toBytes(text).length);
	let length = 0;
	let position = 0;
	const addText = (end: number) => {
		const bytes = toBytes(text.slice(position, end));
		result.set(bytes, length);
		length += bytes.length;
	};

	// A continued line, a byte, an invalid = or spaces at the end of a line, which do not count.
	const pattern = /=[ \t]*(?:\r?\n|$)|=([\da-f]{2})|=|(?<![ \t])[ \t]+(?=\r?\n|$)/gi;
	for (const match of text.matchAll(pattern)) {
		if (match[0] === '=' && match.index < text.length - 1) {
			throw new FormatError(
				`${describePosition(text, match.index)}: "=" must be followed by two hex digits or a line break`,
				match.index,
				match.index + 1
			);
		}
		addText(match.index);
		if (match[1]) result[length++] = parseInt(match[1], 16);
		position = match.index + match[0].length;
	}
	addText(text.length);
	return result.slice(0, length);
}
