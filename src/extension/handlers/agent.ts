import { API_MANIFEST } from '../../generated/api-manifest';
import { getConnectedAt, getLastError } from '../agent-state';

async function fileToBase64(file: Blob): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const dataUrl = reader.result as string;
			resolve(dataUrl.split(',')[1] || '');
		};
		reader.onerror = () => reject(new Error('Failed to read file result'));
		reader.readAsDataURL(file);
	});
}

async function serializeResult(value: any): Promise<any> {
	if (value instanceof File) {
		return {
			fileName: value.name,
			size: value.size,
			type: value.type,
			data: await fileToBase64(value),
		};
	}

	if (value instanceof Blob) {
		return {
			size: value.size,
			type: value.type,
			data: await fileToBase64(value),
		};
	}

	if (Array.isArray(value)) {
		return Promise.all(value.map((item) => serializeResult(item)));
	}

	if (value && typeof value === 'object') {
		const output: Record<string, any> = {};
		for (const [key, item] of Object.entries(value)) {
			output[key] = await serializeResult(item);
		}
		return output;
	}

	return value;
}

function resolveMethod(methodId: string): { target: any; methodName: string } {
	const manifestMethod = API_MANIFEST.methods.find((method) => method.id === methodId);
	if (!manifestMethod) {
		throw new Error(`Unknown EasyEDA API method: ${methodId}`);
	}

	const target = (eda as any)[manifestMethod.edaProperty];
	if (!target) {
		throw new Error(`EasyEDA API object not available: ${manifestMethod.edaProperty}`);
	}

	const fn = target[manifestMethod.methodName];
	if (typeof fn !== 'function') {
		throw new Error(`EasyEDA API method not available: ${methodId}`);
	}

	return { target, methodName: manifestMethod.methodName };
}

export const agentHandlers: Record<string, (params: Record<string, any>) => Promise<any>> = {
	'eda.ping': async (params) => ({
		pong: true,
		startedAt: params.startedAt,
		extensionTime: new Date().toISOString(),
	}),

	'eda.status': async () => {
		let currentDocument: unknown = null;
		try {
			currentDocument = await eda.dmt_SelectControl.getCurrentDocumentInfo();
		} catch (err) {
			currentDocument = { error: err instanceof Error ? err.message : String(err) };
		}

		return {
			connectedAt: getConnectedAt(),
			editorVersion: eda.sys_Environment.getEditorCurrentVersion(),
			editorCompiledDate: eda.sys_Environment.getEditorCompliedDate(),
			isClient: eda.sys_Environment.isClient(),
			isWeb: eda.sys_Environment.isWeb(),
			isEasyEDAPro: eda.sys_Environment.isEasyEDAProEdition(),
			isOnlineMode: eda.sys_Environment.isOnlineMode(),
			currentDocument,
			apiManifestVersion: API_MANIFEST.generatedFromVersion,
			apiMethodCount: API_MANIFEST.methods.length,
			lastError: getLastError(),
		};
	},

	'eda.lastError': async () => getLastError() ?? null,

	'eda.call': async (params) => {
		const method = String(params.method || '');
		const args = Array.isArray(params.args) ? params.args : [];
		const { target, methodName } = resolveMethod(method);
		const result = await target[methodName](...args);
		return serializeResult(result);
	},

	'eda.openDocs': async (params) => {
		const url = String(params.url || 'https://prodocs.easyeda.com/en/api/');
		eda.sys_Window.open(url, '_blank' as any);
		return { opened: url };
	},
};
