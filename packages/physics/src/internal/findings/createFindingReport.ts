import type { IFinding } from "./IFinding";
import type { IFindingReport } from "./IFindingReport";
import { createFinding } from "./createFinding";
import { takeAnswer } from "./takeAnswer";

/**
 * Begin an empty report.
 *
 * @param producer The operation that is asked.
 * @param above The report from which it is opened, or `null`.
 */
export function createFindingReport(
  producer: string,
  above: IFindingReport | null = null,
): IFindingReport {
  const findings: IFinding[] = [];
  const seen: Set<string> = new Set();
  const left: Set<number> = new Set();
  const keys: Set<string> = new Set();
  function add(told: readonly IFinding[]): void {
    for (const one of told) {
      const key: string = findingKey(one);
      if (!seen.has(key)) {
        seen.add(key);
        findings.push(one);
      }
    }
  }
  function knows(key: string): boolean {
    return keys.has(key) || (above?.knows(key) ?? false);
  }
  const report: IFindingReport = {
    findings,
    left,
    keys,
    knows,
    tell: (kind, value, expected, reason, fix, unmet, severity): void => {
      add([createFinding(producer, kind, value, expected, reason, fix, severity)]);
      for (const statement of unmet ?? []) left.add(statement);
    },
    take: (answer) => {
      const told: IFinding[] = [];
      const value = takeAnswer(answer, told);
      add(told);
      return value;
    },
    once: (key): boolean => {
      if (knows(key)) return false;
      keys.add(key);
      return true;
    },
    leave: (statement): void => {
      left.add(statement);
    },
    open: () => createFindingReport(producer, report),
    join: (other): void => {
      add(other.findings);
      for (const statement of other.left) left.add(statement);
      for (const key of other.keys) keys.add(key);
    },
  };
  return report;
}

function findingKey(one: IFinding): string {
  return `${one.producer}\0${one.severity}\0${one.kind}\0${one.path}\0${one.segments.join("/")}\0${one.reason}`;
}
