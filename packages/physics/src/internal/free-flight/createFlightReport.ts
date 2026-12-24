import type { IFinding } from "../findings/IFinding";
import { createFinding } from "../findings/createFinding";
import { takeAnswer } from "../findings/takeAnswer";
import type { IFlightReport } from "./IFlightReport";

/** Begin an empty report of a flight. */
export function createFlightReport(producer: string): IFlightReport {
  const findings: IFinding[] = [];
  const left: Set<number> = new Set();
  const add = (told: readonly IFinding[]): void => {
    for (const one of told) if (!findings.some(({ reason }) => reason === one.reason)) findings.push(one);
  };
  return {
    findings, left,
    tell: (kind, value, expected, reason, fix, unmet): void => {
      add([createFinding(producer, kind, value, expected, reason, fix)]);
      for (const statement of unmet ?? []) left.add(statement);
    },
    take: (answer) => {
      const told: IFinding[] = [];
      const value = takeAnswer(answer, told);
      add(told);
      return value;
    },
    open: () => createFlightReport(producer),
    join: (other): void => {
      add(other.findings);
      for (const statement of other.left) left.add(statement);
    },
  };
}
