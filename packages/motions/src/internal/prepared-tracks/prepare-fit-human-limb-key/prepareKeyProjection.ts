import type { IAutoMovieSeededChainFit } from "@automovie/interface";

import type { prepareProjectHumanLimb } from "../../arm-pose-planning/prepareProjectHumanLimb";
import { same } from "../../arm-trajectory/clearance/human-arm-seed/same";

/**
 * Project a batch of prepared keys. A hold repeats the preceding problem,
 * and a return often repeats the entry. Preserve both timestamps and their
 * separate admission, contact and continuation checks. Only the geometric
 * projection of identical inputs can be shared.
 *
 * The immutable keys belong to one preparation. Retain the opening and
 * the latest distinct problem. Returning to the opening must leave the
 * other endpoint available for the next swing. Retain no trial workspace.
 */
export function prepareKeyProjection(
  project: ReturnType<typeof prepareProjectHumanLimb>,
): ReturnType<typeof prepareProjectHumanLimb> {
  type Input = Parameters<typeof project>;
  interface IProjection {
    pose: Input[0];
    goal: Input[1];
    placed: Input[2];
    fit: IAutoMovieSeededChainFit;
  }
  let opening: IProjection | undefined;
  let other: IProjection | undefined;
  return (...input: Input): IAutoMovieSeededChainFit => {
    const [pose, goal, placed, rival, near]: Input = input;
    // Continuations choose a new pole. A family can depend on a mutable
    // choice owned by another arm. Neither is a fixed endpoint.
    if (near !== undefined || rival !== undefined || goal.family !== undefined)
      return project(...input);
    function matches(prior: IProjection): boolean {
      const { point }: typeof goal = prior.goal;
      return point.x === goal.point.x && point.y === goal.point.y &&
        point.z === goal.point.z && same(goal, prior.goal) &&
        same(placed, prior.placed) && same(pose, prior.pose);
    }
    if (other !== undefined && matches(other)) return other.fit;
    if (opening !== undefined && matches(opening)) return opening.fit;
    const fit: IAutoMovieSeededChainFit = project(...input);
    const projection: IProjection = { pose, goal, placed, fit };
    if (opening === undefined) opening = projection;
    else other = projection;
    return fit;
  };
}
