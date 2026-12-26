import type { ISheetAttribute } from "./ISheetAttribute";

/** The paint of each triangle corner and the thickness of each face of a sheet. */
export interface ISheetPattern {
  readonly cells: Uint32Array;
  readonly attributes: readonly ISheetAttribute[];
  /** Metres per face, absent for a uniform sheet. */
  readonly thickness: Float64Array | undefined;
}
