import * as THREE from "three";

import type { IPosedSurface } from "./IPosedSurface";
import { POSED_WINDING } from "./POSED_WINDING";

/**
 * Read the integer winding of a certified posed cycle.
 *
 * @param surface The admitted world surface.
 * @param point The search point in world metres.
 * @returns The degree, or undefined for an unprepared or ambiguous query.
 */
export function readCollisionRayWinding(
  surface: IPosedSurface,
  point: THREE.Vector3,
): number | undefined {
  return surface[POSED_WINDING]?.()?.(point);
}
