export interface AgentError {
	message: string;
	method?: string;
	at: string;
}

let connectedAt: string | undefined;
let lastError: AgentError | undefined;

export function markConnected(): void {
	connectedAt = new Date().toISOString();
}

export function getConnectedAt(): string | undefined {
	return connectedAt;
}

export function recordAgentError(error: unknown, method?: string): void {
	lastError = {
		message: error instanceof Error ? error.message : String(error),
		method,
		at: new Date().toISOString(),
	};
}

export function getLastError(): AgentError | undefined {
	return lastError;
}
