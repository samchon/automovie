import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";

/** Name a part in a finding. */
export function namePart(
  { body, link, loose }: AutoMoviePhysicsLooseSimulation.IPart,
): string {
  if (loose !== null) return `loose part ${loose} of body ${body}`;
  return link === null ? `body ${body}` : `link ${link} of body ${body}`;
}
