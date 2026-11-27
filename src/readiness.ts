/**
 * ShipCheck readiness engine — pure, deterministic, no Forge imports.
 *
 * Given the issues in a Jira release version, it answers one question:
 * is this version ready to ship? It never invents an answer: records the
 * caller cannot access are reported as NOT ASSESSED, never guessed.
 *
 * Evidence convention (documented, deterministic): an issue has evidence
 * when it has at least one linked issue OR a label starting with
 * "evidence:". Teams mark test/deployment evidence with that label.
 * Confluence remote links are NOT counted (they need one extra REST call
 * per issue); see README.md "Limitations".
 */

export type Verdict = 'READY' | 'NOT_READY' | 'CANNOT_ASSESS' | 'EMPTY_SCOPE';

export interface LinkedIssue {
  key: string;
  /** Jira link type name, e.g. "Blocks", "Relates", "Cloners". */
  typeName: string;
  /** "outward" = this issue <type> the linked issue; "inward" = reverse. */
  direction: 'outward' | 'inward';
  statusCategory: string; // "To Do" | "In Progress" | "Done"
  summary: string;
}

export interface IssueInput {
  key: string;
  summary: string;
  status: string;
  /** Jira status category name: "To Do", "In Progress" or "Done". */
  statusCategory: string;
  assignee: string | null;
  priority: string; // Highest | High | Medium | Low | Lowest
  issueType: string; // Story | Bug | Task | Epic | ...
  links: LinkedIssue[];
  labels: string[];
}

export interface Blocker {
  issueKey: string;
  summary: string;
  reason: string;
  severity: 'high' | 'medium';
  url: string;
}

export interface MissingOwner {
  issueKey: string;
  summary: string;
}

export interface MissingEvidence {
  issueKey: string;
  summary: string;
  detail: string;
}

export interface OpenWork {
  issueKey: string;
  summary: string;
  status: string;
}

export interface NotAssessed {
  issueKey: string;
  reason: string;
}

export interface IssueCheck {
  key: string;
  summary: string;
  status: string;
  resolved: boolean;
  assignee: string | null;
  isBlocker: boolean;
  missingOwner: boolean;
  missingEvidence: boolean;
  evidenceNote: string;
}

export interface ReadinessReport {
  projectKey: string;
  versionName: string;
  verdict: Verdict;
  verdictReason: string;
  summary: {
    total: number;
    resolved: number;
    unresolved: number;
    blockers: number;
    missingOwners: number;
    missingEvidence: number;
    openWork: number;
    notAssessed: number;
  };
  blockers: Blocker[];
  missingOwners: MissingOwner[];
  missingEvidence: MissingEvidence[];
  openWork: OpenWork[];
  notAssessed: NotAssessed[];
  issues: IssueCheck[];
}

const HIGH_PRIORITIES = new Set(['Highest', 'High']);

export function issueUrl(siteUrl: string, issueKey: string): string {
  return `${siteUrl.replace(/\/$/, '')}/browse/${issueKey}`;
}

/** True when the linked issue blocks the issue that links to it. */
export function linkBlocksTarget(link: LinkedIssue): boolean {
  // Jira "Blocks": outward "blocks" means THIS issue blocks the linked one.
  // inward "is blocked by" means the LINKED issue blocks THIS one.
  if (link.typeName.toLowerCase() === 'blocks') {
    return link.direction === 'inward';
  }
  return false;
}

export function hasEvidence(issue: IssueInput): boolean {
  if (issue.links.length > 0) return true;
  return issue.labels.some((label) => label.toLowerCase().startsWith('evidence:'));
}

export function isResolved(issue: IssueInput): boolean {
  return issue.statusCategory.toLowerCase() === 'done';
}

/**
 * Evaluate one release scope. `notAssessed` lists issue keys the caller
 * could not read (permission errors) with the reason — those issues are
 * excluded from every other list.
 */
export function evaluateReadiness(
  projectKey: string,
  versionName: string,
  issues: IssueInput[],
  notAssessed: NotAssessed[],
  siteUrl: string,
): ReadinessReport {
  const blockers: Blocker[] = [];
  const missingOwners: MissingOwner[] = [];
  const missingEvidence: MissingEvidence[] = [];
  const openWork: OpenWork[] = [];
  const checks: IssueCheck[] = [];

  let resolved = 0;

  for (const issue of issues) {
    const resolvedIssue = isResolved(issue);
    if (resolvedIssue) resolved += 1;

    // 1. Blockers: unresolved high-priority bugs, and unresolved issues
    //    that block this issue.
    const blockingLinks = issue.links.filter(
      (link) => linkBlocksTarget(link) && link.statusCategory.toLowerCase() !== 'done',
    );
    let isBlocker = false;
    if (!resolvedIssue && issue.issueType.toLowerCase() === 'bug' && HIGH_PRIORITIES.has(issue.priority)) {
      blockers.push({
        issueKey: issue.key,
        summary: issue.summary,
        reason: `Unresolved ${issue.priority}-priority bug in release scope`,
        severity: 'high',
        url: issueUrl(siteUrl, issue.key),
      });
      isBlocker = true;
    }
    for (const link of blockingLinks) {
      blockers.push({
        issueKey: link.key,
        summary: link.summary,
        reason: `Unresolved issue blocking ${issue.key}`,
        severity: 'high',
        url: issueUrl(siteUrl, link.key),
      });
      isBlocker = true;
    }

    // 2. Missing owner: unresolved issue with no assignee.
    const missingOwner = !resolvedIssue && issue.assignee === null;
    if (missingOwner) {
      missingOwners.push({ issueKey: issue.key, summary: issue.summary });
    }

    // 3. Missing evidence: resolved issue about to ship with no linked
    //    issue and no evidence:* label.
    const evidence = hasEvidence(issue);
    const missingEv = resolvedIssue && !evidence;
    if (missingEv) {
      missingEvidence.push({
        issueKey: issue.key,
        summary: issue.summary,
        detail: 'Resolved but has no linked issue and no evidence:* label',
      });
    }

    // 4. Open work: unresolved, not a blocker — still standing between
    //    the team and shipping, just lower severity.
    if (!resolvedIssue && !isBlocker) {
      openWork.push({ issueKey: issue.key, summary: issue.summary, status: issue.status });
    }

    checks.push({
      key: issue.key,
      summary: issue.summary,
      status: issue.status,
      resolved: resolvedIssue,
      assignee: issue.assignee,
      isBlocker,
      missingOwner,
      missingEvidence: missingEv,
      evidenceNote: evidence ? 'linked issue or evidence:* label present' : 'no linked issue, no evidence:* label',
    });
  }

  const total = issues.length;
  const unresolved = total - resolved;

  let verdict: Verdict;
  let verdictReason: string;
  if (total === 0 && notAssessed.length === 0) {
    verdict = 'EMPTY_SCOPE';
    verdictReason = `No issues found in version ${versionName}. Nothing to assess.`;
  } else if (
    blockers.length === 0 &&
    missingOwners.length === 0 &&
    missingEvidence.length === 0 &&
    openWork.length === 0 &&
    notAssessed.length === 0
  ) {
    verdict = 'READY';
    verdictReason = `All ${total} issues in version ${versionName} are resolved, owned and evidenced.`;
  } else if (
    blockers.length === 0 &&
    missingOwners.length === 0 &&
    missingEvidence.length === 0 &&
    openWork.length === 0 &&
    notAssessed.length > 0
  ) {
    verdict = 'CANNOT_ASSESS';
    verdictReason = `${notAssessed.length} record(s) could not be read (permission denied). Readiness cannot be confirmed.`;
  } else {
    verdict = 'NOT_READY';
    const parts: string[] = [];
    if (blockers.length > 0) parts.push(`${blockers.length} blocker(s)`);
    if (missingOwners.length > 0) parts.push(`${missingOwners.length} issue(s) with no owner`);
    if (missingEvidence.length > 0) parts.push(`${missingEvidence.length} resolved issue(s) with no evidence`);
    if (openWork.length > 0) parts.push(`${openWork.length} open work item(s)`);
    if (notAssessed.length > 0) parts.push(`${notAssessed.length} record(s) not assessed`);
    verdictReason = `Version ${versionName} is not ready: ${parts.join(', ')}.`;
  }

  return {
    projectKey,
    versionName,
    verdict,
    verdictReason,
    summary: {
      total,
      resolved,
      unresolved,
      blockers: blockers.length,
      missingOwners: missingOwners.length,
      missingEvidence: missingEvidence.length,
      openWork: openWork.length,
      notAssessed: notAssessed.length,
    },
    blockers,
    missingOwners,
    missingEvidence,
    openWork,
    notAssessed,
    issues: checks,
  };
}

/** Single-issue check: what this issue contributes to release readiness. */
export function evaluateIssue(
  issue: IssueInput,
  siteUrl: string,
): { check: IssueCheck; blockers: Blocker[]; missingOwner: boolean; missingEvidence: boolean } {
  const report = evaluateReadiness('', '', [issue], [], siteUrl);
  const check = report.issues[0];
  return {
    check,
    blockers: report.blockers,
    missingOwner: report.missingOwners.length > 0,
    missingEvidence: report.missingEvidence.length > 0,
  };
}
