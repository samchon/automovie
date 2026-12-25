import type { IMaterialSlot } from "./IMaterialSlot";

/** Triangle indices partitioned into material groups for a multi-part loose surface. */
export interface IMaterialGrouping {
  /** Reordered triangle indices, grouped contiguously by material slot. */
  readonly triangles: readonly number[];

  /** Contiguous index ranges for `BufferGeometry.addGroup`. Empty for a single material. */
  readonly groups: readonly {
    readonly start: number;
    readonly count: number;
    readonly materialIndex: number;
  }[];

  /** Used material slots in group order. */
  readonly slots: readonly IMaterialSlot[];
}
