import type { ILooseMesh } from "./ILooseMesh";
import type { IMeshChange } from "./IMeshChange";

/** A mesh while cuts are laid into it. Its lists grow with every new point. */
export interface IMeshDivision {
  /** Points of a cell: two of a cord, three of a sheet, four of a volume. */
  readonly width: number;

  /** Rest place of each point, three numbers each. */
  readonly places: readonly number[];

  /** Points of each cell. */
  readonly cells: readonly (readonly number[])[];

  /** Cell of the mesh before from which each cell comes. */
  readonly from: readonly number[];

  /** What is laid in so far. */
  readonly sides: readonly ILooseMesh.ISide[];

  /**
   * How many origins a new point between two would have, in the mesh before or among the points of the rig,
   * whichever are more. With more than three it cannot lie exactly between them.
   */
  readonly countOrigins: (a: number, b: number) => number;

  /**
   * Put a point on the line between two points, which divides every cell and every side there.
   *
   * @param share Where it lies on the way from `a` to `b`.
   * @returns The point.
   */
  readonly splitLine: (a: number, b: number, share: number) => number;

  /**
   * Put a point into a triangle, which divides it in three.
   *
   * @returns The point.
   */
  readonly insert: (cell: number, weights: readonly number[]) => number;

  /** Lay a side in. */
  readonly lay: (side: ILooseMesh.ISide) => void;

  /** Cells descended from an original parent cell, in cell-index order. */
  readonly cellsOfParent?: (parent: number) => readonly number[];

  /** Whether any current cell contains all of the given corner indices. */
  readonly hasCellWith?: (corners: readonly number[]) => boolean;

  /** Read the mesh as it is now. */
  readonly finish: () => IMeshChange;
}
