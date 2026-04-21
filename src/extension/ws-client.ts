import { componentHandlers } from './handlers/component';
import { trackHandlers } from './handlers/track';
import { viaHandlers } from './handlers/via';
import { netHandlers } from './handlers/net';
import { drcHandlers } from './handlers/drc';
import { documentHandlers } from './handlers/document';
import { schComponentHandlers } from './handlers/sch-component';
import { schWireHandlers } from './handlers/sch-wire';
import { schDocumentHandlers } from './handlers/sch-document';
import { schSelectHandlers } from './handlers/sch-select';
import { schPrimitiveHandlers } from './handlers/sch-primitive';
import { libraryHandlers } from './handlers/library';
import { pourFillHandlers } from './handlers/pour-fill';
import { manufactureHandlers } from './handlers/manufacture';
import { layerHandlers } from './handlers/layer';
import { pcbPrimitiveHandlers } from './handlers/pcb-primitive';
import { agentHandlers } from './handlers/agent';
import { markConnected, recordAgentError } from './agent-state';

const WS_ID = 'mcp-bridge';
const WS_URL = 'ws://127.0.0.1:15168';
const RETRY_BASE_MS = 1500;
const RETRY_MAX_MS = 15000;

let started = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;
let retryAttempt = 0;
let connected = false;

const allHandlers: Record<string, (params: Record<string, any>) => Promise<any>> = {
	...agentHandlers,
	...componentHandlers,
	...trackHandlers,
	...viaHandlers,
	...netHandlers,
	...drcHandlers,
	...documentHandlers,
	...schComponentHandlers,
	...schWireHandlers,
	...schDocumentHandlers,
	...schSelectHandlers,
	...schPrimitiveHandlers,
	...libraryHandlers,
	...pourFillHandlers,
	...manufactureHandlers,
	...layerHandlers,
	...pcbPrimitiveHandlers,
};

export function startMcpBridge(extensionUuid: string): void {
	if (started) return;
	started = true;
	connectToMcpServer(extensionUuid);
}

export function connectToMcpServer(extensionUuid: string): void {
	try {
		eda.sys_WebSocket.register(
			WS_ID,
			WS_URL,
			async (event: MessageEvent<any>) => {
				let id: string | undefined;
				let method: string | undefined;
				try {
					const message = typeof event.data === 'string' ? event.data : String(event.data);
					const request = JSON.parse(message);
					id = request.id;
					method = request.method;
					if (typeof method !== 'string') {
						throw new Error('Bridge request missing method');
					}
					const params: Record<string, any> = request.params || {};

					const handler = allHandlers[method];
					if (!handler) {
						sendResponse(extensionUuid, id!, undefined, `Unknown method: ${method}`);
						return;
					}

					const result = await handler(params);
					sendResponse(extensionUuid, id!, result);
				} catch (err: any) {
					recordAgentError(err, method);
					const errorMsg = err instanceof Error ? err.message : String(err);
					if (id) {
						sendResponse(extensionUuid, id, undefined, errorMsg);
					}
				}
			},
			() => {
				connected = true;
				retryAttempt = 0;
				markConnected();
			},
			extensionUuid,
		);
	} catch (err) {
		recordAgentError(err);
	}

	scheduleReconnect(extensionUuid);
}

function scheduleReconnect(extensionUuid: string): void {
	if (retryTimer) clearTimeout(retryTimer);

	const delay = connected ? RETRY_MAX_MS : Math.min(RETRY_BASE_MS * Math.max(1, ++retryAttempt), RETRY_MAX_MS);
	retryTimer = setTimeout(() => {
		connectToMcpServer(extensionUuid);
	}, delay);
}

function sendResponse(extensionUuid: string, id: string, result?: any, error?: string): void {
	const response: Record<string, any> = { id };
	if (error) {
		response.error = error;
	} else {
		response.result = result;
	}
	eda.sys_WebSocket.send(WS_ID, JSON.stringify(response), extensionUuid);
}

export function disconnectFromMcpServer(extensionUuid: string): void {
	try {
		if (retryTimer) clearTimeout(retryTimer);
		retryTimer = undefined;
		started = false;
		connected = false;
		eda.sys_WebSocket.close(WS_ID, undefined, undefined, extensionUuid);
	} catch (err) {
		recordAgentError(err);
	}
}
