import type { IAutoMovieSeededChainFit } from "@automovie/interface";

import type { prepareProjectHumanLimb } from "../../arm-pose-planning/prepareProjectHumanLimb";
import { same } from "../../arm-trajectory/clearance/human-arm-seed/same";

/**
 * Project a batch of prepared keys. A hold repeats the preceding problem,
 * and a return often repeats the entry. Preserve both timestamps and their
 * separate admission, contact and continuation checks. Only the geometric
 * projection of identical inputs can be shared.
 *
 * The keys belong to a single preparation. Keep two results regardless of
 * the number of stations and retain neither in the playback curve.
 */
export function prepareKeyProjection(
  project: ReturnType<typeof prepareProjectHumanLimb>,
): ReturnType<typeof prepareProjectHumanLimb> {
  type Input = Parameters<typeof project>;
  interface IProjection {
    input: Input;
    fit: IAutoMovieSeededChainFit;
  }
  let opening: IProjection | undefined;
  let preceding: IProjection | undefined;
  return (...input: Input): IAutoMovieSeededChainFit => {
    const [, goal, , rival, near] = input;
    // Continuations choose a new pole. A family can depend on a mutable
    // choice owned by another arm. Neither is a fixed endpoint.
    if (near !== undefined || rival !== undefined || goal.family !== undefined)
      return project(...input);
    function matches(prior: IProjection): boolean {
      const { point }: typeof goal = prior.input[1];
      return point.x === goal.point.x && point.y === goal.point.y &&
        point.z === goal.point.z && same(goal, prior.input[1]) &&
        same(input[2], prior.input[2]) && same(input[0], prior.input[0]);
    }
    if (preceding !== undefined && matches(preceding)) return preceding.fit;
    if (opening !== undefined && preceding !== opening && matches(opening)) {
      preceding = opening;
      return opening.fit;
    }
    const fit: IAutoMovieSeededChainFit = project(...input);
    preceding = { input, fit };
    opening ??= preceding;
    return fit;
  };
}
