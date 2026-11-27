/**
 * Jira data access for ShipCheck.
 *
 * The JiraClient interface exists so the MCP action handlers and UI
 * resolvers can be unit-tested with a fake client — no Atlassian tenant
 * needed for tests. The live implementation uses @forge/api as the
 * installing user (asUser), so it only ever sees what that user can see.
 * A 403 becomes a NotAssessed record, never a leaked value, never an
 * invented answer.
 */
import api, { route } from '@forge/api';
import type { IssueInput, LinkedIssue, NotAssessed } from './readiness';

export interface JiraClient {
  getSiteUrl(): Promise<string>;
  getProjectVersions(projectKey: string): Promise<ProjectVersion[]>;
  getIssuesInVersion(
    projectKey: string,
    versionName: string,
  ): Promise<{ issues: IssueInput[]; notAssessed: NotAssessed[] }>;
  getIssue(issueKey: string): Promise<{ issue: IssueInput | null; notAssessed: NotAssessed[] }>;
}

export interface ProjectVersion {
  id: string;
  name: string;
  released: boolean;
  archived: boolean;
}

const ISSUE_FIELDS = ['summary', 'status', 'assignee', 'priority', 'issuetype', 'issuelinks', 'labels'];

function escapeJqlString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

interface JiraIssuePayload {
  key: string;
  fields?: {
    summary?: string;
    status?: { name?: string; statusCategory?: { name?: string } };
    assignee?: { displayName?: string } | null;
    priority?: { name?: string };
    issuetype?: { name?: string };
    issuelinks?: Array<{
      type?: { name?: string; inward?: string; outward?: string };
      outwardIssue?: { key?: string; fields?: { summary?: string; status?: { statusCategory?: { name?: string } } } };
      inwardIssue?: { key?: string; fields?: { summary?: string; status?: { statusCategory?: { name?: string } } } };
    }>;
    labels?: string[];
  };
}

function normalizeIssue(payload: JiraIssuePayload): IssueInput {
  const fields = payload.fields ?? {};
  const links: LinkedIssue[] = [];
  for (const link of fields.issuelinks ?? []) {
    const typeName = link.type?.name ?? 'Relates';
    if (link.outwardIssue?.key) {
      links.push({
        key: link.outwardIssue.key,
        typeName,
        direction: 'outward',
        statusCategory: link.outwardIssue.fields?.status?.statusCategory?.name ?? 'To Do',
        summary: link.outwardIssue.fields?.summary ?? '',
      });
    }
    if (link.inwardIssue?.key) {
      links.push({
        key: link.inwardIssue.key,
        typeName,
        direction: 'inward',
        statusCategory: link.inwardIssue.fields?.status?.statusCategory?.name ?? 'To Do',
        summary: link.inwardIssue.fields?.summary ?? '',
      });
    }
  }
  return {
    key: payload.key,
    summary: fields.summary ?? '',
    status: fields.status?.name ?? 'Unknown',
    statusCategory: fields.status?.statusCategory?.name ?? 'To Do',
    assignee: fields.assignee?.displayName ?? null,
    priority: fields.priority?.name ?? 'Medium',
    issueType: fields.issuetype?.name ?? 'Task',
    links,
    labels: fields.labels ?? [],
  };
}

/**
 * Parse the response of GET /rest/api/3/project/{key}/versions.
 * That endpoint returns a plain JSON array of Version objects.
 * Guard against a non-array payload — for example the paginated
 * /project/{key}/version (singular) endpoint, which returns an object
 * { values: [...], ... } — so a shape change fails with a clear
 * message instead of "data.map is not a function".
 * Exported pure so tests can cover it without a Forge runtime.
 */
export function parseProjectVersions(data: unknown, projectKey: string): ProjectVersion[] {
  if (!Array.isArray(data)) {
    throw new Error(
      `Cannot read versions of project ${projectKey}: unexpected response shape from Jira (expected a JSON array of versions).`,
    );
  }
  return data.map((v) => ({
    id: String(v.id),
    name: String(v.name),
    released: Boolean(v.released),
    archived: Boolean(v.archived),
  }));
}

class LiveJiraClient implements JiraClient {
  private siteUrlCache: string | null = null;

  async getSiteUrl(): Promise<string> {
    if (this.siteUrlCache) return this.siteUrlCache;
    const res = await api.asUser().requestJira(route`/rest/api/3/serverInfo`, {
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return '';
    const data = (await res.json()) as { baseUrl?: string };
    this.siteUrlCache = data.baseUrl ?? '';
    return this.siteUrlCache;
  }

  async getProjectVersions(projectKey: string): Promise<ProjectVersion[]> {
    // GET /rest/api/3/project/{key}/versions (PLURAL) returns a plain
    // array of versions. The singular /version endpoint is the paginated
    // variant and returns an object, which broke data.map() (live bug,
    // 27 Nov 2026: "data.map is not a function").
    const res = await api.asUser().requestJira(route`/rest/api/3/project/${projectKey}/versions`, {
      headers: { Accept: 'application/json' },
    });
    if (res.status === 403 || res.status === 401) {
      throw new Error(`Cannot read versions of project ${projectKey}: permission denied (HTTP ${res.status}).`);
    }
    if (!res.ok) {
      throw new Error(`Cannot read versions of project ${projectKey}: Jira returned HTTP ${res.status}.`);
    }
    const data = (await res.json()) as unknown;
    return parseProjectVersions(data, projectKey);
  }

  async getIssuesInVersion(
    projectKey: string,
    versionName: string,
  ): Promise<{ issues: IssueInput[]; notAssessed: NotAssessed[] }> {
    const jql = `project = "${escapeJqlString(projectKey)}" AND fixVersion = "${escapeJqlString(versionName)}" ORDER BY key ASC`;
    const issues: IssueInput[] = [];
    let nextPageToken: string | undefined;
    let guard = 0;
    do {
      const body: Record<string, unknown> = { jql, fields: ISSUE_FIELDS, maxResults: 100 };
      if (nextPageToken) body.nextPageToken = nextPageToken;
      const res = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.status === 403 || res.status === 401) {
        return {
          issues: [],
          notAssessed: [
            {
              issueKey: `${projectKey} / ${versionName}`,
              reason: `Permission denied reading issues in this version (HTTP ${res.status}). Scope not assessed.`,
            },
          ],
        };
      }
      if (!res.ok) {
        throw new Error(`Jira search failed for ${projectKey} / ${versionName}: HTTP ${res.status}.`);
      }
      const data = (await res.json()) as { issues?: JiraIssuePayload[]; nextPageToken?: string; isLast?: boolean };
      for (const payload of data.issues ?? []) issues.push(normalizeIssue(payload));
      nextPageToken = data.nextPageToken;
      guard += 1;
    } while (nextPageToken && guard < 5); // cap: 500 issues per check
    return { issues, notAssessed: [] };
  }

  async getIssue(issueKey: string): Promise<{ issue: IssueInput | null; notAssessed: NotAssessed[] }> {
    const res = await api
      .asUser()
      .requestJira(route`/rest/api/3/issue/${issueKey}?fields=${ISSUE_FIELDS.join(',')}`, {
        headers: { Accept: 'application/json' },
      });
    if (res.status === 403 || res.status === 401 || res.status === 404) {
      return {
        issue: null,
        notAssessed: [
          {
            issueKey,
            reason:
              res.status === 404
                ? `Issue ${issueKey} was not found.`
                : `Permission denied reading ${issueKey} (HTTP ${res.status}). Not assessed.`,
          },
        ],
      };
    }
    if (!res.ok) {
      throw new Error(`Cannot read issue ${issueKey}: Jira returned HTTP ${res.status}.`);
    }
    const data = (await res.json()) as JiraIssuePayload;
    return { issue: normalizeIssue(data), notAssessed: [] };
  }
}

export function createJiraClient(): JiraClient {
  return new LiveJiraClient();
}
