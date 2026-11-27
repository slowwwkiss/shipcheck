/**
 * ShipCheck project page (Jira, UI Kit).
 * Pick a version, run the readiness check, get a cited checklist and a
 * verdict a release manager can act on. Inaccessible records are shown
 * as "not assessed", never as a clean bill of health.
 */
import React, { useEffect, useState } from 'react';
import ForgeReconciler, {
  Button,
  DynamicTable,
  Heading,
  Link,
  SectionMessage,
  Select,
  Spinner,
  Stack,
  Text,
  useProductContext,
} from '@forge/react';
import { invoke } from '@forge/bridge';
import type { ProjectVersion } from '../jira';
import type { ReadinessReport } from '../readiness';
import { unwrapInvoke } from './invoke-utils';

type Appearance = 'success' | 'warning' | 'error' | 'information';

const VERDICT_STYLE: Record<string, { appearance: Appearance; title: string }> = {
  READY: { appearance: 'success', title: 'Ready to ship' },
  NOT_READY: { appearance: 'warning', title: 'Not ready to ship' },
  CANNOT_ASSESS: { appearance: 'error', title: 'Cannot assess this release' },
  EMPTY_SCOPE: { appearance: 'information', title: 'Nothing in this version' },
};

interface VersionOption {
  label: string;
  value: string;
}

const App = () => {
  const context = useProductContext();
  const projectKey = context?.extension?.project?.key as string | undefined;
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [selected, setSelected] = useState<string>('');
  const [report, setReport] = useState<ReadinessReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectKey) return;
    invoke<ProjectVersion[]>('getProjectVersions', { projectKey })
      .then((res) => {
        const list = unwrapInvoke(res);
        setVersions(list);
        const firstOpen = list.find((v) => !v.released && !v.archived) ?? list[0];
        if (firstOpen) setSelected(firstOpen.name);
      })
      .catch((e: Error) => setError(e.message));
  }, [projectKey]);

  const runCheck = async () => {
    if (!projectKey || !selected) return;
    setLoading(true);
    setError(null);
    try {
      const res = await invoke<ReadinessReport>('getReadiness', { projectKey, versionName: selected });
      setReport(unwrapInvoke(res));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  if (!projectKey) {
    return <Text>ShipCheck could not determine the current project.</Text>;
  }

  const style = report ? VERDICT_STYLE[report.verdict] : null;
  const selectedOption: VersionOption | null = selected
    ? { label: selected, value: selected }
    : null;

  return (
    <Stack space="space.300">
      <Heading size="large">ShipCheck — release readiness for {projectKey}</Heading>
      <Text>
        Pick a version and run the check. ShipCheck lists unresolved blockers, issues with no
        owner, resolved issues with no evidence, and open work — each with a link to the source
        issue. Records you cannot access are marked “not assessed”, never assumed fine.
      </Text>

      {error && (
        <SectionMessage title="ShipCheck could not load" appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
      )}

      <Stack space="space.200">
        <Text>Version</Text>
        <Select
          value={selectedOption}
          options={versions.map((v) => ({
            label: `${v.name}${v.released ? ' (released)' : ''}`,
            value: v.name,
          }))}
          onChange={(option: VersionOption | null) => setSelected(option?.value ?? '')}
        />
        <Button appearance="primary" onClick={runCheck} isDisabled={!selected || loading}>
          {loading ? 'Checking…' : 'Run readiness check'}
        </Button>
      </Stack>

      {loading && <Spinner size="large" label="Checking release readiness…" />}

      {report && style && (
        <Stack space="space.300">
          <SectionMessage title={`${style.title} — ${report.versionName}`} appearance={style.appearance}>
            <Text>{report.verdictReason}</Text>
            <Text>
              {report.summary.total} issues · {report.summary.resolved} resolved ·{' '}
              {report.summary.unresolved} unresolved · {report.summary.blockers} blockers ·{' '}
              {report.summary.missingOwners} without owner · {report.summary.missingEvidence}{' '}
              without evidence · {report.summary.notAssessed} not assessed
            </Text>
          </SectionMessage>

          {report.blockers.length > 0 && (
            <Stack space="space.100">
              <Heading size="medium">Blockers</Heading>
              <DynamicTable
                head={{
                  cells: [
                    { key: 'issue', content: 'Issue' },
                    { key: 'why', content: 'Why it blocks' },
                  ],
                }}
                rows={report.blockers.map((b) => ({
                  key: b.issueKey,
                  cells: [
                    { key: 'issue', content: <Link href={b.url}>{b.issueKey}</Link> },
                    { key: 'why', content: b.reason },
                  ],
                }))}
                rowsPerPage={10}
              />
            </Stack>
          )}

          {report.missingOwners.length > 0 && (
            <Stack space="space.100">
              <Heading size="medium">No owner</Heading>
              {report.missingOwners.map((m) => (
                <Text key={m.issueKey}>
                  {m.issueKey} — {m.summary}
                </Text>
              ))}
            </Stack>
          )}

          {report.missingEvidence.length > 0 && (
            <Stack space="space.100">
              <Heading size="medium">Resolved, no evidence</Heading>
              {report.missingEvidence.map((m) => (
                <Text key={m.issueKey}>
                  {m.issueKey} — {m.summary} ({m.detail})
                </Text>
              ))}
            </Stack>
          )}

          {report.openWork.length > 0 && (
            <Stack space="space.100">
              <Heading size="medium">Open work</Heading>
              {report.openWork.map((w) => (
                <Text key={w.issueKey}>
                  {w.issueKey} — {w.summary} ({w.status})
                </Text>
              ))}
            </Stack>
          )}

          {report.notAssessed.length > 0 && (
            <Stack space="space.100">
              <Heading size="medium">Not assessed</Heading>
              {report.notAssessed.map((n) => (
                <Text key={n.issueKey}>
                  {n.issueKey} — {n.reason}
                </Text>
              ))}
            </Stack>
          )}
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
