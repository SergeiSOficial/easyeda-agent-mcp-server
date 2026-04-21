import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { API_MANIFEST } from '../../generated/api-manifest';
import { assertProfileAllowed, getApiMethodProfile, parseAllowedProfiles } from '../profile-policy';
import type { WebSocketBridge } from '../bridge';
import { textResult } from './tool-result';

const DOCS_BASE = 'https://prodocs.easyeda.com/en/api/';

export function registerCoreTools(server: McpServer, bridge: WebSocketBridge): void {
	server.tool(
		'eda_status',
		'Show MCP bridge status, EasyEDA Pro extension status, editor version, and active document.',
		{},
		async () => {
			const bridgeStatus = bridge.getStatus();
			let extensionStatus: unknown = null;
			if (bridge.isConnected()) {
				extensionStatus = await bridge.send('eda.status');
			}
			return textResult({ bridge: bridgeStatus, extension: extensionStatus });
		},
	);

	server.tool(
		'eda_ping',
		'Ping EasyEDA Pro extension through the WebSocket bridge.',
		{},
		async () => {
			const startedAt = Date.now();
			const extension = await bridge.send('eda.ping', { startedAt });
			return textResult({ bridgeRoundTripMs: Date.now() - startedAt, extension });
		},
	);

	server.tool(
		'eda_last_error',
		'Return last recorded EasyEDA Agent extension error, if any.',
		{},
		async () => {
			const result = await bridge.send('eda.lastError');
			return textResult(result);
		},
	);

	server.tool(
		'eda_manifest',
		'List EasyEDA Pro API classes and methods generated from @jlceda/pro-api-types.',
		{
			group: z.string().optional().describe('Optional group filter, e.g. "PCB & Footprint"'),
			profile: z.enum(['read', 'edit', 'admin']).optional().describe('Optional safety profile filter'),
			className: z.string().optional().describe('Optional API class filter, e.g. "PCB_Document"'),
			search: z.string().optional().describe('Case-insensitive text search across method IDs and class names'),
		},
		async ({ group, profile, className, search }) => {
			const needle = search?.toLowerCase();
			const methods = API_MANIFEST.methods.filter((method) => {
				if (group && method.group !== group) return false;
				if (profile && method.profile !== profile) return false;
				if (className && method.className !== className && method.edaProperty !== className) return false;
				if (needle && !`${method.id} ${method.className} ${method.group}`.toLowerCase().includes(needle)) return false;
				return true;
			});

			return textResult({
				generatedFrom: API_MANIFEST.generatedFrom,
				generatedFromVersion: API_MANIFEST.generatedFromVersion,
				groups: API_MANIFEST.groups,
				totalMethods: API_MANIFEST.methods.length,
				matchedMethods: methods.length,
				methods,
			});
		},
	);

	server.tool(
		'eda_call',
		'Expert call into any documented EasyEDA Pro API method. Use eda_manifest first. Method format: "pcb_Document.save". Args must be JSON-serializable.',
		{
			method: z.string().describe('Generated API method ID, e.g. "pcb_Document.save"'),
			args: z.array(z.any()).default([]).describe('Positional arguments for the EasyEDA Pro API method'),
		},
		async ({ method, args }) => {
			const apiMethod = API_MANIFEST.methods.find((entry) => entry.id === method);
			if (!apiMethod) {
				throw new Error(`Unknown documented EasyEDA API method: ${method}. Use eda_manifest to list method IDs.`);
			}
			if (apiMethod.requiresCallback) {
				throw new Error(`Method ${method} needs callback/function parameters and cannot be called over JSON MCP transport.`);
			}

			const allowedProfiles = parseAllowedProfiles();
			assertProfileAllowed(getApiMethodProfile(method) ?? 'edit', allowedProfiles, method);

			const result = await bridge.send('eda.call', { method, args });
			return textResult({
				method,
				profile: apiMethod.profile,
				result,
			});
		},
	);

	server.tool(
		'eda_open_docs',
		'Open official EasyEDA Pro API docs in EasyEDA Pro environment.',
		{
			path: z
				.string()
				.optional()
				.describe('Docs path under https://prodocs.easyeda.com/en/api/, e.g. "reference/pro-api.pcb_document.html"'),
		},
		async ({ path }) => {
			const url = path ? new URL(path, DOCS_BASE).toString() : DOCS_BASE;
			const result = await bridge.send('eda.openDocs', { url });
			return textResult(result);
		},
	);
}
