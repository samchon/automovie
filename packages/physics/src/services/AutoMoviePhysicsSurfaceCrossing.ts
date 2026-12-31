import { judgeCrossingPair } from "../internal/surface-crossing/judgeCrossingPair";
import { placeCrossingShape } from "../internal/surface-crossing/placeCrossingShape";
import { prepareCrossingShape } from "../internal/surface-crossing/prepareCrossingShape";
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

  /** Triangles in a frame of their own. The arrays stay as they are as long as they are used. */
  export interface IShapeProps {
    /** Places of the vertices, three numbers each, metres. */
    readonly positions: ArrayLike<number>;

    /** Three vertices for each triangle. */
    readonly indices: ArrayLike<number>;

    /**
     * Whether it bounds a body: every edge is run through as often one way as the other, where
     * vertices of one place are one. Only such a surface has an inside.
     */
    readonly closed: boolean;
  }

  /**
   * A shape at hand, made by `prepareShape`. Any number of parts and surfaces may share it, and
   * what is made of its triangles is made once for all.
   */
  export interface IShape {
    /** How many vertices it has. */
    readonly vertices: number;
  }

  /** One surface of a session. */
  export interface IPart {
    /** Its triangles in the frame of the part. */
    readonly shape: IShape;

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
     * Tells which of the near pairs are asked for at this moment, for a caller that knows it only of
     * a pair, such as whether the present movement parts it. It is called once for each pair whose
     * boxes meet, in the order of the pairs, when all parts stand in their places and before a pair
     * is judged. It must not read the session. Absent, all pairs are asked for.
     *
     * A pair that is passed over costs no test and is told neither as a finding nor as left. What is
     * known of it stays until one of its parts moves.
     *
     * @reference [Bullet](https://github.com/bulletphysics/bullet3): the filter that is asked for a
     *   pair of boxes before the pair is kept
     * @returns Metres that the pair always admits at this moment, at least 0, or `null` to pass it
     *   over. Of this and the `gives` of the session the greatest counts.
     */
    readonly ask?: (pair: INearPair) => number | null;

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

  /** A pair whose boxes meet at the present moment. */
  export interface INearPair {
    /** The part of the lower number. */
    readonly a: number;

    /** The other part. */
    readonly b: number;

    /**
     * The surface of `a` at its place, for other queries of the pair. It shares the vertices that the
     * session has carried there, and it follows the part, so it is valid until the next reading.
     */
    readonly surfaceA: ISurface;

    /** The same for `b`. */
    readonly surfaceB: ISurface;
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

    /** The pairs that are not decided. No other pair that is asked for lies deeper than is told. */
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
     * - `error`: the error of the vertices or the rounding of the numbers decides, because the depth
     *   lies near to the limit or because another side of a cut could count, or the places of the
     *   vertices overflow.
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
    /**
     * Judge the pairs at one moment.
     */
    readonly read: (reading: IReading) => IRead;
  }

  /**
   * Take surfaces for any number of readings.
   *
   * Inside a closed surface the depth of a place is its distance from that surface. A pair lies
   * as deep as the deepest place of an edge of one inside the other. A surface that is not
   * closed has no inside. Where it crosses another one, the line of the cut divides them, and
   * the depth is how far the smaller side of the cut goes beyond. A cut that ends within a surface
   * has no sides, and each edge on it lies as deep as the least way that frees it: past its nearer
   * end or past the rim of the other surface. A body within another one is found as well,
   * although no triangle crosses.
   *
   * What a face holds between its edges is not measured. Two bodies of which no edge goes into the
   * other one have a depth of 0, also where they fill the same room: equal bodies in one place, or
   * a body whose edges all lie on the surface around it.
   *
   * A pair is a finding when it lies deeper than is admitted and the tolerance together. The
   * tolerance is the only number of its kind here: nothing depends on the size of the
   * scene or its distance from the origin, and all sides are told by exact signs.
   *
   * Only pairs of which one has moved are judged anew, so a scene at rest costs nothing. The
   * triangles of a part are worked on when another part first comes near, and once for all parts
   * of one shape. A session keeps what it needs for that and belongs to one caller.
   *
   * @reference [Bullet](https://github.com/bulletphysics/bullet3): the tree of boxes that keeps
   *   its leaves while a wide box holds them
   */
  export function prepare(props: IProps): ISession {
    return prepareSurfaceCrossing(props);
  }

  /**
   * Take triangles, which any number of parts and surfaces may then share.
   */
  export function prepareShape(props: IShapeProps): IShape {
    return prepareCrossingShape(props);
  }

  /** Where a shape stands. */
  export interface IPlaceProps {
    /** The shape. */
    readonly shape: IShape;

    /**
     * Its x, y and z axis and its origin in the world, twelve numbers. The axes may stretch and
     * mirror.
     */
    readonly frame: ArrayLike<number>;

    /**
     * The places of all of its vertices in that frame, where it is bent. Which ones hang
     * together stays as it was. Absent, those of the shape.
     */
    readonly positions?: ArrayLike<number>;

    /**
     * Metres by which a vertex may be wrong. Absent, 0.
     *
     * @minimum 0
     */
    readonly error?: number;
  }

  /** A shape at its place, made by `place`, for any number of pairs. */
  export interface ISurface {
    /** The shape. */
    readonly shape: IShape;
  }

  /**
   * Put a shape at a place. Its vertices are carried there when a pair first comes near.
   */
  export function place(props: IPlaceProps): ISurface {
    return placeCrossingShape(props);
  }

  /** What is asked of one pair. */
  export interface IJudgeProps {
    /** One surface. */
    readonly a: IJudgedSide;

    /** The other one. */
    readonly b: IJudgedSide;

    /**
     * Metres that the pair always admits. Absent, 0.
     *
     * @minimum 0
     */
    readonly give?: number;

    /** The present allowances of the pair. Absent, none. */
    readonly allowances?: readonly IJudgedAllowance[];

    /**
     * Metres up to which surfaces only touch.
     *
     * @exclusiveMinimum 0
     */
    readonly tolerance: number;

    /**
     * Greatest number of tests, counted as in a session. `Infinity` sets no limit.
     *
     * @minimum 0
     */
    readonly budget: number;
  }

  /** One surface of a pair. */
  export interface IJudgedSide {
    /** The surface. */
    readonly surface: ISurface;

    /** A number for each vertex by which the pair names a region. */
    readonly labels?: ArrayLike<number>;

    /**
     * The labels whose places count, where the pair asks for a part of the surface alone. The
     * side of a cut counts with the place of the cut. Absent, all of them.
     */
    readonly only?: readonly number[];
  }

  /** A depth that a pair admits at present, between regions of its two surfaces. */
  export interface IJudgedAllowance {
    /** The labels of the region of `a`. Absent, the whole surface. */
    readonly a?: readonly number[];

    /** The labels of the region of `b`. Absent, the whole surface. */
    readonly b?: readonly number[];

    /**
     * Metres. Of several that name one place the least counts, and a place within the tolerance
     * of the border of a region belongs to both sides of it.
     *
     * @minimum 0
     */
    readonly depth: number;
  }

  /** What is known of one pair. */
  export type IVerdict = IUndisputed | IDepthVerdict;

  /** A pair of which no depth is told. */
  export interface IUndisputed {
    /**
     * - `clear`: no place that counts for the depth of a pair, as `prepare` tells it, lies deeper than
     *   the tolerance. It does not prove that two bodies share no room, which
     *   `AutoMoviePhysicsSharedRoom` tells.
     * - `open`: the error of the vertices or the rounding of the numbers decides, because the depth
     *   lies near to the limit or because another side of a cut could count, or the places of the
     *   vertices overflow.
     * - `budget`: the tests were used up.
     */
    readonly type: "clear" | "open" | "budget";

    /** Tests that were spent. */
    readonly tests: number;
  }

  /** A pair that lies in each other. */
  export interface IDepthVerdict extends Omit<IFinding, "a" | "b" | "permitted"> {
    /**
     * - `admitted`: as deep is admitted.
     * - `beyond`: it lies deeper than that.
     */
    readonly type: "admitted" | "beyond";

    /** Tests that were spent. */
    readonly tests: number;
  }

  /**
   * Judge one pair by itself, as a session does, for a caller that finds the pairs.
   *
   * A pair whose boxes do not meet is clear without a test.
   */
  export function judge(props: IJudgeProps): IVerdict {
    return judgeCrossingPair(props);
  }
}
