/**
 * Rovo MCP action handlers for ShipCheck — Forge entry points only.
 * Each exported function backs one `action` module in manifest.yml and is
 * exposed as an MCP tool through the `rovo:mcp` module. All three are
 * READ-ONLY (actionVerb GET). Logic lives in mcp-handlers.ts (testable
 * without a Forge runtime).
 */
import { getIssueBlockersHandler, getReleaseReadinessHandler, listOpenBlockersHandler } from './mcp-handlers';
import { createJiraClient } from './jira';

export async function getReleaseReadiness(event: { projectKey?: string; versionName?: string }) {
  return getReleaseReadinessHandler(createJiraClient(), event);
}

export async function getIssueBlockers(event: { issueKey?: string }) {
  return getIssueBlockersHandler(createJiraClient(), event);
}

export async function listOpenBlockers(event: { projectKey?: string; versionName?: string }) {
  return listOpenBlockersHandler(createJiraClient(), event);
}
