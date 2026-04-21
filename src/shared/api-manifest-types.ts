export type ToolProfile = 'read' | 'edit' | 'admin';

export interface ApiParameter {
	name: string;
	type: string;
	optional: boolean;
	rest: boolean;
}

export interface ApiSignature {
	parameters: ApiParameter[];
	returnType: string;
	requiresCallback: boolean;
}

export interface ApiMethod {
	id: string;
	edaProperty: string;
	className: string;
	methodName: string;
	group: string;
	profile: ToolProfile;
	signatures: ApiSignature[];
	requiresCallback: boolean;
}

export interface ApiClass {
	edaProperty: string;
	className: string;
	group: string;
	methods: string[];
}

export interface ApiManifest {
	generatedFrom: string;
	generatedFromVersion: string;
	groups: string[];
	classes: ApiClass[];
	methods: ApiMethod[];
}
