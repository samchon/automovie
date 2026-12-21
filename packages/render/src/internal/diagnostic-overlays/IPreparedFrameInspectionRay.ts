import type * as THREE from "three";

import type { IInspectionFrameRay } from "./IInspectionFrameRay";

/** Reusable per-camera world-ray reader over normalized device coordinates. */
export interface IPreparedFrameInspectionRay {
  /** Construct an independent world ray at NDC `(x, y)`, or null if singular. */
  ray(x: number, y: number): IInspectionFrameRay | null;
  /**
   * Populate and return a single reusable ray at NDC `(x, y)` for synchronous
   * consumers that do not retain ray references across iterations.
   */
  scratch(x: number, y: number): IInspectionFrameRay | null;
  /** View-axis depth of a world point from the settled camera eye. */
  depth(point: THREE.Vector3): number;
}
