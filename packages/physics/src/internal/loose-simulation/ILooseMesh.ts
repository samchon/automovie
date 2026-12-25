/** The points and the cells of a loose part as they are now, against those that its rig declares. */
export interface ILooseMesh {
  /** How many points it has. Those of the rig keep their numbers, and new ones stand behind them. */
  readonly count: number;

  /** Points of each cell: two of a piece of a cord, three of a triangle, four of a tetrahedron. */
  readonly cells: Uint32Array;

  /** Cell of the rig from which each cell comes. */
  readonly parents: Uint32Array;

  /** Three points of the rig for each point. */
  readonly points: Uint32Array;

  /** Their weights, together 1. */
  readonly weights: Float64Array;

  /** Sides along which it parts, and that hold it together still. */
  readonly sides: readonly ILooseMesh.ISide[];

  /** Statements of the cuts along a line whose sides are laid in. */
  readonly laid: readonly number[];

  /** Statements that have parted it, each told once, with -1 behind the first tear. */
  readonly parted: readonly number[];
}
export namespace ILooseMesh {
  /** What two cells share where they are cut at a second: a point, a side or a face. */
  export interface ISide {
    /** Its first corner. */
    readonly a: number;

    /** Its second corner. The same point again in a cord, which parts at a point. */
    readonly b: number;

    /** Its third corner. Only the faces of a volume have one. */
    readonly c?: number;

    /** Second from which it is cut. */
    readonly second: number;

    /** Number of the statement, or -1 for a tear. */
    readonly statement: number;
  }
}
