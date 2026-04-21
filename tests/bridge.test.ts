import net from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import WebSocket from 'ws';
import { WebSocketBridge } from '../src/mcp-server/bridge';

const openBridges: WebSocketBridge[] = [];

async function freePort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const server = net.createServer();
		server.on('error', reject);
		server.listen(0, '127.0.0.1', () => {
			const address = server.address();
			server.close(() => {
				if (typeof address === 'object' && address) resolve(address.port);
				else reject(new Error('No port assigned'));
			});
		});
	});
}

async function startBridge(timeout = 300): Promise<{ bridge: WebSocketBridge; port: number }> {
	const port = await freePort();
	const bridge = new WebSocketBridge(port, timeout, '127.0.0.1');
	await bridge.start();
	openBridges.push(bridge);
	return { bridge, port };
}

async function connectClient(port: number, responder?: (request: any) => any): Promise<WebSocket> {
	const ws = new WebSocket(`ws://127.0.0.1:${port}`);
	ws.on('message', (data) => {
		if (!responder) return;
		const request = JSON.parse(data.toString());
		const response = responder(request);
		if (response) ws.send(JSON.stringify(response));
	});
	await new Promise<void>((resolve, reject) => {
		ws.once('open', resolve);
		ws.once('error', reject);
	});
	return ws;
}

afterEach(async () => {
	while (openBridges.length) {
		await openBridges.pop()!.stop();
	}
});

describe('WebSocketBridge', () => {
	it('round trips requests through connected extension client', async () => {
		const { bridge, port } = await startBridge();
		await connectClient(port, (request) => ({ id: request.id, result: { method: request.method } }));

		await expect(bridge.send('eda.ping')).resolves.toEqual({ method: 'eda.ping' });
	});

	it('times out pending requests', async () => {
		const { bridge, port } = await startBridge(50);
		await connectClient(port);

		await expect(bridge.send('eda.ping')).rejects.toThrow(/timed out/);
	});

	it('rejects pending requests on disconnect', async () => {
		const { bridge, port } = await startBridge(1000);
		const ws = await connectClient(port);
		const pending = bridge.send('eda.ping');
		ws.close();

		await expect(pending).rejects.toThrow(/disconnected/);
	});

	it('replaces stale clients with the newest connection', async () => {
		const { bridge, port } = await startBridge();
		const first = await connectClient(port, (request) => ({ id: request.id, result: 'first' }));
		await connectClient(port, (request) => ({ id: request.id, result: 'second' }));

		await expect(bridge.send('eda.ping')).resolves.toBe('second');
		if (first.readyState !== WebSocket.CLOSED) {
			await new Promise((resolve) => first.once('close', resolve));
		}
	});
});
