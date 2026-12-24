import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/** Read the flat length of each edge of a cloth by its two particles. */
export function measureGarmentEdges(
  { flat, indices, particles, masses }: IAutoMovieGarmentTopology,
): (a: number, b: number) => number {
  const lengths: Map<number, number> = new Map();
  const key = (a: number, b: number): number => Math.min(a, b) * masses.length +
    Math.max(a, b);
  for (let i: number = 0; i < indices.length; ++i) {
    const a: number = indices[i]!;
    const b: number = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    lengths.set(
      key(particles[a]!, particles[b]!),
      Math.hypot(flat[a]!.x - flat[b]!.x, flat[a]!.y - flat[b]!.y),
    );
  }
  return (a, b): number => lengths.get(key(a, b))!;
}
