import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMoviePhysicsLooseSimulation } from "../../services/AutoMoviePhysicsLooseSimulation";
import { upperProduct } from "../clearance/upperProduct";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseMeet } from "./ILooseMeet";

type IPart = AutoMoviePhysicsLooseSimulation.IPart;

/**
 * Bound the net impulse on each ordered pair of parts in newton seconds.
 *
 * Every eligible rigid is a free root. Its momentum constrains the sum
 * over all its solids only if every reaction belongs to that same event
 * pair. Separate links on either body can carry opposing impulses.
 */
export function boundPairReaction(
  { solids, rigids, work }: ILooseCase,
  meets: readonly ILooseMeet[],
  scale: number,
): (a: IPart, b: IPart) => number {
  function same(part: IPart, other: IPart): boolean {
    return part.body === other.body && part.link === other.link && part.loose === other.loose;
  }
  function matches(meet: ILooseMeet, a: IPart, b: IPart): boolean {
    return same(solids[meet.a].part, a) && same(solids[meet.b].part, b);
  }
  let paths: Map<number, ILooseMeet | null> | undefined;
  function indexPaths(): Map<number, ILooseMeet | null> {
    const byBody = new Map<number, ILooseMeet | null>();
    function record(index: number, meet: ILooseMeet): void {
      const body = rigids[index].body;
      const previous = byBody.get(body);
      if (previous === undefined) byBody.set(body, meet);
      else if (previous && !matches(previous, solids[meet.a].part, solids[meet.b].part))
        byBody.set(body, null);
    }
    for (const meet of meets) {
      work?.debit("operations");
      const left = solids[meet.a], right = solids[meet.b];
      record(left.rigid, meet);
      if (right.rigid >= 0) record(right.rigid, meet);
    }
    return byBody;
  }
  return (a, b) => {
    if (meets.length > 1) paths ??= indexPaths();
    const left = paths ? paths.get(a.body) : meets[0];
    const right = paths ? paths.get(b.body) : meets[0];
    const i = left && matches(left, a, b) ? solids[left.a].rigid : -1;
    const j = right && matches(right, a, b) ? solids[right.b].rigid : -1;
    const mass = Math.min(i < 0 ? Infinity : rigids[i].mass, j < 0 ? Infinity : rigids[j].mass);
    if (mass === Infinity) return Infinity;
    return upperProduct(scale, AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(mass), true));
  };
}
