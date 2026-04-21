import { describe, expect, it } from 'vitest';
import { API_MANIFEST } from '../src/generated/api-manifest';

describe('generated EasyEDA API manifest', () => {
	it('covers the documented top-level API groups', () => {
		expect(API_MANIFEST.generatedFromVersion).toBe('0.2.30');
		expect(API_MANIFEST.groups).toEqual([
			'Document Tree',
			'Integrated Library',
			'PCB & Footprint',
			'Panel',
			'Schematic & Symbol',
			'System',
		]);
	});

	it('has unique method IDs and broad API coverage', () => {
		const ids = API_MANIFEST.methods.map((method) => method.id);
		expect(new Set(ids).size).toBe(ids.length);
		expect(ids.length).toBeGreaterThan(600);
		expect(ids).toContain('pcb_Document.save');
		expect(ids).toContain('sch_PrimitiveComponent.create');
		expect(ids).toContain('lib_Device.search');
		expect(ids).toContain('sys_WebSocket.register');
	});
});
