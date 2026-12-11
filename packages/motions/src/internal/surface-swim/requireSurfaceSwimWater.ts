import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";

/** Read the declared world water plane before admitting a base swim. */
export function requireSurfaceSwimWater(water: number | undefined): number {
  if (water === undefined)
    throw createHumanMotionAbort({
      kind: "base",
      axis: "water",
      value: water,
      reason: "the swim has no declared water surface",
      fix: "give the water's height in world metres",
    });
  return water;
}
