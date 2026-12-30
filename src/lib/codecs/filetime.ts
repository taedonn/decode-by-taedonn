import { describePosition, FormatError } from '#lib/formatters/error.js';

type TimeZone = 'utc' | 'local';

/** Milliseconds from 1601, where FILETIME starts, to 1970 */
const epochOffset = 11_644_473_600_000n;
const ticksPerMillisecond = 10_000n;
/** The largest signed 64-bit integer, which Active Directory uses for "never" */
const never = 2n ** 63n - 1n;

/** Converts each line that is not empty. */
function convertLines(text: string, convert: (line: string) => string | undefined, hint: string) {
	let position = 0;
	return text
		.split('\n')
		.map((line) => {
			const from = position + line.length - line.trimStart().length;
			position += line.length + 1;
			const value = line.trim();
			if (value === '') return '';
			const result = convert(value);
			if (result === undefined) {
				throw new FormatError(
					`${describePosition(text, from)}: ${hint}`,
					from,
					from + value.length
				);
			}
			return result;
		})
		.join('\n');
}

/** Converts numbers of 100-nanosecond intervals since 1601 to dates, one per line. */
export function decodeFiletime(text: string, zone: TimeZone = 'utc'): string {
	const convert = (value: string) => {
		if (!/^\d+$/.test(value)) return undefined;
		const ticks = BigInt(value);
		if (ticks > never) return undefined;
		if (ticks === never) return 'Never';
		if (ticks === 0n) return 'Not set';

		const time = Number(ticks / ticksPerMillisecond - epochOffset);
		const minutes = zone === 'utc' ? 0 : -Math.round(new Date(time).getTimezoneOffset());
		const date = new Date(time + minutes * 60_000).toISOString().slice(0, -1);
		const fraction = String(ticks % ticksPerMillisecond).padStart(4, '0');
		return `${date}${fraction}${zone === 'utc' ? 'Z' : formatOffset(minutes)}`;
	};
	return convertLines(text, convert, 'Expected a whole number of up to 64 bits');
}

function formatOffset(minutes: number): string {
	const total = Math.abs(minutes);
	const parts = [Math.floor(total / 60), total % 60].map((part) => String(part).padStart(2, '0'));
	return (minutes < 0 ? '-' : '+') + parts.join(':');
}

const datePattern =
	/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.(\d{1,7}))?)?)?\s*(?:(Z|UTC)|([+-])(\d\d):?(\d\d))?$/i;

/** Converts dates to FILETIME, one per line. The zone is used for dates without their own. */
export function encodeFiletime(text: string, zone: TimeZone = 'utc'): string {
	const convert = (value: string) => {
		if (/^never$/i.test(value)) return String(never);
		if (/^not set$/i.test(value)) return '0';
		const match = datePattern.exec(value);
		if (!match) return undefined;
		const [year, month, day, hour, minute, second] = match
			.slice(1, 7)
			.map((part) => Number(part ?? 0));
		const [, , , , , , , fraction = '', utc, sign, offsetHours, offsetMinutes] = match;

		const fields = [year, month - 1, day, hour, minute, second] as const;
		let time = Date.UTC(...fields);
		// Dates such as February 30 would silently become a different day.
		const written = [year, month, day, hour, minute, second];
		const read = new Date(time).toISOString().match(/\d+/g)?.slice(0, 6).map(Number);
		if (written.join() !== read?.join()) return undefined;

		if (sign) {
			const offset = Number(offsetHours) * 60 + Number(offsetMinutes);
			time -= (sign === '-' ? -offset : offset) * 60_000;
		} else if (!utc && zone === 'local') time = new Date(...fields).getTime();

		const ticks =
			(BigInt(time) + epochOffset) * ticksPerMillisecond + BigInt(fraction.padEnd(7, '0'));
		return ticks < 0n ? undefined : String(ticks);
	};
	return convertLines(text, convert, 'Expected a date since 1601, such as 2026-12-30T09:00:00Z');
}
