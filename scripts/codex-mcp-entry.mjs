import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const serverPath = path.join(repoRoot, 'dist', 'mcp-server', 'index.js');

if (!fs.existsSync(serverPath)) {
	console.error(`[easyeda-agent] Missing ${path.relative(repoRoot, serverPath)}. Run npm run compile first.`);
	process.exit(1);
}

await import(pathToFileURL(serverPath).href);
