import { isDeepStrictEqual } from "node:util";

import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";

/**
 * Judge one case of a workload over both versions.
 *
 * The newer version has to measure every case and may find nothing that the older one does not find
 * as well. The older one may have refused the same input, or have no function for it: the case is
 * then gained, and the newer one has to find it as declared. Two measured rows need equal hashes,
 * whatever their size, and whatever the workload itself compares.
 *
 * @param read Loads the modules of the newer version for a workload that compares with them.
 */
export function compareRows(
  workload: Pick<IMotionWorkload, "required" | "compare" | "exact" | "comparesByEquality">,
  base: readonly IMotionRow[],
  head: readonly IMotionRow[],
  read: IMotionWorkload.IRead,
): compareRows.IVerdict {
  const faults: string[] = [];
  if (head.length === 0) faults.push("the newer version reports nothing");
  if (base.length === 0) faults.push("the older version reports nothing");
  const known: ReadonlySet<string> = new Set(base.flatMap(findingsOf));
  for (const row of head)
    if (row.outcome !== "measured")
      faults.push(`the newer version: ${row.outcome}`);
  for (const finding of new Set(head.flatMap(findingsOf)))
    if (!known.has(finding))
      faults.push(`only the newer version finds ${finding}`);
  const measured: IMotionRow[] = [...base, ...head].filter(
    (row: IMotionRow): boolean => row.outcome === "measured",
  );
  if (measured.some(row => row.workload !== measured[0]!.workload ||
      row.case !== measured[0]!.case || !isDeepStrictEqual(row.input, measured[0]!.input)))
    faults.push("different workload, request or input");
  if (workload.compare && measured.length === base.length + head.length) {
    if (measured[0]?.workload === "sessions") {
      // Equality of typed observations is transitive. Check repetitions on each side first.
      for (const rows of [base, head])
        for (const row of rows.slice(1)) faults.push(...workload.compare(rows[0]!, row, read));
      if (base[0] && head[0]) faults.push(...workload.compare(base[0], head[0], read));
    } else if (workload.comparesByEquality && base[0] && head[0]) {
      // Each side has its own budgets. The cross-side invariants are exact equalities.
      for (const former of base) faults.push(...workload.compare(former, head[0], read));
      for (const latter of head.slice(1)) faults.push(...workload.compare(base[0], latter, read));
    } else
      for (const former of base)
        for (const latter of head) faults.push(...workload.compare(former, latter, read));
  }
  for (const row of measured)
    for (const field of ["inputHash", ...workload.required(row)])
      if (!isPresent(row[field], field))
        faults.push(`a measured row has no ${field}`);
  for (const name of new Set(measured.flatMap(Object.keys)))
    if (measured.some((row) => !Object.hasOwn(row, name)))
      faults.push(`a measured row has no ${name}`);
    else if (
      name.endsWith("Hash") &&
      new Set(measured.map((row: IMotionRow): unknown => row[name])).size !==
      1
    )
      faults.push(`${name} differs`);
  if (
    workload.exact &&
    measured.some((row) => !isDeepStrictEqual(row.findings, measured[0]!.findings))
  )
    faults.push("ordered findings differ");
  const lacking: IMotionRow[] = base.filter(
    (row: IMotionRow): boolean => row.outcome !== "measured",
  );
  if (lacking.some((row) => row.workload === "sessions"))
    faults.push("the older session has no comparable measurement");
  for (const row of lacking)
    if (
      row.outcome === "refused" &&
      head.some((other: IMotionRow): boolean => other.inputHash !== row.inputHash)
    )
      faults.push("the older version refused another input");
  if (lacking.length !== 0 && lacking.length !== base.length)
    faults.push("the older version answers differently from run to run");
  return {
    status: faults.length !== 0
      ? "fault"
      : lacking.length !== 0
        ? "gained"
        : "equal",
    faults: [...new Set(faults)],
  };
}

/** The result of {@link compareRows}. */
export declare namespace compareRows {
  /** What the rows of one case say about the two versions. */
  export interface IVerdict {
    /**
     * - `equal`: both versions measured the case and nothing differs.
     * - `gained`: only the newer version measured it.
     * - `fault`: at least one of `faults` stands against it.
     */
    readonly status: "equal" | "gained" | "fault";

    /** Each fault once, in words. */
    readonly faults: readonly string[];
  }
}

/** Name what a measured row finds by its place and what is asked there, since the amount may differ. */
function findingsOf(row: IMotionRow): readonly string[] {
  if (row.outcome !== "measured" || !Array.isArray(row.findings)) return [];
  return row.findings.map((finding: unknown): string => {
    if (typeof finding !== "object" || finding === null) return String(finding);
    const { path, expected } = finding as { path?: unknown; expected?: unknown };
    return path === undefined
      ? JSON.stringify(finding)
      : `${String(path)}: ${String(expected)}`;
  });
}

/** A field with a value, whose times are times. */
function isPresent(value: unknown, field: string): boolean {
  if (value === undefined || value === null) return false;
  if (field === "timing" && typeof value !== "object") return false;
  if (typeof value !== "object") return true;
  const { wallMs, cpuMs, frames } = value as Record<string, unknown>;
  if ((field === "timing" || wallMs !== undefined || cpuMs !== undefined) &&
      (wallMs === undefined || cpuMs === undefined)) return false;
  return [wallMs, cpuMs].every((time: unknown): boolean =>
    time === undefined || typeof time === "number" && Number.isFinite(time) && time >= 0) && frames !== 0;
}
