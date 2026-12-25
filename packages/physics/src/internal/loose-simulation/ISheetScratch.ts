import type { ILooseStrained } from "./ILooseStrained";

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
}
