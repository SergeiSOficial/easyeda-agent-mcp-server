const MAX_TEXT_LENGTH = 30000;
const MAX_ARRAY_ITEMS = 50;

function replacer(_key: string, value: unknown): unknown {
	if (typeof value === 'string' && value.length > 4000) {
		const isLikelyBase64 = /^[A-Za-z0-9+/=\r\n]+$/.test(value.slice(0, 256));
		if (isLikelyBase64) {
			return `[base64 ${value.length} chars]`;
		}
		return `${value.slice(0, 4000)}... [truncated ${value.length - 4000} chars]`;
	}

	if (Array.isArray(value) && value.length > MAX_ARRAY_ITEMS) {
		return [
			...value.slice(0, MAX_ARRAY_ITEMS),
			`[truncated ${value.length - MAX_ARRAY_ITEMS} more items]`,
		];
	}

	return value;
}

export function stringifyResult(value: unknown): string {
	if (value === undefined) return 'ok';
	if (typeof value === 'string') return value.length > MAX_TEXT_LENGTH ? `${value.slice(0, MAX_TEXT_LENGTH)}... [truncated]` : value;

	const text = JSON.stringify(value, replacer, 2);
	if (!text) return String(value);
	return text.length > MAX_TEXT_LENGTH ? `${text.slice(0, MAX_TEXT_LENGTH)}... [truncated]` : text;
}

export function textResult(value: unknown) {
	return { content: [{ type: 'text' as const, text: stringifyResult(value) }] };
}
