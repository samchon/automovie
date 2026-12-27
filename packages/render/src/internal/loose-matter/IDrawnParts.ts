import type { ICollisionTriangleSurface } from "../collision-inspection/ICollisionTriangleSurface";
import type { buildTriangleHierarchy } from "../collision-inspection/buildTriangleHierarchy";
import type { IMaterialSlot } from "./IMaterialSlot";

/**
 * The combined rest geometry, spatial hierarchy, painted attributes and material slots of
 * the model meshes that a loose part stands for.
 */
export interface IDrawnParts {
  /** Combined triangles of all shown meshes in the body frame at rest. */
  readonly surface: ICollisionTriangleSurface;

  /** Bounding hierarchy over {@link surface}, or `null` when no triangle exists. */
  readonly hierarchy: ReturnType<typeof buildTriangleHierarchy> | null;

  /** Distinct material slots across the shown meshes, in order of first appearance. */
  readonly slots: readonly IMaterialSlot[];

  /** Index into {@link slots} for each triangle in {@link surface}. */
  readonly triangleSlots: Uint32Array;

  /** Painted attribute names (`uv*`, `color`) and their component counts. */
  readonly sizes: ReadonlyMap<string, number>;

  /** Read one component of a painted attribute at a combined vertex index. */
  readonly readAttribute: (
    name: string,
    vertex: number,
    part: number,
  ) => number;
}
