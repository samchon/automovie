import type { IAutoMovieCompiledFormationLod } from "@automovie/interface";

/** Give each tier without a representation the one of the nearest tier, the finer of two. */
export function fillMissingTiers<Representation>(
  lod: readonly Pick<IAutoMovieCompiledFormationLod, "tier">[],
  tiers: Map<IAutoMovieCompiledFormationLod["tier"], Representation>,
): void {
  const drawn: readonly (readonly [number, Representation])[] = lod.flatMap(
    ({ tier }, index): (readonly [number, Representation])[] => {
      const own: Representation | undefined = tiers.get(tier);
      return own === undefined ? [] : [[index, own]];
    },
  );
  if (drawn.length === 0) return;
  for (const [index, { tier }] of lod.entries())
    if (!tiers.has(tier))
      tiers.set(tier, drawn.reduce((best, next) =>
        Math.abs(next[0] - index) < Math.abs(best[0] - index) ? next : best)[1]);
}
