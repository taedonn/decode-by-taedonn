import { icons } from './icons';

/** Each path is a page in src/routes. List it in static/sitemap.xml too. */
export const tools = [
	{ type: 'base64', path: '/', label: 'Base64', icon: icons.binary },
	{ type: 'url', path: '/url', label: 'URL', icon: icons.link },
	{ type: 'md5', path: '/md5', label: 'MD5', icon: icons.hash },
	{ type: 'saml', path: '/saml', label: 'SAML', icon: icons.shield },
	{ type: 'json', path: '/json', label: 'JSON', icon: icons.json },
	{
		type: 'quoted-printable',
		path: '/quoted-printable',
		label: 'Quoted-Printable',
		icon: icons.mail
	},
	{ type: 'utf16', path: '/utf16', label: 'UTF-16', icon: icons.type },
	{ type: 'hex', path: '/hex', label: 'Hex', icon: icons.hexagon },
	{ type: 'filetime', path: '/filetime', label: 'FILETIME', icon: icons.clock }
] as const;

export type ToolType = (typeof tools)[number]['type'];
