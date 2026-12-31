import type { IAutoMovieMeshCriticalVertex } from "../contracts";
import type { IRecoveryLevelPlan } from "../level-sections/IRecoveryLevelPlan";
import type { IRecoveryLevelStation } from "../level-sections/IRecoveryLevelStation";

/** Associate critical vertices with their physical cuts and adjacent slabs. */
export function prepareRecoverySlabEvents(
  cuts: readonly Pick<IRecoveryLevelStation, "heightMm">[],
  plan: Pick<IRecoveryLevelPlan, "unresolved" | "tips">,
): IEvents {
  const rows: Map<number, ISlab> = new Map();
  const gaps: IGap[] = [];
  function slab(index: number): ISlab {
    let row: ISlab | undefined = rows.get(index);
    if (row === undefined) {
      row = { unresolved: [], tips: [] };
      rows.set(index, row);
    }
    return row;
  }
  function locate(level: number, above: boolean): number {
    let low: number = 0;
    let high: number = cuts.length;
    while (low < high) {
      const middle: number = Math.floor((low + high) / 2);
      const height: number = cuts[middle]!.heightMm;
      if (height < level || (above && height === level)) low = middle + 1;
      else high = middle;
    }
    return low;
  }
  for (const vertex of plan.unresolved) {
    const level: number = vertex.level;
    const at: number = locate(level, false);
    gaps.push({ vertex, at });
    // A broken fan touches both adjacent slabs when it lies in a cut.
    for (let i: number = Math.max(1, at); i < cuts.length && cuts[i - 1]!.heightMm <= level; ++i)
      slab(i).unresolved.push(vertex);
  }
  for (const tip of plan.tips) {
    if (!tip.manifold) continue;
    // A cone opens above the last equal cut or closes below the first.
    const at: number = locate(tip.level, tip.lower === 0);
    if (at > 0 && at < cuts.length) slab(at).tips.push(tip);
  }
  const empty: ISlab = { unresolved: [], tips: [] };
  return { gaps, read: (index: number): ISlab => rows.get(index) ?? empty };
}

interface IEvents {
  gaps: IGap[];
  read: (index: number) => ISlab;
}

interface IGap {
  vertex: IAutoMovieMeshCriticalVertex;
  at: number;
}

type ISlab = Pick<IRecoveryLevelPlan, "unresolved" | "tips">;
