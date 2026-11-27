/**
 * UI resolver for ShipCheck's Jira panels (UI Kit, @forge/react).
 * The frontend invokes these by key via `invoke` from @forge/bridge.
 */
import Resolver from '@forge/resolver';
import { evaluateIssue, evaluateReadiness } from './readiness';
import { createJiraClient } from './jira';

const resolver = new Resolver();

resolver.define('getProjectVersions', async (req) => {
  const { projectKey } = req.payload as { projectKey: string };
  return createJiraClient().getProjectVersions(projectKey);
});

resolver.define('getReadiness', async (req) => {
  const { projectKey, versionName } = req.payload as { projectKey: string; versionName: string };
  const client = createJiraClient();
  const { issues, notAssessed } = await client.getIssuesInVersion(projectKey, versionName);
  const siteUrl = await client.getSiteUrl();
  return evaluateReadiness(projectKey, versionName, issues, notAssessed, siteUrl);
});

resolver.define('getIssueReadiness', async (req) => {
  const { issueKey } = req.payload as { issueKey: string };
  const client = createJiraClient();
  const { issue, notAssessed } = await client.getIssue(issueKey);
  const siteUrl = await client.getSiteUrl();
  if (!issue) {
    return { issue: null, notAssessed, siteUrl };
  }
  return { ...evaluateIssue(issue, siteUrl), siteUrl, notAssessed };
});

export const handler = resolver.getDefinitions();
