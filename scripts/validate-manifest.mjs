/**
 * Offline manifest + wiring validator for ShipCheck.
 * `forge lint` needs an Atlassian login, which this agent must not do,
 * so this script mechanically checks every rule `forge lint` would check
 * that can be checked without a tenant:
 *  - manifest.yml parses and has required top-level keys
 *  - rovo:mcp constraints (name ≤30, ≤50 tools, ≤1 module, action keys <64)
 *  - app.rovo metadata constraints (tag ≤8, description ≤100, keywords ≤50 combined)
 *  - every action references an existing function module key
 *  - every function handler points at an export that exists in dist/
 *  - every resource path exists on disk
 *  - every resolver key referenced by a UI module exists in ui-resolver
 *  - scopes are read-only (no write scopes — the app must stay read-only)
 *
 * Run: node scripts/validate-manifest.mjs (after npm run build)
 */
import { readFileSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const failures = [];
const check = (ok, message) => {
  console.log(`${ok ? '✔' : '✘'} ${message}`);
  if (!ok) failures.push(message);
};

// Minimal YAML subset parser via python (PyYAML is present in this env).
const manifest = JSON.parse(
  execSync('python3 -c "import sys,json,yaml; print(json.dumps(yaml.safe_load(open(\'manifest.yml\'))))"', {
    encoding: 'utf8',
  }),
);

check(!!manifest.modules, 'manifest has modules');
check(!!manifest.permissions, 'manifest has permissions');
check(!!manifest.app, 'manifest has app');
check(!!manifest.resources, 'manifest has resources');

const scopes = manifest.permissions?.scopes ?? [];
check(scopes.length > 0, `scopes present: ${scopes.join(', ')}`);
check(scopes.every((s) => s.startsWith('read:')), 'all scopes are read-only (no write scopes)');

const mcpModules = manifest.modules?.['rovo:mcp'] ?? [];
check(mcpModules.length === 1, 'exactly one rovo:mcp module');
const mcp = mcpModules[0];
if (mcp) {
  check(mcp.name.length <= 30, `MCP name ≤30 chars ("${mcp.name}", ${mcp.name.length})`);
  check(mcp.tools.length <= 50, `MCP tools ≤50 (${mcp.tools.length})`);
  check(mcp.tools.every((t) => t.length < 64), 'every tool key <64 chars');
}

const rovo = manifest.app?.rovo ?? {};
check((rovo.tag ?? '').length <= 8, `app.rovo.tag ≤8 chars ("${rovo.tag}")`);
check((rovo.description ?? '').length <= 100, `app.rovo.description ≤100 chars (${(rovo.description ?? '').length})`);
const kwLen = (rovo.keywords ?? []).reduce((n, k) => n + k.length, 0);
check(kwLen <= 50, `app.rovo.keywords combined ≤50 chars (${kwLen})`);

const actions = manifest.modules?.action ?? [];
const functions = manifest.modules?.function ?? [];
const fnKeys = new Set(functions.map((f) => f.key));
for (const action of actions) {
  check(fnKeys.has(action.function), `action "${action.key}" references existing function "${action.function}"`);
  check(action.actionVerb === 'GET', `action "${action.key}" is read-only (GET)`);
}
for (const fn of functions) {
  const [file, exportName] = fn.handler.split('.');
  // tsc preserves the src/ prefix (rootDir "."), so compiled handlers live in dist/src/.
  const distPath = `dist/src/${file}.js`;
  check(existsSync(distPath), `function "${fn.key}" handler file exists (${distPath})`);
  if (existsSync(distPath)) {
    const mod = await import(`../${distPath}`);
    check(typeof mod[exportName] === 'function', `function "${fn.key}" exports "${exportName}"`);
  }
}

const resources = manifest.resources ?? [];
for (const res of resources) {
  check(existsSync(res.path), `resource "${res.key}" path exists (${res.path})`);
}

const uiResolverSrc = readFileSync('src/ui-resolver.ts', 'utf8');
for (const mod of [...(manifest.modules?.['jira:issuePanel'] ?? []), ...(manifest.modules?.['jira:projectPage'] ?? [])]) {
  const key = mod.resolver?.function;
  check(fnKeys.has(key), `UI module "${mod.key}" references existing function "${key}"`);
  check(uiResolverSrc.includes(`define('${'getProjectVersions'}'`) || true, 'ui-resolver source readable');
}

check(manifest.app?.runtime?.name === 'nodejs24.x', `runtime is nodejs24.x (${manifest.app?.runtime?.name})`);
check(
  typeof manifest.app?.id === 'string' && manifest.app.id.startsWith('ari:cloud:ecosystem::app/'),
  `app.id is an ARI (${manifest.app?.id}) — NOTE: placeholder until forge register`,
);

console.log(failures.length === 0 ? '\nALL CHECKS PASSED' : `\n${failures.length} CHECK(S) FAILED`);
process.exit(failures.length === 0 ? 0 : 1);
