import { API_MANIFEST } from '../generated/api-manifest';
import type { ToolProfile } from '../shared/api-manifest-types';

const PROFILE_ORDER: Record<ToolProfile, number> = {
	read: 0,
	edit: 1,
	admin: 2,
};

const DEFAULT_PROFILES: ToolProfile[] = ['read', 'edit'];

export function parseAllowedProfiles(value = process.env.EDA_AGENT_PROFILES): Set<ToolProfile> {
	if (!value) return new Set(DEFAULT_PROFILES);

	const profiles = value
		.split(',')
		.map((item) => item.trim().toLowerCase())
		.filter(Boolean);

	const allowed = new Set<ToolProfile>();
	for (const profile of profiles) {
		if (profile === 'all') {
			allowed.add('read');
			allowed.add('edit');
			allowed.add('admin');
			continue;
		}
		if (profile === 'read' || profile === 'edit' || profile === 'admin') {
			allowed.add(profile);
		}
	}

	return allowed.size > 0 ? allowed : new Set(DEFAULT_PROFILES);
}

export function profileList(profiles: Set<ToolProfile>): string[] {
	return [...profiles].sort((a, b) => PROFILE_ORDER[a] - PROFILE_ORDER[b]);
}

export function assertProfileAllowed(required: ToolProfile, allowed: Set<ToolProfile>, method: string): void {
	if (allowed.has(required)) return;

	throw new Error(
		`Method ${method} requires ${required} profile. Enabled profiles: ${profileList(allowed).join(', ') || 'none'}. ` +
		`Set EDA_AGENT_PROFILES=read,edit,admin to allow admin operations.`,
	);
}

export function getApiMethodProfile(methodId: string): ToolProfile | undefined {
	return API_MANIFEST.methods.find((method) => method.id === methodId)?.profile;
}

export function getBridgeMethodProfile(method: string): ToolProfile {
	if (/^(eda\.status|eda\.ping|eda\.manifest|eda\.lastError)$/.test(method)) return 'read';
	if (method === 'eda.openDocs') return 'read';
	if (method === 'eda.call') return 'edit';

	if (/^(sys|dmt|pnl)\./.test(method)) return 'admin';

	if (
		/(^|\.)(create|modify|delete|remove|set|save|import|upload|rename|add|overwrite|clear|fill|close|open|register|send|start|stop)(\.|$)/i
			.test(method)
	) {
		return 'edit';
	}

	return 'read';
}
