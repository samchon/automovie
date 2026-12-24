/**
 * A straight cut through one cell of a mesh, from where it enters to where it leaves, or a face between two
 * tetrahedra.
 */
export interface ILooseCut {
  /** Where it enters. */
  readonly from: ILooseCut.ISpot;

  /** Where it leaves. The same spot in a cord, which parts at a point. */
  readonly to: ILooseCut.ISpot;

  /** The third corner of a face of a volume, whose corners are all points already. Absent for all others. */
  readonly also?: ILooseCut.IPoint;

  /** Second from which it is cut. */
  readonly second: number;

  /** Number of the statement. */
  readonly statement: number;
}
export namespace ILooseCut {
  /** A place in the mesh, or a point of it. */
  export type ISpot = IPlace | IPoint;

  /** A place that is no point of the mesh yet. */
  export interface IPlace {
    /** Number of a cell that holds it. */
    readonly cell: number;

    /** Where it is on the rest shape of the rig, metres. */
    readonly place: readonly number[];
  }

  /** A point of the mesh. */
  export interface IPoint {
    /** Its number. */
    readonly point: number;
  }
}
