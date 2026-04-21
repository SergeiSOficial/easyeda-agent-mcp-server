import { describe, expect, it } from 'vitest';
import { assertProfileAllowed, getApiMethodProfile, getBridgeMethodProfile, parseAllowedProfiles, profileList } from '../src/mcp-server/profile-policy';

describe('profile policy', () => {
	it('defaults to read and edit profiles', () => {
		const profiles = parseAllowedProfiles('');
		expect(profileList(profiles)).toEqual(['read', 'edit']);
	});

	it('classifies generated API methods', () => {
		expect(getApiMethodProfile('pcb_Document.save')).toBe('edit');
		expect(getApiMethodProfile('lib_Device.search')).toBe('read');
		expect(getApiMethodProfile('dmt_Project.deleteProject')).toBe('admin');
	});

	it('classifies curated bridge methods', () => {
		expect(getBridgeMethodProfile('pcb.net.getAllNames')).toBe('read');
		expect(getBridgeMethodProfile('pcb.create.line')).toBe('edit');
		expect(getBridgeMethodProfile('dmt.project.delete')).toBe('admin');
	});

	it('blocks disabled profiles', () => {
		expect(() => assertProfileAllowed('admin', parseAllowedProfiles('read,edit'), 'dmt_Project.deleteProject')).toThrow(/requires admin profile/);
		expect(() => assertProfileAllowed('edit', parseAllowedProfiles('read,edit'), 'pcb_Document.save')).not.toThrow();
	});
});
