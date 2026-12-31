import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import type { IFinding } from "../findings/IFinding";
import { prepareOverlaps } from "./prepareOverlaps";

/**
 * Tell what overlaps where the loose parts of a request are laid, without moving anything.
 *
 * It is what a run of the request would tell at its first second.
 */
export function findOverlaps(
  given: AutoMoviePhysicsLooseSimulation.IProps,
): readonly IFinding[] {
  return prepareOverlaps(given)();
}
