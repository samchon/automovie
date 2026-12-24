import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/** Whether a group of a statement names a link or a loose part of a body. */
export function namesPart(
  group: readonly AutoMoviePhysicsLooseSimulation.IPart[],
  { body, link, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): boolean {
  return group.some((one) => one.body === body
    && ((one.link === null && one.loose === null) || (one.link === link && one.loose === loose)));
}
