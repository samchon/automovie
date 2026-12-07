import type {
  IAutoMovieMotionHumanPerformanceSoft,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { interpolateHumanSoftCoordinate } from "./interpolateHumanSoftCoordinate";
import { prepareHumanSoftTrajectorySample } from "./prepareHumanSoftTrajectorySample";
import { readSolvedHumanSoftProp } from "./readSolvedHumanSoftProp";

/** Bind an opening's material vertices to the prepared soft trajectory. */
export function prepareHumanSoftRim(
  state: IHumanPerformanceState,
  subject: string,
  name: string,
): (t: number) => IAutoMovieVector3[] {
  const solved: IAutoMovieMotionHumanPerformanceSoft.ISolved =
    readSolvedHumanSoftProp(state, subject);
  const rim: readonly number[] | undefined = solved.rims?.get(name);
  if (rim === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "rim",
      value: name,
      feasible: {
        kind: "alternatives",
        values: Array.from(solved.rims?.keys() ?? []),
      },
      reason: `the prop ${subject} has no prepared rim named ${name}`,
      fix: "name an opening on the indexed cloth",
    });
  return prepareHumanSoftTrajectorySample(
    solved,
    (a, b, share): IAutoMovieVector3[] =>
      rim.map((particle: number): IAutoMovieVector3 => {
        const index: number = particle * 3;
        return {
          x: interpolateHumanSoftCoordinate(a[index]!, b[index]!, share),
          y: interpolateHumanSoftCoordinate(a[index + 1]!, b[index + 1]!, share),
          z: interpolateHumanSoftCoordinate(a[index + 2]!, b[index + 2]!, share),
        };
      }),
  );
}
