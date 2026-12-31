import type { ILooseRoom } from "./ILooseRoom";

/** Which parts of sheets, volumes and cords may meet for a while. */
export interface ILooseWatch {
  /** Places of all points when they were searched. */
  readonly places: Float64Array;

  /** Metres that a point may go from there before something else may meet. */
  readonly slack: number;

  /** Number of a point and of a triangle that does not have it, one after the other. */
  readonly corners: Uint32Array;

  /** Numbers of two edges without a common point, one after the other. */
  readonly edges: Uint32Array;

  /** Lower bounds in metres after full thickness, one per corner or edge pair when reusable. */
  readonly cornerGaps?: Float64Array;
  readonly edgeGaps?: Float64Array;

  /** Strict distance rejections in search order, corners before edges. */
  readonly apart?: {
    readonly words: readonly number[];
    readonly way: number;
    readonly radii: Float64Array;
  };

  /** How far points were from the solids. */
  readonly room: ILooseRoom;
}
