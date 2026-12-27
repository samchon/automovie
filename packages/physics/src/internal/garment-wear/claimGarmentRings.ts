import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IGarmentRing } from "./IGarmentRing";

/**
 * Share the surface of a wearer among the parts that a garment goes round.
 *
 * A point belongs to the part whose line is nearest, each distance taken as a share of the part's
 * mean radius. A part that the garment does not name goes with the named one that it carries on at an end.
 * A part that joins another one at its side belongs to nothing here. What two named parts both carry
 * on into, as branches do into their stem, is shared by nearness.
 *
 * @param rings Every part that the wearer states.
 * @param names The parts that the garment goes round.
 */
export function claimGarmentRings(
  rings: ReadonlyMap<string, IGarmentRing>,
  names: readonly string[],
): {
  /** The place in `names` of the part that a point belongs to, or -1. */
  readonly ownerOf: (point: IAutoMovieVector3) => number;

  /** For each name the others that share a part with it. */
  readonly beside: readonly (readonly number[])[];
} {
  const all: readonly [string, IGarmentRing][] = [...rings];
  const named: ReadonlyMap<string, number> = new Map(
    names.map((name, i) => [name, i]),
  );
  /** For each part of the wearer the named ones that go on into it. */
  const claims: number[][] = all.map(([name]) =>
    named.has(name) ? [named.get(name)!] : [],
  );
  for (const [i, name] of names.entries()) {
    const reached: Set<number> = new Set([
      all.findIndex(([other]) => other === name),
    ]);
    for (const from of reached)
      for (const [to, [other, ring]] of all.entries())
        if (
          !reached.has(to) &&
          !named.has(other) &&
          goesOn(all[from]![1], ring)
        ) {
          reached.add(to);
          claims[to]!.push(i);
        }
  }
  return {
    ownerOf: (point) => {
      let nearest: number = -1;
      let least: number = Infinity;
      for (const [i, [, ring]] of all.entries()) {
        const share: number = ring.nearest(point, false).distance / ring.radius;
        if (share < least) [nearest, least] = [i, share];
      }
      const claimed: readonly number[] = claims[nearest]!;
      if (claimed.length < 2) return claimed[0] ?? -1;
      let owner: number = -1;
      let closest: number = Infinity;
      for (const i of claimed) {
        const ring: IGarmentRing = rings.get(names[i]!)!;
        const share: number = ring.nearest(point, true).distance / ring.radius;
        if (share < closest) [owner, closest] = [i, share];
      }
      return owner;
    },
    beside: names.map((_, i) => [
      ...new Set(claims.filter((claimed) => claimed.includes(i)).flat().filter((
        other,
      ) => other !== i)),
    ]),
  };
}

/** Whether one part carries on the other: they meet, and where they meet both end. */
function goesOn(a: IGarmentRing, b: IGarmentRing): boolean {
  const slack: number = Math.min(a.radius, b.radius);
  let least: number = Infinity;
  let ends: boolean = false;
  for (const [from, to] of [[a, b], [b, a]] as const)
    for (const point of from.line) {
      const { distance, inside } = to.nearest(point, false);
      if (distance >= least) continue;
      least = distance;
      ends = inside <= slack && from.nearest(point, false).inside <= slack;
    }
  return ends && least <= a.radius + b.radius;
}
