import type { IJointSwing } from "./IJointSwing";
import type { ILooseLap } from "./ILooseLap";
import type { ILooseMark } from "./ILooseMark";
import type { ILooseSpot } from "./ILooseSpot";
import type { ILooseSwept } from "./ILooseSwept";
import type { ILooseTies } from "./ILooseTies";

/** Everything that the next step needs. Three numbers for each point unless stated. */
export interface ILooseState {
  /** Metres. */
  places: Float64Array;

  /** Metres per second. */
  speeds: Float64Array;

  /** Places one step before. */
  before: Float64Array;

  /** Speeds one step before. */
  past: Float64Array;

  /** Metres of each piece without a pull. They change when a cord yields or is shaped anew. */
  lengths: Float64Array;

  /**
   * Rest place of each point, metres. While a part goes over into another rest shape it is the
   * one from which it went.
   */
  bases: Float64Array;

  /**
   * How each piece of a cord has turned its rest shape into the world, four numbers of a
   * quaternion. It turns the direction of the piece at rest into the present one.
   */
  attitudes: Float64Array;

  /** The same one step before. */
  attitudesBefore: Float64Array;

  /** What only small steps keep, or `null` while everything is solved directly. */
  swept: ILooseSwept | null;

  /** Newtons of each piece, then six numbers for each hold, then six for each joint, then one for each relation between coordinates. */
  pulls: Float64Array;

  /**
   * Thirteen numbers for each rigid body in the world: the place of its centre of mass, its
   * attitude, the speed of that centre and its turning speed in radians per second.
   */
  rigids: Float64Array;

  /** The same one step before. */
  rigidsBefore: Float64Array;

  /** What {@link MOMENTA} names, for each rigid body. */
  momenta: Float64Array;

  /** The same one step before. */
  momentaBefore: Float64Array;

  /** Coordinates of the loose joints, radians and metres. */
  turns: Float64Array;

  /** The same one step before. */
  turnsBefore: Float64Array;

  /**
   * Gravity error by rigid child. A null entry records a later coupled step
   * for which the scalar error law no longer holds. Absence means no prior approximation.
   */
  swingErrors?: ReadonlyMap<number, IJointSwing.IError | null>;

  /** Value at which the friction of each of these coordinates holds. */
  grips: Float64Array;

  /** Where the strength of the drive of each of these is used up: 1 toward smaller values, -1 toward greater ones, 0 on neither side. */
  sides: Float64Array;

  /** What the ties between the coordinates of each pose do. */
  ties: readonly ILooseTies[];

  /** Attitude of the first end of each hold in the second one that it keeps, or four times 0. */
  bonds: Float64Array;

  /** Points at which solids of rigid bodies touch something. */
  spots: readonly ILooseSpot[];

  /**
   * Pairs of solids that were let go and were not apart since, as the number of the first
   * times the count of all solids plus that of the second.
   */
  loosed: ReadonlySet<number>;

  /** Seconds of the last step, or 0 when nothing before counts any more. */
  step: number;

  /** Whether a speed jumped in the last step. What brings things together behind it is no lasting load. */
  jumped: boolean;

  /** Metres by which a touch gives way for each newton. */
  give: number;

  /**
   * What points and pieces keep of the solids that they touch or overlap, by the number of the point, or of the
   * piece behind all points, times the count of all solids plus that of the solid. Most touch nothing, and what
   * is apart is not listed.
   */
  marks: Map<number, ILooseMark>;

  /**
   * What points and pieces of guided cords keep of their analytical round guides, by item index
   * times the count of guides plus the guide index. Empty when no cord declares round guides.
   */
  guideMarks: Map<number, ILooseMark>;

  /** Places at which cords touch each other or themselves. */
  laps: readonly ILooseLap[];

  /** Whether each hold has let go. */
  parted: Uint8Array;

  /** Statements of the ties of rigid bodies that parted, in the order in which they did. */
  gone: readonly number[];

  /** Places from which no point has gone far since `since`. */
  rest: Float64Array;

  /** The same for the rigid bodies. */
  rigidsRest: Float64Array;

  /** Second of `rest`. */
  since: number;
}
