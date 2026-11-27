/**
 * ShipCheck issue panel (Jira, UI Kit).
 * Shows what THIS issue contributes to release readiness: its blockers,
 * its owner, its evidence — with a link to the full report.
 */
import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Heading,
  Link,
  SectionMessage,
  Spinner,
  Stack,
  Tag,
  Text,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import type { Blocker, IssueCheck, NotAssessed } from '../readiness';
import { unwrapInvoke } from './invoke-utils';

interface IssueReadinessResult {
  check: IssueCheck | null;
  blockers: Blocker[];
  missingOwner: boolean;
  missingEvidence: boolean;
  siteUrl: string;
  notAssessed: NotAssessed[];
}

const App = () => {
  const context = useProductContext();
  const issueKey = context?.extension?.issue?.key as string | undefined;
  const [result, setResult] = useState<IssueReadinessResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!issueKey) return;
    invoke<IssueReadinessResult>('getIssueReadiness', { issueKey })
      .then((res) => setResult(unwrapInvoke(res)))
      .catch((e: Error) => setError(e.message));
  }, [issueKey]);

  if (!issueKey) {
    return <Text>ShipCheck could not determine the current issue.</Text>;
  }
  if (error) {
    return (
      <SectionMessage title="ShipCheck could not load" appearance="error">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }
  if (!result) {
    return <Spinner size="medium" label="Checking readiness…" />;
  }
  if (!result.check) {
    return (
      <SectionMessage title="Not assessed" appearance="warning">
        <Text>
          {result.notAssessed[0]?.reason ?? `Issue ${issueKey} could not be read.`} ShipCheck never
          guesses — ask a Jira admin to grant access, then reopen this panel.
        </Text>
      </SectionMessage>
    );
  }

  const { check, blockers } = result;
  const clean = !check.isBlocker && !check.missingOwner && !check.missingEvidence;

  return (
    <Stack space="space.200">
      <Heading size="medium">ShipCheck — {check.key}</Heading>
      {clean ? (
        <SectionMessage title="Ready to ship" appearance="success">
          <Text>
            {check.key} is {check.status.toLowerCase()}, owned by {check.assignee ?? 'nobody'} and has
            evidence ({check.evidenceNote}).
          </Text>
        </SectionMessage>
      ) : (
        <SectionMessage title="Needs attention before shipping" appearance="warning">
          <Text>
            {check.isBlocker ? 'This issue blocks the release. ' : ''}
            {check.missingOwner ? 'It has no owner. ' : ''}
            {check.missingEvidence ? 'It has no evidence. ' : ''}
            See the ShipCheck project page for the full release report.
          </Text>
        </SectionMessage>
      )}
      <Text>
        Status: {check.status} · Owner: {check.assignee ?? 'none'} · Evidence:{' '}
        {check.evidenceNote}
      </Text>
      {blockers.length > 0 && (
        <Stack space="space.100">
          <Heading size="small">Blocked by</Heading>
          {blockers.map((blocker) => (
            <Text key={blocker.issueKey}>
              <Link href={blocker.url}>{blocker.issueKey}</Link> — {blocker.reason}
            </Text>
          ))}
        </Stack>
      )}
      <Stack space="space.100">
        <Tag text={check.resolved ? 'Resolved' : 'Unresolved'} color={check.resolved ? 'green' : 'blue'} />
      </Stack>
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
