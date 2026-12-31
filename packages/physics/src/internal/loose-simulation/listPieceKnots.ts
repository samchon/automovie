import { listFrameRuns } from "../influence/listFrameRuns";
import type { ILooseCase } from "./ILooseCase";
import { mergeSeconds } from "./mergeSeconds";

/**
 * List all knots of what leads and of the laws between two seconds, once each and in order. Between two of
 * them every curve is one cubic.
 *
 * @param cuts Further seconds at which the caller has to cut, ascending. They are merged in.
 */
export function listPieceKnots(
  { movers, shifts, laws }: Pick<ILooseCase, "movers" | "shifts" | "laws">,
  start: number,
  end: number,
  cuts: readonly number[] = [],
): readonly number[] {
  const runs: ArrayLike<number>[] = [
    ...[...movers, ...shifts].map(({ move }) => move),
    ...laws.flatMap(({ law }) =>
      law.type === "fluid"
        ? [law.size, law.surface, law.level ?? null]
        : [law.size, law.in]),
  ].flatMap((source) => listFrameRuns(source, start, end));
  if (cuts.length > 0) runs.push(cuts);
  return mergeSeconds(runs, start, end);
}
