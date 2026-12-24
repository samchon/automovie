import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieGarmentControl,
  IAutoMovieMotionIndexedCloth,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieVector3,
} from "@automovie/interface";

import { blendGarmentPlaces } from "./blendGarmentPlaces";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/**
 * Give the coarser mesh of a garment the place, the holds and the boundaries of the
 * garment.
 *
 * A coarse particle is held where every particle of the garment around its place is, by
 * the same bone and at the mean of their holds. A hold is the held particles that one
 * owner has side by side, and its border falls between the coarse particles as every
 * border does. A hold that lies between them as a whole, such as one on a single
 * particle, has nothing to hold it, and `lost` names its particles.
 */
export function prepareGarmentControl(
  domain: IAutoMovieMotionIndexedCloth,
  boundaries: readonly IAutoMovieSoftBodyBoundarySample[],
  control: IAutoMovieGarmentControl,
): {
  domain: IAutoMovieMotionIndexedCloth;
  boundaries: IAutoMovieSoftBodyBoundarySample[];
  /** Particles of the garment's holds that no held particle of the coarser mesh carries. */
  lost: number[];
} {
  const { topology, taken, shown } = control;
  const held: Map<number, IAutoMovieSoftAnchor> = new Map(
    domain.anchors.map((anchor) => [anchor.particle, anchor]),
  );
  const anchors: IAutoMovieSoftAnchor[] = [];
  for (const [particle, { particles, weights }] of taken.entries()) {
    const rows: (IAutoMovieSoftAnchor | undefined)[] = particles.map((one) =>
      held.get(one),
    );
    const first: IAutoMovieSoftAnchor | undefined = rows[weights.indexOf(
      Math.max(...weights),
    )];
    if (!first || rows.some((row) => !row || owner(row) !== owner(first)))
      continue;
    const mean = (
      read: (row: IAutoMovieSoftAnchor) => IAutoMovieVector3,
    ): IAutoMovieVector3 =>
      rows.reduce(
        (sum, row, k) => V.addScaled(sum, read(row!), weights[k]!),
        ZERO,
      );
    const { binding } = first;
    anchors.push({
      id: String(particle), particle,
      position: first.position && mean((row) => row.position!),
      ...(binding && { binding: binding.kind === "actor-bone"
        ? { ...binding, offset: mean((row) => (row.binding as typeof binding).offset) } : binding }),
    });
  }
  const pinned: ReadonlySet<number> = new Set(
    anchors.map(({ particle }) => particle),
  );
  const carried = (particle: number): boolean => shown[particle]!.particles.some(
    (one) => pinned.has(one),
  );
  const beside: Map<number, Set<number>> = new Map();
  for (const [i, a] of domain.indices.entries()) {
    const b: number = domain.indices[i % 3 === 2 ? i - 2 : i + 1]!;
    const [from, to] = [held.get(a), held.get(b)];
    if (!from || !to || owner(from) !== owner(to)) continue;
    beside.set(a, (beside.get(a) ?? new Set()).add(b));
    beside.set(b, (beside.get(b) ?? new Set()).add(a));
  }
  const lost: number[] = [];
  const seen: Set<number> = new Set();
  for (const particle of held.keys()) {
    if (seen.has(particle)) continue;
    const hold: number[] = [particle];
    seen.add(particle);
    for (const one of hold)
      for (const next of beside.get(one) ?? [])
        if (!seen.has(next)) {
          seen.add(next);
          hold.push(next);
        }
    if (!hold.some(carried)) lost.push(...hold);
  }
  return {
    lost,
    domain: {
      type: domain.type,
      version: domain.version,
      id: domain.id,
      units: domain.units,
      rest: Array.from(blendGarmentPlaces(taken, domain.rest)),
      mass: [...topology.masses],
      indices: topology.indices.map((vertex) => topology.particles[vertex]!),
      solver: domain.solver,
      anchors,
      states: [],
      wind: null,
      colliders: domain.colliders,
      selfCollision: domain.selfCollision,
      ...(domain.contact && { contact: domain.contact }),
    },
    boundaries: boundaries.map((sample) => {
      const places: Map<number, IAutoMovieVector3> = new Map(
        sample.anchors.map(({ particle, position }) => [particle, position]),
      );
      return {
        ...sample,
        anchors: anchors.flatMap(({ particle }) => {
          const { particles, weights } = taken[particle]!;
          if (!particles.every((one) => places.has(one))) return [];
          return [
            {
              particle,
              position: particles.reduce(
                (sum, one, k) => V.addScaled(sum, places.get(one)!, weights[k]!),
                ZERO,
              ),
            },
          ];
        }),
      };
    }),
  };
}

/** What holds a particle, without the place at which it does. */
function owner({ binding, position }: IAutoMovieSoftAnchor): string {
  if (!binding) return position ? "place" : "rest";
  switch (binding.kind) {
    case "actor-bone":
      return `bone ${binding.actor} ${binding.bone}`;
    case "site":
      return `site ${binding.prop} ${binding.site}`;
    case "node":
      return `node ${binding.node}`;
  }
}
