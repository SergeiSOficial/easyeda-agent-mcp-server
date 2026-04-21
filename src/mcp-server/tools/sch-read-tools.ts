import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { WebSocketBridge } from '../bridge';
import { textResult } from './tool-result';

const SCH_COMPONENT_TYPES = ['part', 'sheet', 'netflag', 'netport', 'nonElectrical_symbol', 'short_symbol', 'netlabel'] as const;

function asRecord(value: unknown): Record<string, unknown> {
	return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function pickString(value: unknown): string | undefined {
	return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function readString(record: Record<string, unknown>, key: string): string | undefined {
	return pickString(record[key]);
}

function extractPart(component: unknown): Record<string, unknown> {
	const item = asRecord(component);
	const otherProperty = asRecord(item.otherProperty);
	const footprint = asRecord(item.footprint);
	const ref = readString(item, 'designator');
	const footprintName =
		readString(otherProperty, 'PCB Footprint') ?? readString(otherProperty, 'Footprint Name') ?? readString(footprint, 'uuid');
	const value = readString(otherProperty, 'Value') ?? readString(otherProperty, 'value') ?? readString(item, 'value');
	const mpn =
		readString(otherProperty, 'Manufacturer_Part_Number') ??
		readString(otherProperty, 'Manufacturing #') ??
		readString(otherProperty, 'MPN');

	return {
		id: readString(item, 'primitiveId'),
		ref,
		name: readString(item, 'name') ?? readString(item, 'subPartName'),
		value,
		footprintName,
		footprintUuid: readString(footprint, 'uuid'),
		mpn,
		addIntoBom: item.addIntoBom,
		addIntoPcb: item.addIntoPcb,
	};
}

function countDuplicates(items: Array<string>): Array<string> {
	const seen = new Set<string>();
	const duplicates = new Set<string>();
	for (const item of items) {
		if (seen.has(item)) duplicates.add(item);
		seen.add(item);
	}
	return [...duplicates].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
}

export function registerSchReadTools(server: McpServer, bridge: WebSocketBridge): void {
	server.tool(
		'sch_get_all_components',
		'Get all components in the schematic with their properties, positions, rotations, designators, etc.',
		{
			componentType: z
				.enum(['part', 'sheet', 'netflag', 'netport', 'nonElectrical_symbol', 'short_symbol', 'netlabel'])
				.optional()
				.describe('Filter by component type (e.g. "part", "netflag", "netport")'),
			allSchematicPages: z
				.boolean()
				.optional()
				.describe('If true, get components from all schematic pages instead of just the current page'),
		},
		async ({ componentType, allSchematicPages }) => {
			const result = await bridge.send('sch.component.getAll', { componentType, allSchematicPages });
			return textResult(result);
		},
	);

	server.tool(
		'sch_summarize_components',
		'Return compact schematic component counts, part references, missing fields, and BOM/PCB inclusion flags.',
		{
			allSchematicPages: z
				.boolean()
				.optional()
				.describe('If true, summarize components from all schematic pages instead of just the current page'),
		},
		async ({ allSchematicPages }) => {
			const counts: Record<string, number> = {};
			const byType: Record<string, Array<Record<string, unknown>>> = {};

			for (const componentType of SCH_COMPONENT_TYPES) {
				const result = await bridge.send('sch.component.getAll', { componentType, allSchematicPages });
				const components = Array.isArray(result) ? result : [];
				counts[componentType] = components.length;
				if (componentType !== 'part') {
					byType[componentType] = components.slice(0, 12).map((item) => {
						const record = asRecord(item);
						return {
							id: readString(record, 'primitiveId'),
							type: readString(record, 'componentType'),
							net: readString(record, 'net'),
							x: record.x,
							y: record.y,
						};
					});
				} else {
					byType.part = components.map(extractPart);
				}
			}

			const parts = byType.part ?? [];
			const refs = parts.map((part) => pickString(part.ref)).filter((ref): ref is string => Boolean(ref));
			const byPrefix: Record<string, number> = {};
			for (const ref of refs) {
				const prefix = ref.match(/^[A-Za-z]+/)?.[0] ?? '#';
				byPrefix[prefix] = (byPrefix[prefix] ?? 0) + 1;
			}

			return textResult({
				counts,
				parts: {
					total: parts.length,
					refs: refs.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
					byPrefix,
					duplicateRefs: countDuplicates(refs),
					missingDesignator: parts.filter((part) => !pickString(part.ref)).map((part) => part.id),
					missingFootprint: parts.filter((part) => !pickString(part.footprintName)).map((part) => pickString(part.ref) ?? part.id),
					missingValue: parts.filter((part) => !pickString(part.value)).map((part) => pickString(part.ref) ?? part.id),
					excludedFromPcb: parts.filter((part) => part.addIntoPcb === false).map((part) => pickString(part.ref) ?? part.id),
					excludedFromBom: parts.filter((part) => part.addIntoBom === false).map((part) => pickString(part.ref) ?? part.id),
					items: parts,
				},
				nonPartSamples: Object.fromEntries(Object.entries(byType).filter(([componentType]) => componentType !== 'part')),
			});
		},
	);

	server.tool(
		'sch_get_component',
		'Get one or more schematic components by primitive ID(s)',
		{
			primitiveIds: z
				.union([z.string(), z.array(z.string())])
				.describe('Single primitive ID or array of primitive IDs'),
		},
		async ({ primitiveIds }) => {
			const result = await bridge.send('sch.component.get', { primitiveIds });
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_component_pins',
		'Get all pins of a schematic component by its primitive ID',
		{
			primitiveId: z.string().describe('The component primitive ID'),
		},
		async ({ primitiveId }) => {
			const result = await bridge.send('sch.component.getAllPins', { primitiveId });
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_all_wires',
		'Get all wires in the schematic, optionally filtered by net name',
		{
			net: z
				.union([z.string(), z.array(z.string())])
				.optional()
				.describe('Filter by net name or array of net names'),
		},
		async ({ net }) => {
			const result = await bridge.send('sch.wire.getAll', { net });
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_wire',
		'Get one or more wires by primitive ID(s)',
		{
			primitiveIds: z
				.union([z.string(), z.array(z.string())])
				.describe('Single primitive ID or array of primitive IDs'),
		},
		async ({ primitiveIds }) => {
			const result = await bridge.send('sch.wire.get', { primitiveIds });
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_selected',
		'Get all currently selected primitives in the schematic editor',
		{},
		async () => {
			const result = await bridge.send('sch.select.getAll');
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_selected_ids',
		'Get primitive IDs of all currently selected primitives in the schematic editor',
		{},
		async () => {
			const result = await bridge.send('sch.select.getAllIds');
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_primitive',
		'Get a schematic primitive by its ID with all properties',
		{
			id: z.string().describe('The primitive ID'),
		},
		async ({ id }) => {
			const result = await bridge.send('sch.primitive.get', { id });
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_primitive_type',
		'Get the type of a schematic primitive by its ID',
		{
			id: z.string().describe('The primitive ID'),
		},
		async ({ id }) => {
			const result = await bridge.send('sch.primitive.getType', { id });
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_primitive_bbox',
		'Get the bounding box of one or more schematic primitives',
		{
			primitiveIds: z.array(z.string()).describe('Array of primitive IDs'),
		},
		async ({ primitiveIds }) => {
			const result = await bridge.send('sch.primitive.getBBox', { primitiveIds });
			return textResult(result);
		},
	);

	server.tool(
		'sch_get_netlist',
		'Get the schematic netlist in the specified format',
		{
			type: z
				.enum(['Allegro', 'PADS', 'Protel2', 'JLCEDA', 'EasyEDA', 'DISA'])
				.optional()
				.describe('Netlist format type'),
		},
		async ({ type }) => {
			const result = await bridge.send('sch.netlist.get', { type });
			return textResult(result);
		},
	);

	server.tool(
		'sch_run_drc',
		'Run Design Rule Check (DRC) on the schematic',
		{
			strict: z.boolean().optional().describe('Whether to run strict DRC checks'),
			userInterface: z.boolean().optional().describe('Whether to show DRC results in UI'),
		},
		async ({ strict, userInterface }) => {
			const result = await bridge.send('sch.drc.check', { strict, userInterface });
			return textResult(result);
		},
	);
}
