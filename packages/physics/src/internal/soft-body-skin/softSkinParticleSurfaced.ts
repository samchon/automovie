import type { IAutoMovieSoftBodyDomain } from "@automovie/interface";

/**
 * Whether some lattice triangle around a particle has all three of its
 * particles skinned, in the triangulation `softBodySkinTargets` reads.
 */
export function softSkinParticleSurfaced(
  domain: IAutoMovieSoftBodyDomain,
  skinned: Uint8Array,
  particle: number,
): boolean {
  if (skinned[particle] !== 1) return false;
  const columns: number = domain.lattice.columns;
  const rows: number = domain.lattice.rows;
  if (
    !Number.isInteger(columns) ||
    columns < 1 ||
    !Number.isInteger(rows) ||
    rows < 1
  )
    return false;
  const column: number = particle % columns;
  const row: number = (particle - column) / columns;
  for (let r: number = row - 1; r <= row; ++r)
    for (let c: number = column - 1; c <= column; ++c) {
      if (r < 0 || c < 0 || r + 1 >= rows || c + 1 >= columns) continue;
      const p: number = r * columns + c;
      for (const [a, b, d] of [
        [p, p + 1, p + columns + 1],
        [p, p + columns + 1, p + columns],
      ] as const)
        if (
          (a === particle || b === particle || d === particle) &&
          skinned[a] === 1 &&
          skinned[b] === 1 &&
          skinned[d] === 1
        )
          return true;
    }
  return false;
}
