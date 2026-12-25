import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/**
 * Whether a group of a statement names a link or a loose part of a body, with all solids that are meant
 * of it. Without `solids` these are all that it has.
 */
export function namesPart(
  group: readonly AutoMoviePhysicsLooseSimulation.IPart[],
  { body, link, loose, solids }: AutoMoviePhysicsLooseSimulation.IPart,
): boolean {
  return group.some((one) => one.body === body
    && ((one.link === null && one.loose === null) || (one.link === link && one.loose === loose))
    && (one.solids === undefined || (solids !== undefined && solids.every((
      solid,
    ) => one.solids!.includes(solid)))));
}
