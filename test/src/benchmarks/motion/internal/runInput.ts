import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { InputFailure } from "./InputFailure.ts";
import { countWork } from "./countWork.ts";
import type { planInputs } from "./planInputs.ts";

/** Report each case once, keeping work outside the measured requests in the input total. */
export async function runInput<Source>(
  workload: IMotionWorkload<Source>,
  source: Source,
  { input, labels }: planInputs.IPlan,
  seed: number,
  counts: readonly string[] | undefined,
  publish: (row: IMotionRow) => void,
  fault: (error: Error, label?: string) => void,
  progress?: IMotionWorkload.ITrial["progress"],
): Promise<Readonly<Record<string, number>> | undefined> {
  const counter = counts && countWork();
  const reportedCases = new Set<string | undefined>();
  const rows: IMotionRow[] = [];
  const reached: string[] = [];
  const cursor: { phase: InputFailure["progress"]["phase"] } = {
    phase: "setup",
  };
  try {
    await workload.run(source, {
      input,
      seed,
      ...(progress && { progress }),
      observe: counter?.observe,
      workSinceLast: counter?.workSinceLast,
      enter(label) {
        if (label === null) {
          cursor.phase = "teardown";
          return;
        }
        cursor.phase = "request";
        if (labels[reached.length] !== label)
          throw new Error(`Unexpected request ${label}`);
        reached.push(label);
      },
      report: (reported: IMotionWorkload.IReport): void => {
        cursor.phase = "report";
        const label: string = reported.case ?? "without a label";
        if (reportedCases.has(reported.case))
          throw new Error(`Duplicate case ${label}`);
        if (
          reportedCases.size >= labels.length || labels[reportedCases.size] !== reported.case
        )
          throw new Error(`Unexpected case ${label} at row ${reportedCases.size + 1}`);
        reportedCases.add(reported.case);
        const row: IMotionRow = {
          ...reported,
          workload: workload.name,
          input,
          ...(counter && { work: reported.work ?? counter.workSinceLast() }),
        };
        rows.push(row);
      },
    });
    cursor.phase = "report";
    if (!reportedCases.size) throw new Error("The input produced no rows");
    if (reportedCases.size < labels.length)
      throw new Error(`Missing cases ${labels.slice(reportedCases.size).join(", ")}`);
  } catch (error: unknown) {
    throw new InputFailure(error, {
      phase: cursor.phase,
      case: cursor.phase === "request" ? reached.at(-1) : undefined,
      reached,
      reported: [...reportedCases],
      unreached: labels.slice(Math.max(reached.length, reportedCases.size)),
      totalWork: counter?.read(),
    });
  }
  for (const row of rows) {
    publish(row);
    for (const name of counts ?? [])
      if (!((row.work?.[name] ?? 0) > 0))
        fault(new Error(`The count ${name} never fired`), row.case);
  }
  return counter?.read();
}
