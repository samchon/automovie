import type { IMotionRow } from "../IMotionRow.ts";
import type { IMotionWorkload } from "../IMotionWorkload.ts";

/**
 * Judge one case of a workload over both versions.
 *
 * The newer version has to measure every case and find it as declared. The older one may have refused
 * the same input, or have no function for it: the case is then gained. Two
 * measured rows need equal hashes, whatever their size, and whatever the
 * workload itself compares.
 *
 * @param read Loads the modules of the newer version for a workload that compares with them.
 */
export function compareRows(
  workload: Pick<IMotionWorkload, "required" | "compare">,
  base: readonly IMotionRow[],
  head: readonly IMotionRow[],
  read: IMotionWorkload.IRead,
): compareRows.IVerdict {
  const faults: string[] = [];
  if (head.length === 0) faults.push("the newer version reports nothing");
  if (base.length === 0) faults.push("the older version reports nothing");
  for (const row of head)
    if (row.outcome !== "measured")
      faults.push(`the newer version: ${row.outcome}`);
    else if (Array.isArray(row.findings))
      faults.push(`the newer version finds ${row.findings.length} things that are not as declared`);
  const measured: IMotionRow[] = [...base, ...head].filter(
    (row: IMotionRow): boolean => row.outcome === "measured",
  );
  for (const row of measured)
    for (const field of ["inputHash", ...workload.required(row)])
      if (!isPresent(row[field])) faults.push(`a measured row has no ${field}`);
  const hashes: Set<string> = new Set(
    measured.flatMap((row: IMotionRow): string[] =>
      Object.keys(row).filter((name: string): boolean => name.endsWith("Hash")),
    ),
  );
  for (const name of hashes)
    if (
      new Set(measured.map((row: IMotionRow): unknown => row[name])).size !==
      1
    )
      faults.push(`${name} differs`);
  const lacking: IMotionRow[] = base.filter(
    (row: IMotionRow): boolean => row.outcome !== "measured",
  );
  for (const row of lacking)
    if (
      row.outcome === "refused" &&
      head.some((other: IMotionRow): boolean => other.inputHash !== row.inputHash)
    )
      faults.push("the older version refused another input");
  if (lacking.length !== 0 && lacking.length !== base.length)
    faults.push("the older version answers differently from run to run");
  if (workload.compare !== undefined && lacking.length === 0)
    for (const former of base)
      for (const latter of head)
        faults.push(...workload.compare(former, latter, read));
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

/** A field with a value, whose times are times. */
function isPresent(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value !== "object") return true;
  const { wallMs, cpuMs, frames } = value as Record<string, unknown>;
  return [wallMs, cpuMs].every((time: unknown): boolean =>
    time === undefined || typeof time === "number" && Number.isFinite(time) && time >= 0) && frames !== 0;
}
