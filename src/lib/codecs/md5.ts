import { toHex } from './bytes';

const shifts = [
	[7, 12, 17, 22],
	[5, 9, 14, 20],
	[4, 11, 16, 23],
	[6, 10, 15, 21]
];
const constants = Array.from({ length: 64 }, (_, i) =>
	Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32)
);

/** MD5 as described in RFC 1321. Browsers do not offer it, because it is not secure. */
export function md5(bytes: Uint8Array): string {
	// The message, a 1 bit, zeros, and the length in bits as a 64-bit integer.
	const padded = new Uint8Array((((bytes.length + 8) >> 6) + 1) * 64);
	padded.set(bytes);
	padded[bytes.length] = 0x80;
	const view = new DataView(padded.buffer);
	view.setBigUint64(padded.length - 8, BigInt(bytes.length) * 8n, true);

	const state = new Uint32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476]);
	const words = new Uint32Array(16);
	for (let block = 0; block < padded.length; block += 64) {
		for (let i = 0; i < 16; i++) words[i] = view.getUint32(block + i * 4, true);

		let [a, b, c, d] = state;
		for (let i = 0; i < 64; i++) {
			const round = i >> 4;
			let mixed: number;
			let index: number;
			if (round === 0) {
				mixed = (b & c) | (~b & d);
				index = i;
			} else if (round === 1) {
				mixed = (d & b) | (~d & c);
				index = (5 * i + 1) % 16;
			} else if (round === 2) {
				mixed = b ^ c ^ d;
				index = (3 * i + 5) % 16;
			} else {
				mixed = c ^ (b | ~d);
				index = (7 * i) % 16;
			}
			const sum = (a + mixed + constants[i] + words[index]) | 0;
			const shift = shifts[round][i % 4];
			a = d;
			d = c;
			c = b;
			b = (b + ((sum << shift) | (sum >>> (32 - shift)))) | 0;
		}
		state[0] += a;
		state[1] += b;
		state[2] += c;
		state[3] += d;
	}

	const result = new DataView(new ArrayBuffer(16));
	state.forEach((word, i) => result.setUint32(i * 4, word, true));
	return toHex(new Uint8Array(result.buffer));
}
