import type {
  IAutoMovieRecoveryChartCollar,
  IAutoMovieRecoveryChartLeafFit,
  IAutoMovieRecoveryError,
} from "@automovie/interface";

import { closeRecoveryChartRefinement } from "./closeRecoveryChartRefinement";

/**
 * Divide each cell whose error is above the tolerance, worst first.
 *
 * A cell is halved along both axes. A division at the worst observation would
 * leave thin cells, whose few data let the surface swing beyond them. Every
 * division carries the ones its neighbours need to stay conforming, and is
 * dropped as a whole when they cannot be made. Cells named in `resting` stay as
 * they are, because their data determine no more controls.
 */
export function planRecoveryChartRefinement(
  input: IPlanInput,
): IPlanResult {
  const splits: IPlanSplit[] = [],
    requests: IPlanRequest[] = [],
    refusals: IAutoMovieRecoveryError.IAdmission[] = [],
    reasons: Map<string, IPlanReason> = new Map();
  let planned: IPlanLeaf[] = input.leaves;
  const marked: number[] = input.maximumMm
    .map((_: number, index: number): number => index)
    .filter((index: number): boolean => input.maximumMm[index]! > input.toleranceMm)
    .sort((a: number, b: number): number => input.maximumMm[b]! - input.maximumMm[a]! || a - b);
  for (const index of marked) {
    const original: IPlanLeaf = input.leaves[index]!;
    if (input.resting.has(original.id)) {
      reasons.set(original.id, "observations");
      continue;
    }
    const trial: IPlanTrial = halve(planned, original);
    if (trial.refusal !== null) {
      refusals.push(...trial.refusal);
      reasons.set(
        original.id,
        trial.refusal.some(
          ({ path }: IAutoMovieRecoveryError.IAdmission): boolean => path === "$input.maxLeaves",
        )
          ? "patches"
          : "precision",
      );
      continue;
    }
    if (trial.splits.length === 0) {
      // The cell is gone when the divisions of its neighbours halved it already.
      if (planned.some(({ id }: IPlanLeaf): boolean => id === original.id))
        reasons.set(original.id, "precision");
      continue;
    }
    planned = trial.leaves;
    splits.push(...trial.splits);
    requests.push({
      leaf: original.id,
      touched: trial.splits.map(({ leaf }: IPlanSplit): string => leaf),
    });
  }
  return { splits, requests, refusals, reasons };

  /** Halve the parts of one cell along both axes, or report what refused it. */
  function halve(leaves: IPlanLeaf[], original: IPlanLeaf): IPlanTrial {
    let current: IPlanLeaf[] = leaves;
    const additions: IPlanSplit[] = [];
    for (const axis of [0, 1] as const) {
      const from: number = original.bounds[2 * axis]!,
        to: number = original.bounds[2 * axis + 1]!,
        parameter: number = from + (to - from) / 2;
      const affected: IPlanLeaf[] = current.filter(
        ({ bounds }: IPlanLeaf): boolean =>
          bounds[0] >= original.bounds[0] &&
          bounds[1] <= original.bounds[1] &&
          bounds[2] >= original.bounds[2] &&
          bounds[3] <= original.bounds[3] &&
          parameter > bounds[2 * axis]! &&
          parameter < bounds[2 * axis + 1]!,
      );
      for (const leaf of affected) {
        // A neighbour's division may have replaced this part already.
        if (!current.some(({ id }: IPlanLeaf): boolean => id === leaf.id))
          continue;
        const closure: ReturnType<typeof closeRecoveryChartRefinement> =
          closeRecoveryChartRefinement({
            leaves: current,
            request: { leaf: leaf.id, axis, parameter },
            maxLeaves: input.maxPatches,
          });
        if (!closure.success)
          return { leaves, splits: [], refusal: closure.errors };
        current = closure.value.leaves;
        for (const split of closure.value.splits)
          additions.push({ leaf: split.leaf, axis: split.axis, parameter: split.parameter });
      }
    }
    return { leaves: current, splits: additions, refusal: null };
  }
}

type IPlanLeaf = IAutoMovieRecoveryChartCollar.IResult["leaves"][number];
type IPlanSplit = NonNullable<IAutoMovieRecoveryChartCollar.IInput["splits"]>[number];
type IPlanReason = IAutoMovieRecoveryChartLeafFit.IResultUnresolvedCell["reason"];

interface IPlanInput {
  leaves: IPlanLeaf[];
  /** Error of each cell that its free controls can change. */
  maximumMm: readonly number[];
  toleranceMm: number;
  maxPatches: number;
  resting: ReadonlySet<string>;
}

interface IPlanTrial {
  leaves: IPlanLeaf[];
  splits: IPlanSplit[];
  refusal: readonly IAutoMovieRecoveryError.IAdmission[] | null;
}

interface IPlanRequest {
  /** Cell above the tolerance that asked for a division. */
  leaf: string;
  /** Every cell divided for it, in order. */
  touched: string[];
}

interface IPlanResult {
  splits: IPlanSplit[];
  requests: IPlanRequest[];
  refusals: IAutoMovieRecoveryError.IAdmission[];
  /** Why a cell above the tolerance is not divided. */
  reasons: Map<string, IPlanReason>;
}
