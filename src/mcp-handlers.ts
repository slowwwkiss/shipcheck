/**
 * Pure MCP handler logic for ShipCheck (no Forge runtime imports).
 * The handlers take a JiraClient, so tests inject a fake client and the
 * Forge entry points in mcp-resolver.ts inject the live one.
 */
import { evaluateIssue, evaluateReadiness } from './readiness';
import type { JiraClient } from './jira';

interface ReleaseInputs {
  projectKey?: string;
  versionName?: string;
}

interface IssueInputs {
  issueKey?: string;
}

function missingInputError(missing: string[]) {
  return { error: `Missing required input(s): ${missing.join(', ')}.` };
}

export async function getReleaseReadinessHandler(client: JiraClient, event: ReleaseInputs) {
  const missing = [
    !event.projectKey ? 'projectKey' : '',
    !event.versionName ? 'versionName' : '',
  ].filter(Boolean);
  if (missing.length > 0) return missingInputError(missing);
  const projectKey = event.projectKey as string;
  const versionName = event.versionName as string;
  const { issues, notAssessed } = await client.getIssuesInVersion(projectKey, versionName);
  const siteUrl = await client.getSiteUrl();
  return evaluateReadiness(projectKey, versionName, issues, notAssessed, siteUrl);
}

export async function getIssueBlockersHandler(client: JiraClient, event: IssueInputs) {
  if (!event.issueKey) return missingInputError(['issueKey']);
  const issueKey = event.issueKey;
  const { issue, notAssessed } = await client.getIssue(issueKey);
  const siteUrl = await client.getSiteUrl();
  if (!issue) {
    return { issueKey, issue: null, notAssessed, siteUrl };
  }
  const result = evaluateIssue(issue, siteUrl);
  return { issueKey, ...result, siteUrl, notAssessed };
}

export async function listOpenBlockersHandler(client: JiraClient, event: ReleaseInputs) {
  const missing = [
    !event.projectKey ? 'projectKey' : '',
    !event.versionName ? 'versionName' : '',
  ].filter(Boolean);
  if (missing.length > 0) return missingInputError(missing);
  const projectKey = event.projectKey as string;
  const versionName = event.versionName as string;
  const { issues, notAssessed } = await client.getIssuesInVersion(projectKey, versionName);
  const siteUrl = await client.getSiteUrl();
  const report = evaluateReadiness(projectKey, versionName, issues, notAssessed, siteUrl);
  return {
    projectKey,
    versionName,
    verdict: report.verdict,
    verdictReason: report.verdictReason,
    blockers: report.blockers,
    openWork: report.openWork,
    counts: report.summary,
  };
}
