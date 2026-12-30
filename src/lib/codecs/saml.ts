import { FormatError } from '#lib/formatters/error.js';
import { decodeBase64, encodeBase64 } from './base64';
import { readText, toBytes } from './bytes';

/** How a SAML message is sent: in a URL, where it is compressed, or in a form. */
type SamlEncoding = 'deflate' | 'url' | 'base64';

async function transform(
	bytes: Uint8Array<ArrayBuffer>,
	stream: CompressionStream | DecompressionStream
): Promise<Uint8Array<ArrayBuffer>> {
	const result = new Blob([bytes]).stream().pipeThrough(stream);
	return new Uint8Array(await new Response(result).arrayBuffer());
}

export async function encodeSaml(text: string, encoding: SamlEncoding = 'deflate') {
	const bytes = toBytes(text);
	if (encoding === 'base64') return encodeBase64(bytes);
	const encoded = encodeBase64(await transform(bytes, new CompressionStream('deflate-raw')));
	return encoding === 'url' ? encodeURIComponent(encoded) : encoded;
}

const isXml = (bytes: Uint8Array<ArrayBuffer>) => /^\s*</.test(readText(bytes) ?? '');

/**
 * Decodes a SAML message, compressed or not. The input can also be URL encoded, or a whole URL or
 * form body with a SAMLRequest or SAMLResponse parameter.
 */
export async function decodeSaml(text: string): Promise<Uint8Array<ArrayBuffer>> {
	if (/^\s*</.test(text)) return toBytes(text); // Already decoded

	const message = /(?:^|[?&\s])SAML(?:Request|Response)=([^&#\s]*)/.exec(text)?.[1] ?? text;
	const fail = (reason: string): never => {
		throw new FormatError(reason, 0, text.length);
	};

	let bytes: Uint8Array<ArrayBuffer>;
	try {
		// Do not turn + into a space, because it is a Base64 character.
		bytes = decodeBase64(message.includes('%') ? decodeURIComponent(message) : message);
	} catch (error) {
		// The position is only right if the message is the whole input.
		if (error instanceof FormatError && message === text) throw error;
		return fail('The SAML message is not valid Base64.');
	}

	if (isXml(bytes)) return bytes;
	for (const format of ['deflate-raw', 'deflate'] as const) {
		try {
			const result = await transform(bytes, new DecompressionStream(format));
			if (isXml(result)) return result;
		} catch {
			// Not compressed in this format.
		}
	}
	return fail('This is not a SAML message. The decoded data is neither XML nor compressed XML.');
}
