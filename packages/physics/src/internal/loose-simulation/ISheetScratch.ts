import type { ILooseStrained } from "./ILooseStrained";
import type { IMissScratch } from "./IMissScratch";

/** Substep-scoped reusable scratch buffers for {@link pullSheet}. */
export interface ISheetScratch {
  readonly strained: ILooseStrained;
  readonly points: number[];
  readonly all: {
    readonly rows: readonly number[];
    readonly ways: Float64Array;
    readonly misses: Float64Array;
  };
  readonly each: readonly {
    readonly rows: readonly number[];
    readonly ways: Float64Array;
    readonly misses: Float64Array;
  }[];
  readonly alike: Float64Array;

  /** That of `missMeshes`, by which the passes of matter alike in all directions end. */
  readonly miss?: IMissScratch;

  /** Reusable rollback buffers for multi-pass isotropic sheet projection. */
  backupPlaces?: Float64Array;
  backupForces?: Float64Array;
  backupPulls?: Float64Array;
}
