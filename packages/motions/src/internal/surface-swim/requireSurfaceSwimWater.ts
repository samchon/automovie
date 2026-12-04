import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Read the declared world water plane before admitting a base swim. */
export function requireSurfaceSwimWater(water: number | undefined): number {
  if (water === undefined || !Number.isFinite(water))
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "water",
      value: water,
      reason: "the swim has no declared water surface",
      fix: "give the water's height in world metres",
    });
  return water;
}
