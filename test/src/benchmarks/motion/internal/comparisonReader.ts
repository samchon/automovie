import type { IMotionWorkload } from "../IMotionWorkload.ts";

/** Resolve a module reader only for comparisons that need the candidate bundle. */
export async function comparisonReader(
  workload: Pick<IMotionWorkload, "compare" | "comparesRowsOnly">,
  previous: IMotionWorkload.IRead | undefined,
  load: () => Promise<IMotionWorkload.IRead>,
): Promise<IMotionWorkload.IRead | undefined> {
  if (!workload.compare || workload.comparesRowsOnly) return undefined;
  return previous ?? load();
}
