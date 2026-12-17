import type { ICollisionMotionInstant } from "../inspection-identity/ICollisionMotionInstant";

/**
 * Whether every collected surface in an instant was snapshotted at collection
 * time (no live-pose skinned mesh or formation cycle), so the instant remains
 * valid after the scene moves to later frames.
 */
export function isSnapshottedInstant(
  instant: ICollisionMotionInstant,
): boolean {
  for (const layer of instant.layers.values()) {
    if (layer.collected.truncated || layer.collected.boundsDeferred)
      return false;
    for (const surface of layer.collected.surfaces.values())
      if (surface.snapshot !== true) return false;
  }
  return true;
}
