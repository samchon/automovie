import type { IFlowEllipsoid } from "./IFlowEllipsoid";

/** One solid of a link as a fluid meets it, in the axes of the link. */
export interface IFlowSolid {
  /** Number of the link. */
  readonly link: number;

  /** Middle of its extents, metres. */
  readonly middle: readonly [number, number, number];

  /** Its own axes as the columns of a rotation, row by row. */
  readonly axes: Float64Array;

  /** Half extents along its own axes, metres. */
  readonly half: readonly [number, number, number];

  /** Greatest distance of a point from the middle, metres. */
  readonly reach: number;

  /** Cubic metres, 0 for a surface that bounds none. */
  readonly volume: number;

  /** Middle of the volume, metres. */
  readonly centre: readonly [number, number, number];

  /** Closed triangles with this volume, nine numbers each, or `null` for a sphere. */
  readonly mesh: Float64Array | null;

  /** Faces that meet the stream by their angle: corners, normal and area, 13 numbers each. */
  readonly faces: Float64Array;

  /** Push on each face that meets the stream squarely, as its form tells it. One number each. */
  readonly squares: Float64Array;

  /** Share of the push that one side of a face takes: half for a closed solid. */
  readonly side: number;

  /** Its round part along an axis, or `null`. */
  readonly rod: {
    readonly way: readonly [number, number, number];
    readonly half: number;
    readonly radius: number;
  } | null;

  /** Its round ends, or the sphere itself, each with its share of a whole sphere. */
  readonly rounds: readonly {
    readonly place: readonly [number, number, number];
    readonly radius: number;
    readonly share: number;
  }[];

  /** What stands for it in slow flow and for the fluid that moves along. */
  readonly ellipsoid: IFlowEllipsoid;

  /** Error of the published coefficients for its shape, as a share of the push. */
  readonly doubt: number;
}
