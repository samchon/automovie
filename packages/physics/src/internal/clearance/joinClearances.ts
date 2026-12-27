import type { AutoMoviePhysicsClearancePreparing } from "../../services/AutoMoviePhysicsClearancePreparing";

/** Put prepared links behind each other. Only their carriers get other numbers. */
export function joinClearances(
  parts: readonly AutoMoviePhysicsClearancePreparing.IPrepared[],
): AutoMoviePhysicsClearancePreparing.IPrepared {
  if (parts.length === 1) return parts[0]!;
  const links: AutoMoviePhysicsClearancePreparing.ILink[] = [];
  const balls: Float64Array = new Float64Array(
    4 * parts.reduce((sum, part) => sum + part.links.length, 0),
  );
  for (const part of parts) {
    const begin: number = links.length;
    balls.set(part.balls, 4 * begin);
    for (const link of part.links)
      links.push(link.parent < 0 ? link : { ...link, parent: begin + link.parent });
  }
  return {
    links,
    faults: parts.flatMap(({ faults }) => faults),
    balls,
    trees: parts.flatMap(({ trees }) => trees),
    cores: parts.flatMap(({ cores }) => cores),
  };
}
