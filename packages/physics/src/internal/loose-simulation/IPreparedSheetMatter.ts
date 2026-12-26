import type { ILooseThreadMatter } from "./ILooseThreadMatter";
import type { IPreparedSheetBend } from "./IPreparedSheetBend";

/**
 * Prepared immutable per-shape thread stiffness/retardation coefficients,
 * single-cell membership bitmask, and sweep-scoped thread-matter views.
 */
export interface IPreparedSheetMatter {
  /** Fold indices per triangle of this rest shape. An unbent sheet needs none. */
  readonly bends: readonly (IPreparedSheetBend | null)[] | null;

  /** How the three strains of each triangle give way for its forces, or `null` where they do not depend on each other. */
  readonly gives: readonly (Float64Array | null)[];

  /** Bitmask per triangle cell: bit 1 = in `shape.single[0]`, bit 2 = in `shape.single[1]`. */
  readonly singleMask: Uint8Array;
  /** Prepared per-thread coefficients (`null` for all-isotropic threads). */
  readonly threads: readonly (IPreparedSheetMatter.IThread | null)[];
  /** Per-thread `ILooseThreadMatter` views sharing immutable `gives`/`retardations` and sweep-updated `wear`. */
  readonly matters: readonly (ILooseThreadMatter | null)[];
}
export namespace IPreparedSheetMatter {
  /** Immutable thread stiffness/retardation/area totals paired with a reusable sweep-scoped wear buffer. */
  export interface IThread {
    readonly gives: Float64Array;
    readonly retardations: Float64Array;
    /** Sum of orthotropic adjacent triangle areas per thread edge. */
    readonly wholes: Float64Array;
    /** Reusable wear buffer recomputed once per sweep before plastic updates. */
    readonly wear: Float64Array;
  }
}
