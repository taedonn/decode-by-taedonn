import { createHash } from 'node:crypto';
import { deflateRawSync, deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { FormatError } from '#lib/formatters/error.js';
import { decodeBase64, encodeBase64 } from './base64';
import { NotTextError, showBytes, toBytes } from './bytes';
import { decodeFiletime, encodeFiletime } from './filetime';
import { decodeHex } from './hex';
import { md5 } from './md5';
import { decodeQuotedPrintable, encodeQuotedPrintable } from './quoted-printable';
import { decodeSaml, encodeSaml } from './saml';
import { decodeUrl, encodeUrl } from './url';
import { decodeUtf16, encodeUtf16 } from './utf16';

const sample = 'Hello, 안녕하세요 👋\r\n\ttab = 100% "a+b/c?" \\ \u0000 end ';

/** Returns the error message and the part of the text that it marks. */
function catchError(text: string, decode: (text: string) => unknown) {
	try {
		decode(text);
	} catch (error) {
		if (error instanceof FormatError) return [error.message, text.slice(error.from, error.to)];
		throw error;
	}
	return undefined;
}

describe('showBytes', () => {
	it('shows bytes in each format', () => {
		expect(showBytes(toBytes('Hé'))).toBe('Hé');
		expect(showBytes(toBytes('Hé'), 'hex')).toBe('48 c3 a9');
		expect(showBytes(toBytes('Hé'), 'binary')).toBe('01001000 11000011 10101001');
	});

	it('does not show other data as text', () => {
		expect(() => showBytes(new Uint8Array([0xff, 0xd8]))).toThrow(NotTextError);
	});
});

describe('Base64', () => {
	it('matches Node', () => {
		const bytes = Uint8Array.from({ length: 100_001 }, (_, i) => (i * 31) % 256);
		expect(encodeBase64(bytes)).toBe(Buffer.from(bytes).toString('base64'));
		expect(encodeBase64(bytes, 'url')).toBe(Buffer.from(bytes).toString('base64url'));
		expect(decodeBase64(encodeBase64(bytes))).toEqual(bytes);
		expect(decodeBase64(encodeBase64(bytes, 'url'))).toEqual(bytes);
	});

	it('accepts line breaks and missing padding', () => {
		expect(showBytes(decodeBase64(' SGVs\r\nbG8 \n'))).toBe('Hello');
		expect(showBytes(decodeBase64('SGVsbG8=\n'))).toBe('Hello');
	});

	it('stays fast for a long row of padding', () => {
		const start = performance.now();
		expect(decodeBase64('='.repeat(1_000_000))).toHaveLength(0);
		expect(performance.now() - start).toBeLessThan(1000);
	});

	it.each([
		['SGVs\nb*8=', 'Line 2, column 2: "*" is not a Base64 character', '*'],
		['SG👋', 'Line 1, column 3: "👋" is not a Base64 character', '👋'],
		['SGU=SGU=', 'Line 1, column 4: "=" is only allowed at the end', '='],
		['SGVsb\n', 'The Base64 text is incomplete.', 'b']
	])('rejects %j', (text, message, marked) => {
		expect(catchError(text, decodeBase64)).toEqual([message, marked]);
	});
});

describe('URL', () => {
	it('encodes and decodes', () => {
		expect(encodeUrl('a b&c=한/+')).toBe('a%20b%26c%3D%ED%95%9C%2F%2B');
		expect(encodeUrl('a b+', 'plus')).toBe('a+b%2B');
		expect(decodeUrl('a+b%2B')).toBe('a b+');
		expect(decodeUrl('a+b%2B', 'plus')).toBe('a+b+');
		expect(decodeUrl(encodeUrl(sample))).toBe(sample);
		expect(decodeUrl(encodeUrl(sample, 'plus'))).toBe(sample);
	});

	it('handles half of a surrogate pair', () => {
		expect(encodeUrl('\ud83d')).toBe('%EF%BF%BD');
	});

	it('rejects invalid input', () => {
		expect(catchError('100% %4', decodeUrl)?.[0]).toMatch(/^Line 1, column 4: /);
		expect(() => decodeUrl('%B0%A1')).toThrow(NotTextError);
	});
});

describe('MD5', () => {
	it('matches Node at every padding length', () => {
		for (let length = 0; length < 200; length++) {
			const bytes = Uint8Array.from({ length }, (_, i) => (i * 7 + length) % 256);
			expect(md5(bytes)).toBe(createHash('md5').update(bytes).digest('hex'));
		}
	});
});

describe('SAML', () => {
	const xml = '<samlp:Response ID="1"><a>한글</a></samlp:Response>';
	const deflated = deflateRawSync(xml).toString('base64');
	const decode = async (text: string) => showBytes(await decodeSaml(text));

	it.each(['deflate', 'url', 'base64'] as const)('decodes what it encodes as %s', async (type) => {
		expect(await decode(await encodeSaml(xml, type))).toBe(xml);
	});

	it.each([
		['compressed', deflated],
		['with a zlib header', deflateSync(xml).toString('base64')],
		['URL encoded', encodeURIComponent(deflated)],
		['a URL', `https://a.com/sso?x=1&SAMLRequest=${encodeURIComponent(deflated)}&RelayState=2`],
		['a form body', `SAMLResponse=${encodeURIComponent(Buffer.from(xml).toString('base64'))}`],
		['XML', xml]
	])('decodes input that is %s', async (_, text) => {
		expect(await decode(text)).toBe(xml);
	});

	it.each(['SGVsbG8=', 'SAMLRequest=***', '%E0%A4%A', 'a*'])('rejects %j', async (text) => {
		await expect(decodeSaml(text)).rejects.toThrow(FormatError);
	});
});

describe('Quoted-Printable', () => {
	it('encodes special characters and spaces at the end of a line', () => {
		expect(encodeQuotedPrintable('a=é \nb\t')).toBe('a=3D=C3=A9=20\nb=09');
	});

	it('limits the line length', () => {
		const text = `${'한글 test '.repeat(40)}\r\nend`;
		const encoded = encodeQuotedPrintable(text);
		expect(Math.max(...encoded.split('\n').map((line) => line.length))).toBeLessThanOrEqual(76);
		expect(showBytes(decodeQuotedPrintable(encoded))).toBe(text);
	});

	it('decodes', () => {
		const decode = (text: string) => showBytes(decodeQuotedPrintable(text));
		expect(decode('a=\r\nb= \nc  \nd=3d=C3=A9é=')).toBe('abc\nd=éé');
		expect(decode(encodeQuotedPrintable(sample))).toBe(sample);
	});

	it('rejects an invalid escape', () => {
		expect(catchError('ok\na=b', decodeQuotedPrintable)).toEqual([
			'Line 2, column 2: "=" must be followed by two hex digits or a line break',
			'='
		]);
	});
});

describe('UTF-16', () => {
	it('encodes and decodes', () => {
		expect(encodeUtf16('A한👋')).toBe('\\u0041\\ud55c\\ud83d\\udc4b');
		expect(encodeUtf16('A [\\] 한\n', 'ascii')).toBe('A [\\u005c] \\ud55c\n');
		expect(decodeUtf16('x \\u30ab\\u30EC \\u{1f44b}')).toBe('x カレ 👋');
		expect(decodeUtf16(encodeUtf16(sample))).toBe(sample);
		expect(decodeUtf16(encodeUtf16(sample, 'ascii'))).toBe(sample);
	});

	it.each(['\\u30a', '\\u{110000}', '\\u'])('rejects %j', (text) => {
		expect(() => decodeUtf16(text)).toThrow(FormatError);
	});
});

describe('Hex', () => {
	it.each([
		'48656c6c6f',
		'48 65 6C 6C 6F\n',
		'0x48, 0x65, 0x6c, 0x6c, 0x6f',
		'\\x48\\x65\\x6c6c6f'
	])('decodes %j', (text) => {
		expect(showBytes(decodeHex(text))).toBe('Hello');
	});

	it('pads single digits after a prefix', () => {
		expect(decodeHex('0x9 0xA')).toEqual(new Uint8Array([9, 10]));
	});

	it.each([
		['48 6g', 'Line 1, column 5: "g" is not a hex digit', 'g'],
		['48 6 ', 'The last byte is incomplete. Each byte has two hex digits.', '6']
	])('rejects %j', (text, message, marked) => {
		expect(catchError(text, decodeHex)).toEqual([message, marked]);
	});
});

describe('FILETIME', () => {
	it('converts in both directions without losing precision', () => {
		// 1970 is a known value.
		expect(decodeFiletime('116444736000000000')).toBe('1970-01-01T00:00:00.0000000Z');
		const ticks = '133484652001234567\n\n1\n0\n9223372036854775807';
		const dates = decodeFiletime(ticks);
		expect(dates).toBe(
			'2023-12-31T03:00:00.1234567Z\n\n1601-01-01T00:00:00.0000001Z\nNot set\nNever'
		);
		expect(encodeFiletime(dates)).toBe(ticks);
		expect(encodeFiletime(decodeFiletime(ticks, 'local'))).toBe(ticks);
	});

	it('reads dates with and without a time zone', () => {
		const expected = '116444736000000000';
		expect(encodeFiletime('1970-01-01')).toBe(expected);
		expect(encodeFiletime('1970-01-01 09:00 +09:00')).toBe(expected);
		expect(encodeFiletime('1969-12-31T19:00:00-0500', 'local')).toBe(expected);
		const local = decodeFiletime('133484652000000000', 'local').slice(0, 19);
		expect(encodeFiletime(local, 'local')).toBe('133484652000000000');
	});

	it.each(['12a', '-1', '9223372036854775808'])('rejects the number %j', (text) => {
		expect(catchError(`1\n ${text}`, decodeFiletime)?.[1]).toBe(text);
	});

	it.each(['2026-02-30', '1600-12-31', 'tomorrow', '2026-01-01T25:00'])(
		'rejects the date %j',
		(text) => {
			expect(() => encodeFiletime(text)).toThrow(FormatError);
		}
	);
});
