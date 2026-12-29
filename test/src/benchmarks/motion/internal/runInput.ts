import { channel } from "node:diagnostics_channel";

import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";
import { InputFailure } from "./InputFailure.ts";
import { countWork } from "./countWork.ts";
import type { planInputs } from "./planInputs.ts";
import { rangeQuestions } from "./rangeQuestions.ts";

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
  checkpoint?: (phase: string, totals?: Readonly<Record<string, number>>) => void,
): Promise<Readonly<Record<string, number>> | undefined> {
  const counter = counts && countWork();
  let ranges: ReturnType<typeof rangeQuestions> | undefined;
  let interval = 1;
  const totals = () => ranges ? { ...counter!.read(), ...ranges.totals() } : counter?.read();
  let phase = "setup";
  let published = 0;
  let last = checkpoint ? performance.now() : 0;
  function mark(name: string): void {
    if (name !== phase) ++interval;
    phase = name;
    checkpoint!(phase, totals());
  }
  const reportedCases = new Set<string | undefined>();
  const rows: IMotionRow[] = [];
  const reached: string[] = [];
  const cursor: { phase: InputFailure["progress"]["phase"] } = {
    phase: "setup",
  };
  const probe = channel("automovie.benchmark.owner");
  const receive = (message: unknown) => {
    const { name, amount, mode } = message as {
      name: string; amount?: number; mode?: "add" | "set" | "peak";
    };
    counter!.add(name, amount, mode);
    if (checkpoint && name === "ranges.all") {
      ranges ??= rangeQuestions();
      ranges.record(message as rangeQuestions.IRequest, interval);
    }
    // Sample the clock sparsely and publish cumulative counts during long synchronous solves.
    if (checkpoint && ++published % 1024 === 0 && performance.now() - last >= 1000) {
      last = performance.now();
      mark(phase);
    }
  };
  if (counter) probe.subscribe(receive);
  try {
    await workload.run(source, {
      input,
      seed,
      ...(checkpoint ? { progress: mark } : progress && { progress }),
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
          ...(counter && { work: { ...(reported.work ?? counter.workSinceLast()), ...ranges?.totals() } }),
        };
        rows.push(row);
      },
    });
    cursor.phase = "report";
    if (!reportedCases.size) throw new Error("The input produced no rows");
    if (reportedCases.size < labels.length)
      throw new Error(`Missing cases ${labels.slice(reportedCases.size).join(", ")}`);
    if (checkpoint) mark("report");
  } catch (error: unknown) {
    throw new InputFailure(error, {
      phase: cursor.phase,
      case: cursor.phase === "request" ? reached.at(-1) : undefined,
      reached,
      reported: [...reportedCases],
      unreached: labels.slice(Math.max(reached.length, reportedCases.size)),
      totalWork: totals(),
    });
  } finally {
    if (counter) probe.unsubscribe(receive);
  }
  for (const row of rows) {
    publish(row);
    if (Array.isArray(row.parity))
      for (const mismatch of row.parity) fault(new Error(String(mismatch)), row.case);
    for (const name of counts ?? [])
      if (!row.work || !Object.hasOwn(row.work, name) ||
          !Number.isSafeInteger(row.work[name]) || row.work[name]! <= 0)
        fault(new Error(`The count ${name} never fired`), row.case);
  }
  return totals();
}
