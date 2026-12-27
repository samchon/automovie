import { prepareSurfaceCrossing } from "../internal/surface-crossing/prepareSurfaceCrossing";

/** Tell where surfaces of triangles lie in each other deeper than is admitted. */
export namespace AutoMoviePhysicsSurfaceCrossing {
  /** The surfaces and what always holds between them. */
  export interface IProps {
    /** The surfaces. Everything else names one by its number in this list. */
    readonly parts: readonly IPart[];

    /** Pairs that are not judged. */
    readonly exclusions: readonly (readonly [number, number])[];

    /**
     * Depths that pairs always admit, such as the give of a joint. Of several for one pair the
     * greatest counts.
     */
    readonly gives: readonly IGive[];

    /**
     * Metres up to which surfaces only touch.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;
  }

  /** One surface. Its arrays stay as they are as long as the session is asked. */
  export interface IPart {
    /** Places of the vertices in the frame of the part, three numbers each, metres. */
    readonly positions: ArrayLike<number>;

    /** Three vertices for each triangle. */
    readonly indices: ArrayLike<number>;

    /**
     * Whether it bounds a body: every edge is run through as often one way as the other, where
     * vertices of one place are one. Only such a surface has an inside.
     */
    readonly closed: boolean;

    /**
     * Metres by which a vertex may be wrong.
     *
     * @minimum 0
     */
    readonly error: number;

    /** A number for each vertex by which an allowance names a region, such as its bone. */
    readonly labels?: ArrayLike<number>;

    /** Parts of one group move as one and are not judged against each other. */
    readonly group?: number;
  }

  /** A depth that a pair always admits. */
  export interface IGive {
    /** One part. */
    readonly a: number;

    /** The other part. */
    readonly b: number;

    /**
     * Metres.
     *
     * @minimum 0
     */
    readonly depth: number;
  }

  /** A depth that a pair admits at present. */
  export interface IAllowance {
    /** One side. */
    readonly a: ISide;

    /** The other side. */
    readonly b: ISide;

    /**
     * Metres. Of several that name one place the least counts.
     *
     * @minimum 0
     */
    readonly depth: number;
  }

  /** A part, or a region of it. */
  export interface ISide {
    /** The part. */
    readonly part: number;

    /** The labels of the region. Absent, the whole part. */
    readonly labels?: readonly number[];
  }

  /** What is asked at one moment. */
  export interface IReading {
    /**
     * The frame of each part: its x, y and z axis and its origin in the world, twelve numbers.
     * The axes may stretch and mirror. Parts whose numbers stay as they were have not moved.
     */
    readonly places: Float64Array;

    /** The parts that have become another surface since the last reading. */
    readonly replaced?: readonly IReplaced[];

    /** The parts whose vertices have moved in their frames since the last reading. */
    readonly bent?: readonly IBent[];

    /** The present allowances. Absent, none. */
    readonly allowances?: readonly IAllowance[];

    /**
     * Greatest number of tests: a pair of near triangles, a search for the nearest triangle or
     * for the inside each count as one. The pairs it does not reach are told, and the next reading
     * goes on behind the last one, also when nothing moves. A pair that costs more than the whole
     * budget is begun anew each time and stays among those that are left.
     *
     * @minimum 0
     */
    readonly budget: number;
  }

  /** A part that has become another surface, also one without a triangle. */
  export interface IReplaced {
    /** The number of the part, which it keeps. */
    readonly part: number;

    /** What it is from now on. */
    readonly by: IPart;
  }

  /** A part whose vertices have moved. Which ones hang together stays as it was. */
  export interface IBent {
    /** The part. */
    readonly part: number;

    /** The places of all of its vertices in its frame. */
    readonly positions: ArrayLike<number>;

    /**
     * Metres by which a vertex may be wrong now. Absent, as before.
     *
     * @minimum 0
     */
    readonly error?: number;
  }

  /** What is known at that moment. */
  export interface IRead {
    /**
     * The pairs that lie in each other deeper than the tolerance, by the numbers of their parts.
     * One for each pair.
     */
    readonly findings: readonly IFinding[];

    /** The pairs that are not decided. No other pair lies deeper than is told. */
    readonly left: readonly ILeft[];

    /** How much was looked at. */
    readonly coverage: ICoverage;
  }

  /** A pair that lies in each other. */
  export interface IFinding {
    /** The part of the lower number. */
    readonly a: number;

    /** The other part. */
    readonly b: number;

    /**
     * A place of one of them that lies beyond the other, in the world, metres. The deepest that
     * was found: where none is beyond what is admitted, among the vertices.
     */
    readonly point: readonly [number, number, number];

    /** The label there on `a`, or `null` without one. */
    readonly labelA: number | null;

    /** The label there on `b`, or `null` without one. */
    readonly labelB: number | null;

    /** Metres from that place to the other surface. */
    readonly depth: number;

    /** Metres admitted there. */
    readonly allowed: number;

    /** Whether the depth is admitted. */
    readonly permitted: boolean;

    /**
     * Metres of the line along which they cross: 0 where one lies in the other whole, and
     * `null` where the depth is admitted, for then it is not measured.
     */
    readonly cut: number | null;
  }

  /** A pair that is not decided. */
  export interface ILeft {
    /** The part of the lower number. */
    readonly a: number;

    /** The other part. */
    readonly b: number;

    /**
     * - `budget`: the tests were used up.
     * - `error`: the depth lies so near to the limit that the error of the vertices decides.
     */
    readonly reason: "budget" | "error";
  }

  /** How much was looked at. */
  export interface ICoverage {
    /** Pairs whose boxes meet. */
    readonly pairs: number;

    /** Those among them that were judged now, for one of them moved or what they admit changed. */
    readonly judged: number;

    /** Tests that were spent. */
    readonly tests: number;
  }

  /** The surfaces at hand. */
  export interface ISession {
    /** Judge all pairs at one moment. */
    readonly read: (reading: IReading) => IRead;
  }

  /**
   * Take surfaces for any number of readings.
   *
   * Inside a closed surface the depth of a place is its distance from that surface. A pair lies
   * as deep as the deepest place of an edge of one inside the other. A surface that is not
   * closed has no inside. Where it crosses another one, the line of the cut divides them, and
   * the depth is how far the smaller side of the cut goes beyond. A body within another one is
   * found as well, although no triangle crosses.
   *
   * A pair is a finding when it lies deeper than is admitted and the tolerance together. The
   * tolerance is the only number of its kind here: nothing depends on the size of the
   * scene or its distance from the origin, and all sides are told by exact signs.
   *
   * Only pairs of which one has moved are judged anew, so a scene at rest costs nothing. The
   * triangles of a part are worked on when another part first comes near, and once for all parts
   * that state the same arrays. A session keeps what it needs for that and belongs to one caller.
   *
   * @reference [Bullet](https://github.com/bulletphysics/bullet3): the tree of boxes that keeps
   *   its leaves while a wide box holds them
   */
  export function prepare(props: IProps): ISession {
    return prepareSurfaceCrossing(props);
  }
}
