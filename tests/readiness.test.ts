/**
 * ShipCheck tests — deterministic engine + MCP handlers with a fake client.
 * Run: npm test (tsc build, then node --test dist/tests/).
 * No Atlassian tenant, no network, no Forge runtime needed.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateIssue,
  evaluateReadiness,
  hasEvidence,
  linkBlocksTarget,
  type IssueInput,
  type NotAssessed,
} from '../src/readiness';
import {
  getIssueBlockersHandler,
  getReleaseReadinessHandler,
  listOpenBlockersHandler,
} from '../src/mcp-handlers';
import type { JiraClient, ProjectVersion } from '../src/jira';
import { parseProjectVersions } from '../src/jira';

const SITE = 'https://example.atlassian.net';

function issue(partial: Partial<IssueInput> & { key: string }): IssueInput {
  return {
    summary: 'Some work',
    status: 'Done',
    statusCategory: 'Done',
    assignee: 'Ana',
    priority: 'Medium',
    issueType: 'Story',
    links: [],
    labels: [],
    ...partial,
  };
}

function readyStory(key: string): IssueInput {
  return issue({
    key,
    summary: 'Done story with evidence',
    status: 'Done',
    statusCategory: 'Done',
    assignee: 'Ana',
    links: [
      {
        key: `${key}-TEST`,
        typeName: 'Relates',
        direction: 'outward',
        statusCategory: 'Done',
        summary: 'Test for it',
      },
    ],
  });
}

// --- Engine: the six synthetic cases ---

test('complete evidence → READY', () => {
  const report = evaluateReadiness('PROJ', '2.4.0', [readyStory('PROJ-1'), readyStory('PROJ-2')], [], SITE);
  assert.equal(report.verdict, 'READY');
  assert.equal(report.summary.total, 2);
  assert.equal(report.summary.blockers, 0);
});

test('open blocker: unresolved High bug → NOT_READY with blocker', () => {
  const bug = issue({
    key: 'PROJ-10',
    summary: 'Crash on login',
    status: 'In Progress',
    statusCategory: 'In Progress',
    issueType: 'Bug',
    priority: 'High',
    assignee: 'Ben',
  });
  const report = evaluateReadiness('PROJ', '2.4.0', [readyStory('PROJ-1'), bug], [], SITE);
  assert.equal(report.verdict, 'NOT_READY');
  assert.equal(report.summary.blockers, 1);
  assert.equal(report.blockers[0].issueKey, 'PROJ-10');
  assert.match(report.blockers[0].url, /PROJ-10$/);
});

test('missing owner: unresolved unassigned issue → NOT_READY', () => {
  const orphan = issue({
    key: 'PROJ-11',
    summary: 'Orphan task',
    status: 'To Do',
    statusCategory: 'To Do',
    assignee: null,
    issueType: 'Task',
  });
  const report = evaluateReadiness('PROJ', '2.4.0', [readyStory('PROJ-1'), orphan], [], SITE);
  assert.equal(report.verdict, 'NOT_READY');
  assert.equal(report.summary.missingOwners, 1);
  assert.equal(report.summary.openWork, 1); // unassigned task is also open work
});

test('absent checks: resolved with no evidence → NOT_READY', () => {
  const noEvidence = issue({ key: 'PROJ-12', summary: 'Shipped without proof' });
  const report = evaluateReadiness('PROJ', '2.4.0', [noEvidence], [], SITE);
  assert.equal(report.verdict, 'NOT_READY');
  assert.equal(report.summary.missingEvidence, 1);
  assert.equal(report.summary.resolved, 1);
});

test('restricted evidence: only a not-assessed record → CANNOT_ASSESS', () => {
  const notAssessed: NotAssessed[] = [
    { issueKey: 'PROJ-99', reason: 'Permission denied reading PROJ-99 (HTTP 403). Not assessed.' },
  ];
  const report = evaluateReadiness('PROJ', '2.4.0', [readyStory('PROJ-1')], notAssessed, SITE);
  assert.equal(report.verdict, 'CANNOT_ASSESS');
  assert.equal(report.summary.notAssessed, 1);
  // the unread issue is never counted as ready or as a blocker
  assert.equal(report.summary.total, 1);
});

test('empty scope → EMPTY_SCOPE', () => {
  const report = evaluateReadiness('PROJ', '9.9.9', [], [], SITE);
  assert.equal(report.verdict, 'EMPTY_SCOPE');
  assert.equal(report.summary.total, 0);
});

// --- Engine: link direction and evidence rules ---

test('inward Blocks link from an unresolved issue is a blocker', () => {
  const blocked = issue({
    key: 'PROJ-20',
    summary: 'Release note',
    status: 'Done',
    statusCategory: 'Done',
    links: [
      {
        key: 'PROJ-21',
        typeName: 'Blocks',
        direction: 'inward',
        statusCategory: 'In Progress',
        summary: 'Flaky migration',
      },
    ],
  });
  const report = evaluateReadiness('PROJ', '2.4.0', [blocked], [], SITE);
  assert.equal(report.summary.blockers, 1);
  assert.equal(report.blockers[0].issueKey, 'PROJ-21');
});

test('outward Blocks link is NOT a blocker for this issue', () => {
  const blocker = issue({
    key: 'PROJ-22',
    summary: 'Blocks something else',
    status: 'In Progress',
    statusCategory: 'In Progress',
    issueType: 'Task',
    assignee: 'Ana',
    links: [
      {
        key: 'PROJ-23',
        typeName: 'Blocks',
        direction: 'outward',
        statusCategory: 'To Do',
        summary: 'Waiting on PROJ-22',
      },
    ],
  });
  assert.equal(linkBlocksTarget(blocker.links[0]), false);
  const report = evaluateReadiness('PROJ', '2.4.0', [blocker], [], SITE);
  assert.equal(report.summary.blockers, 0);
});

test('evidence:* label counts as evidence', () => {
  const labelled = issue({ key: 'PROJ-30', labels: ['evidence:test-run-42'] });
  assert.equal(hasEvidence(labelled), true);
  const report = evaluateReadiness('PROJ', '2.4.0', [labelled], [], SITE);
  assert.equal(report.verdict, 'READY');
});

test('mixed scope: counts are exact', () => {
  const bug = issue({
    key: 'PROJ-40',
    status: 'In Progress',
    statusCategory: 'In Progress',
    issueType: 'Bug',
    priority: 'Highest',
    assignee: 'Ben',
  });
  const orphan = issue({
    key: 'PROJ-41',
    status: 'To Do',
    statusCategory: 'To Do',
    assignee: null,
    issueType: 'Task',
  });
  const noEvidence = issue({ key: 'PROJ-42' });
  const report = evaluateReadiness(
    'PROJ',
    '2.4.0',
    [readyStory('PROJ-1'), bug, orphan, noEvidence],
    [],
    SITE,
  );
  assert.equal(report.verdict, 'NOT_READY');
  assert.deepEqual(report.summary, {
    total: 4,
    resolved: 2,
    unresolved: 2,
    blockers: 1,
    missingOwners: 1,
    missingEvidence: 1,
    openWork: 1,
    notAssessed: 0,
  });
});

test('evaluateIssue: single-issue check matches the report', () => {
  const bug = issue({
    key: 'PROJ-50',
    status: 'In Progress',
    statusCategory: 'In Progress',
    issueType: 'Bug',
    priority: 'High',
    assignee: null,
  });
  const { check, blockers, missingOwner } = evaluateIssue(bug, SITE);
  assert.equal(check.isBlocker, true);
  assert.equal(check.missingOwner, true);
  assert.equal(missingOwner, true);
  assert.equal(blockers.length, 1);
});

// --- MCP handlers with a fake client ---

class FakeJiraClient implements JiraClient {
  constructor(private readonly fixture: IssueInput[]) {}
  async getSiteUrl(): Promise<string> {
    return SITE;
  }
  async getProjectVersions(): Promise<ProjectVersion[]> {
    return [{ id: '10001', name: '2.4.0', released: false, archived: false }];
  }
  async getIssuesInVersion(): Promise<{ issues: IssueInput[]; notAssessed: NotAssessed[] }> {
    return { issues: this.fixture, notAssessed: [] };
  }
  async getIssue(issueKey: string): Promise<{ issue: IssueInput | null; notAssessed: NotAssessed[] }> {
    const found = this.fixture.find((i) => i.key === issueKey);
    if (!found) return { issue: null, notAssessed: [{ issueKey, reason: `Issue ${issueKey} was not found.` }] };
    return { issue: found, notAssessed: [] };
  }
}

test('MCP get-release-readiness returns the full report', async () => {
  const client = new FakeJiraClient([readyStory('PROJ-1')]);
  const report = await getReleaseReadinessHandler(client, { projectKey: 'PROJ', versionName: '2.4.0' });
  assert.ok('verdict' in report);
  assert.equal(report.verdict, 'READY');
  assert.equal(report.projectKey, 'PROJ');
});

test('MCP get-release-readiness without inputs returns a structured error', async () => {
  const client = new FakeJiraClient([]);
  const result = await getReleaseReadinessHandler(client, {});
  assert.ok('error' in result);
  assert.match(result.error, /projectKey/);
});

test('MCP get-issue-blockers reports a missing issue as not assessed', async () => {
  const client = new FakeJiraClient([readyStory('PROJ-1')]);
  const result = await getIssueBlockersHandler(client, { issueKey: 'PROJ-404' });
  assert.ok('issue' in result);
  assert.equal(result.issue, null);
  assert.equal(result.notAssessed.length, 1);
});

test('MCP list-open-blockers returns the compact shape', async () => {
  const bug = issue({
    key: 'PROJ-60',
    status: 'In Progress',
    statusCategory: 'In Progress',
    issueType: 'Bug',
    priority: 'High',
    assignee: 'Ben',
  });
  const client = new FakeJiraClient([readyStory('PROJ-1'), bug]);
  const result = await listOpenBlockersHandler(client, { projectKey: 'PROJ', versionName: '2.4.0' });
  assert.ok('verdict' in result);
  assert.equal(result.verdict, 'NOT_READY');
  assert.equal(result.blockers.length, 1);
  assert.equal(result.counts.total, 2);
  assert.equal('issues' in result, false); // compact: no full issue list
});

// --- Jira versions response parsing (BUG 1 regression, 27 Nov 2026) ---
// The project page called GET /rest/api/3/project/{key}/version (singular),
// the paginated endpoint, which returns an object — so data.map() threw
// "data.map is not a function" live. The fix calls /versions (plural),
// which returns a plain array; the parser below rejects a non-array
// payload with a clear message instead of a TypeError.

test('parseProjectVersions accepts a versions array', () => {
  const out = parseProjectVersions(
    [
      { id: '10000', name: '1.0', released: false, archived: false },
      { id: '10001', name: '0.9', released: true, archived: false },
    ],
    'KAN',
  );
  assert.equal(out.length, 2);
  assert.equal(out[0].name, '1.0');
  assert.equal(out[0].released, false);
  assert.equal(out[1].released, true);
});

test('parseProjectVersions rejects a paginated object (singular /version shape)', () => {
  assert.throws(
    () =>
      parseProjectVersions(
        { values: [{ id: '10000', name: '1.0', released: false, archived: false }], total: 1 },
        'KAN',
      ),
    /unexpected response shape/,
  );
});
