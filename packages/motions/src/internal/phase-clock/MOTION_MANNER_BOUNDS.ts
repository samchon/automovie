/**
 * The greatest seeded offset of the tempo and of the extent at full
 * variation, as shares, for a novice and for an expert. The tempo's are two
 * standard deviations of the timing variability `HumanSkill.jitter` uses
 * (coefficients of variation 0.07 and 0.025); the extent's are provisional.
 */
export const MOTION_MANNER_BOUNDS: Readonly<
  Record<"tempo" | "extent", readonly [novice: number, elite: number]>
> = {
  tempo: [0.14, 0.05],
  extent: [0.2, 0.08],
};
