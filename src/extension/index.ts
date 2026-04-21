import * as extensionConfig from '../../extension.json';
import { disconnectFromMcpServer, startMcpBridge } from './ws-client';
import { getLastError } from './agent-state';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function activate(status?: 'onStartupFinished', arg?: string): void {
	startMcpBridge(extensionConfig.uuid);
}

startMcpBridge(extensionConfig.uuid);

export function reconnectAgent(): void {
	try {
		disconnectFromMcpServer(extensionConfig.uuid);
		startMcpBridge(extensionConfig.uuid);
	} catch (err: any) {
		eda.sys_Dialog.showInformationMessage(
			`Failed to restart bridge: ${err instanceof Error ? err.message : String(err)}`,
			'EasyEDA Agent',
		);
	}
}

export function showStatus(): void {
	const lastError = getLastError();
	const message = lastError
		? `EasyEDA Agent is running.\nLast error: ${lastError.message}\nAt: ${lastError.at}`
		: 'EasyEDA Agent is running and will auto-connect to the local MCP server.';
	eda.sys_Dialog.showInformationMessage(message, 'EasyEDA Agent');
}

export function about(): void {
	eda.sys_Dialog.showInformationMessage(
		`EasyEDA Agent - MCP Bridge for Claude Code and Codex\nVersion ${extensionConfig.version}`,
		'About',
	);
}
