# Decode by Taedonn

Decode and encode Base64, URL, SAML, Quoted-Printable, UTF-16, hex and more in your browser. **Your input is never sent to a server.**

**[decode.taedonn.com](https://decode.taedonn.com)**

## Features

Paste your text or open a file, and press Decode or Encode. Ctrl+Enter repeats the last action, or decodes. After that, the result follows every edit. Swap continues with the result as the input. Errors are marked in the input. The editors have search, dark mode, full width and an adjustable height.

| Page             | What it does                                                                                       |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| Base64           | Encodes with the standard or the URL-safe alphabet (Base64URL, without padding), and decodes both  |
| URL              | Percent-encoding, with a choice between `%20` and `+` for spaces                                   |
| MD5              | The MD5 hash of a text                                                                             |
| SAML             | Decodes requests and responses, compressed or not, also from a whole URL. Can format the XML       |
| JSON             | Formats or minifies. Only whitespace changes, so large integers and duplicate keys stay as written |
| Quoted-Printable | The encoding of email texts                                                                        |
| UTF-16           | Escapes such as `\u30ab`, for every character or only for those that are not ASCII                 |
| Hex              | Hex bytes, also with `0x`, `\x`, commas or colons                                                  |
| FILETIME         | `pwdLastSet` and other Windows timestamps, one per line, in UTC or local time, with full precision |

Base64, SAML, Quoted-Printable and UTF-16 can also be decoded to hex or binary, for data that is not UTF-8 text.

## Privacy

Everything runs in your browser. The site is a set of static files with no backend. The site's own cookies only store your preferences, such as the theme and the selected options, and never your input. Ads come from Google AdSense and visits are counted with Google Analytics. Both load scripts from Google and may set their own cookies.

Found a bug or have an idea? [Open an issue](https://github.com/taedonn/decode-by-taedonn/issues).

## License

Copyright (c) 2026 [taedonn](https://github.com/taedonn)

Licensed under the [GNU Affero General Public License v3.0](LICENSE). If you run a modified version as a website, you must offer its source code to its users under the same license.
