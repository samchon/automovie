import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftTethers,
} from "@automovie/interface";

import { SOFT_BODY_NEIGHBOURS } from "../soft-body-lattice/SOFT_BODY_NEIGHBOURS";
import { softBodyNeighbourOf } from "../soft-body-lattice/softBodyNeighbourOf";
import { softBodyParticleDistance } from "../soft-body-lattice/softBodyParticleDistance";
import type { ISoftBodyTetherState } from "./ISoftBodyTetherState";
import type { ISoftTetherEdge } from "./ISoftTetherEdge";
import { shortestSoftTethers } from "./shortestSoftTethers";

/**
 * Prepare a domain's tethers, read by the particles a step holds. Each free
 * particle is tethered to its geodesically nearest held particle, with the
 * tether's length from the domain's rest coordinates: each particle's root (-1
 * for none, and for every held particle) and its maximum distance from the
 * root, metres.
 *
 * Ported whole from Jolt Physics (MIT), `SoftBodySharedSettings.cpp`:
 * `CalculateClosestKinematic` (Dijkstra from every kinematic vertex along the
 * edge constraints) and the LRA creation in `CreateConstraints`. As in Jolt,
 * the root is the geodesically nearest held particle for both distance kinds;
 * `euclidean` then measures the straight rest distance to that root and
 * `geodesic` the path length. The edges walked are the lattice's structural and
 * shear rest edges, the surface edges Jolt's edge constraints hold; second
 * neighbours are bending, not surface. The heap pops by distance, then by
 * particle index, and a particle takes a new root only for a strictly shorter
 * path, so equal paths resolve the same way on every run. A particle no held
 * particle reaches keeps root -1 and is not tethered.
 */
export function prepareSoftBodyTethers(
  domain: IAutoMovieSoftBodyDomain,
  tethers: IAutoMovieSoftTethers,
): (
  inverseMass: Float64Array<ArrayBufferLike>,
) => ISoftBodyTetherState {
  const columns: number = domain.lattice.columns;
  const rows: number = domain.lattice.rows;
  const count: number = columns * rows;
  // Each particle's surface edges.
  const edges: ISoftTetherEdge[][] = [];
  for (let particle: number = 0; particle < count; ++particle) {
    const column: number = particle % columns;
    const row: number = (particle - column) / columns;
    const around: ISoftTetherEdge[] = [];
    for (
      let at: number = 0;
      at < SOFT_BODY_NEIGHBOURS.length;
      ++at
    ) {
      if (SOFT_BODY_NEIGHBOURS[at][2] === 2) continue;
      const other: number = softBodyNeighbourOf(columns, rows, column, row, at);
      if (other < 0) continue;
      around.push({
        other,
        rest: softBodyParticleDistance(domain.rest, particle, other),
      });
    }
    edges.push(around);
  }
  return (
    inverseMass: Float64Array<ArrayBufferLike>,
  ): ISoftBodyTetherState => {
    const { root, distance } = shortestSoftTethers(
      edges,
      (i) => inverseMass[i] === 0,
    );
    const length: Float64Array<ArrayBuffer> = new Float64Array(count);
    for (let particle: number = 0; particle < count; ++particle) {
      if (inverseMass[particle] === 0 || root[particle] < 0) {
        root[particle] = -1;
        continue;
      }
      length[particle] =
        tethers.stretch *
        (tethers.distance === "geodesic"
          ? distance[particle]
          : softBodyParticleDistance(
              domain.rest,
              root[particle],
              particle,
            ));
    }
    return { root, length };
  };
}
