import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/** Take the pieces of a cloth whose particles are kept, as a cloth of their own. */
export function pickClothIslands(topology: IAutoMovieGarmentTopology, kept: (particle: number) => boolean): {
  topology: IAutoMovieGarmentTopology;
  /** The whole cloth's particle for each one of the pieces. */
  particles: readonly number[];
} {
  const particles: number[] = topology.masses.flatMap((_, particle) =>
    kept(particle) ? [particle] : [],
  );
  if (particles.length === topology.masses.length)
    return { topology, particles };
  const slots: Map<number, number> = new Map(
    particles.map((particle, slot) => [particle, slot]),
  );
  const draws: number[] = topology.particles.flatMap((particle, draw) =>
    slots.has(particle) ? [draw] : [],
  );
  const rows: Map<number, number> = new Map(
    draws.map((draw, row) => [draw, row]),
  );
  const row = (draw: number): number => rows.get(draw)!;
  return {
    particles,
    topology: {
      flat: draws.map((draw) => topology.flat[draw]!),
      panels: draws.map((draw) => topology.panels[draw]!),
      ...(topology.plies && { plies: draws.map((draw) => topology.plies![draw]!) }),
      particles: draws.map((draw) => slots.get(topology.particles[draw]!)!),
      masses: particles.map((particle) => topology.masses[particle]!),
      indices: topology.indices.filter((draw) => rows.has(draw)).map(row),
      seams: [], rims: [],
      folds: topology.folds?.map((fold) => ({
        ...fold, edges: fold.edges.filter(([a]) => rows.has(a)).map((
          [a, b],
        ): [number, number] => [row(a), row(b)]),
      })),
      overlays: topology.overlays?.map((overlay) => ({
        ...overlay, above: overlay.above.filter((draw) => rows.has(draw)).map(row),
        below: overlay.below.filter((draw) => rows.has(draw)).map(row),
      })),
      closures: topology.closures?.filter(({ left, right }) => rows.has(left) && rows.has(right))
        .map((closure) => ({ ...closure, left: row(closure.left), right: row(closure.right) })),
    },
  };
}
