import { AutoMovieEngineGeometry } from "@automovie/engine";
import type {
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshPiece,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Bind selected boundary cycles to stable material indices before playback. */
export function prepareHumanPerformanceSoftRims(
  domain: IAutoMovieMotionHumanProp.ISoftDomain,
): ReadonlyMap<string, readonly number[]> | undefined {
  if ("lattice" in domain || domain.rims === undefined) return undefined;
  const named: [string, number][] = Object.entries(domain.rims);
  if (named.length === 0) return undefined;
  const markers: ReadonlySet<number> = new Set(
    named.map(([, particle]): number => particle),
  );
  const vertices: number[] = domain.mass.map((_, particle): number => particle);
  const pieces: IAutoMovieMeshPiece[] = AutoMovieEngineGeometry.measureMeshPieces(
    {
      positions: domain.rest,
      indices: domain.indices,
      normals: null,
      uvs: null,
      skin: null,
      physicalVertices: {
        sources: vertices.map(
          (id): IAutoMovieMeshPhysicalSource => ({
            domain: domain.id,
            id,
          }),
        ),
        vertices,
      },
    },
    true,
  );
  const selected: Map<number, readonly number[] | null> = new Map();
  for (const piece of pieces)
    for (const cycle of piece.boundaryCycles ?? [])
      for (const [offset, particle] of cycle.entries()) {
        if (!markers.has(particle)) continue;
        selected.set(
          particle,
          selected.has(particle)
            ? null
            : cycle.map(
                (_, index): number => cycle[(offset + index) % cycle.length]!,
              ),
        );
      }
  const rims: Map<string, readonly number[]> = new Map();
  for (const [name, particle] of named) {
    const rim: readonly number[] | undefined | null = selected.get(particle);
    if (rim === undefined || rim === null)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: `soft.rims.${name}`,
        value: particle,
        reason: `the material marker on ${domain.id} must belong to one directed boundary cycle`,
        fix: "name a physical particle on the desired opening's boundary",
      });
    rims.set(name, rim);
  }
  return rims;
}
