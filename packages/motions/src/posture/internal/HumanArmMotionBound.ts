import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmGeometry } from "./HumanArmGeometry";
import { HumanArmTrajectoryExcess } from "./HumanArmTrajectoryExcess";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryTerms } from "./HumanArmTrajectoryTerms";
import { HumanArmTrajectoryInvalid } from "./HumanArmTrajectoryInvalid";
import { humanShapeFramingSphere } from "./HumanShapeFraming";
import { readHumanArmCoordinateExcess } from "./HumanArmTrajectoryInvalid";

/*
 * How far the points an arm's validity reads can move between two of its
 * configurations, and the conservative advancement that certifies a
 * configuration valid from another's reading without reading it (Mirtich 1996,
 * "Impulse-based Dynamic Simulation of Rigid Body Systems", PhD thesis, UC
 * Berkeley, ch. 2; FCL's `continuousCollideConservativeAdvancement`,
 * flexible-collision-library/fcl ae86ecde788086110f8a4cea54ae1949df8a21d3,
 * include/fcl/narrowphase/continuous_collision-inl.h line 305, BSD-3-Clause).
 *
 * A reading of a configuration settles every pair's excess, `1000 (allowance -
 * gap)`, from above (`HumanArmTrajectoryExcess`), a pair its screen leaves
 * unread by the screen's own gap (every allowance is no more than zero). A
 * pair the waypoint never reads (`reachable`, `related`, a shared grasp) is
 * left unread whatever the coordinates, so it binds no margin. A gap moves no
 * more than the points of the arm that bound it (a probe's distance from a
 * shape, and a rigid shape's signed distance from a point, are 1-Lipschitz in
 * the motion), so another configuration whose segments' points move less than
 * their pairs' margins, `TOLERANCE` less those bounds, keeps every pair within
 * `TOLERANCE`: a segment's pairs against the body by its own points' motion,
 * the two arms' pairs by both arms' together. Its coordinate terms are read
 * themselves. Allowances belong to the waypoint, so only a configuration read
 * at the same waypoint is certified, and the task points that bind a hold
 * itself are always read.
 *
 * The motion bound is FCL's for an interpolated rigid motion
 * (`TBVMotionBoundVisitorVisitImpl<S, RSS<S>, InterpMotion<S>>::run`,
 * include/fcl/math/motion/tbv_motion_bound_visitor-inl.h lines 228-261 at the
 * same commit): a reference point's travel plus the rotation times the
 * farthest point's distance from it, applied to each segment of the arm with
 * its joint as the reference. Between two rotations of angle `theta` apart a
 * point at distance `r` moves along the chord `2 r sin(theta / 2)`, which the
 * quaternions' dot product gives in closed form.
 */
export namespace HumanArmMotionBound {
  /*
   * How far each segment's read points lie from its joint, metres: the
   * segment's surface probes (`IFrame.surface`) and every collider shape's
   * bounding sphere (`humanShapeFramingSphere`), in the segment's own frame.
   */
  export interface IReach {
    /*
     * The upper arm's, from the shoulder.
     */
    upper: number;

    /*
     * The forearm's, from the elbow.
     */
    lower: number;

    /*
     * The hand's, from the wrist.
     */
    hand: number;
  }

  /*
   * An arm's chain: its joints and segment rotations (`HumanArmGeometry.chain`).
   */
  export type IChain = Omit<IAutoMovieMotionHumanArmGeometry.IPlaced, "probes">;

  /*
   * A configuration read at a waypoint: its arms' chains and the margin its
   * reading leaves.
   */
  export interface IRead {
    /*
     * The waypoint.
     */
    k: number;

    /*
     * Each arm's chain.
     */
    chains: readonly IChain[];

    /*
     * How far, millimetres, the read points may move with every pair kept
     * within `TOLERANCE`, by the bucket of the pairs' moving side
     * (`HumanArmTrajectoryExcess.bucket`, `.CROSSING`): a segment's own pairs
     * by that segment's points' motion, the two arms' pairs by both arms'.
     */
    margins: number[];
  }

  /*
   * A configuration to certify, its chains and coordinate terms read once
   * however many readings it is compared with.
   */
  export interface IState {
    /*
     * The waypoint.
     */
    k: number;

    /*
     * Each arm's coordinates.
     */
    q: readonly (readonly number[])[];

    /*
     * Whether its reading would read the hold's task points.
     */
    tasks: boolean;

    /*
     * Each arm's chain, once read.
     */
    chains?: IChain[];

    /*
     * Whether its coordinate terms keep within `TOLERANCE`, once read.
     */
    ranged?: boolean;
  }

  /*
   * Each segment's reach in a frame, read once per frame.
   * Parameter frame: The arm's frame at a waypoint.
   * Returns: The reach.
   */
  export function reach(
    frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  ): IReach {
    const known: IReach | undefined = REACHES.get(frame);
    if (known !== undefined) return known;
    const far: IReach = { upper: 0, lower: 0, hand: 0 };
    frame.surface.forEach((p: IAutoMovieVector3, i: number): void => {
      const owner: Owner = frame.owners[i]!;
      far[owner] = Math.max(far[owner], AutoMovieEngineVector3.length(p));
    });
    for (const collider of frame.colliders)
      for (const shape of collider.shapes) {
        const ball: { centre: IAutoMovieVector3; radius: number } =
          humanShapeFramingSphere(collider.pose, shape);
        far[collider.owner] = Math.max(
          far[collider.owner],
          AutoMovieEngineVector3.length(ball.centre) + ball.radius,
        );
      }
    REACHES.set(frame, far);
    return far;
  }

  /*
   * An upper bound on how far any point the reading reads on an arm moves
   * between two of its chains in one frame, metres: over its segments, the
   * joint's travel plus the segment's reach times the chord of its rotation.
   * Parameter reach: The arm's reach in that frame.
   * Parameter from: One chain.
   * Parameter to: The other.
   * Returns: The bound.
   */
  export function displacement(
    reach: IReach,
    from: IChain,
    to: IChain,
  ): number {
    const [upper, lower, hand]: [IMotion, IMotion, IMotion] = motions(from, to);
    return Math.max(
      upper.travel + reach.upper * upper.chord,
      lower.travel + reach.lower * lower.chord,
      hand.travel + reach.hand * hand.chord,
    );
  }

  /*
   * Each segment's rigid motion between two chains: its joint's travel and
   * its rotation's chord, the upper arm's, the forearm's and the hand's.
   * Parameter from: One chain.
   * Parameter to: The other.
   * Returns: The three motions.
   */
  export function motions(
    from: IChain,
    to: IChain,
  ): [IMotion, IMotion, IMotion] {
    return [
      {
        travel: AutoMovieEngineVector3.distance(from.shoulder, to.shoulder),
        chord: chord(from.upper, to.upper),
      },
      {
        travel: AutoMovieEngineVector3.distance(from.elbow, to.elbow),
        chord: chord(from.lower, to.lower),
      },
      {
        travel: AutoMovieEngineVector3.distance(from.wrist, to.wrist),
        chord: chord(from.hand, to.hand),
      },
    ];
  }

  /*
   * A segment's rigid motion: a point at distance `r` from its joint moves at
   * most `travel + r chord`, metres.
   */
  export interface IMotion {
    /*
     * The joint's travel, metres.
     */
    travel: number;

    /*
     * The chord a point at unit distance from the joint travels.
     */
    chord: number;
  }

  /*
   * Read a configuration's validity as `HumanArmTrajectoryInvalid` does, with
   * the margin the reading leaves.
   * Parameter c: The context.
   * Parameter state: The configuration.
   * Returns: Null where it is invalid; its reading otherwise.
   */
  export function read(c: HumanArmTrajectoryModel.IContext, state: IState): IRead | null {
    const excess: HumanArmTrajectoryExcess.IExcess =
      HumanArmTrajectoryExcess.create();
    if (
      !(
        HumanArmTrajectoryInvalid(c, state.k, state.q, false, state.tasks, excess).value <=
        HumanArmTrajectoryTerms.TOLERANCE
      )
    )
      return null;
    return { k: state.k, chains: chains(c, state), margins: margins(excess) };
  }

  /*
   * The margins a pair reading leaves, millimetres by bucket: how far below
   * the refusal (`TOLERANCE` past the skin) each bucket's largest noted bound
   * stands; unbounded where the reading noted none.
   * Parameter excess: The bounds the reading noted, complete: no reader of it
   * stopped at a witness.
   * Returns: The margins.
   */
  export function margins(excess: HumanArmTrajectoryExcess.IExcess): number[] {
    return excess.values.map(
      (value: number): number => HumanArmTrajectoryTerms.TOLERANCE + HumanArmTrajectoryTerms.SKIN - value,
    );
  }

  /*
   * Whether every segment of one arm moves its points less than its pairs'
   * margin between two chains in one frame, less the rounding of a read
   * distance.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter k: The waypoint.
   * Parameter from: The chain read.
   * Parameter to: The other chain.
   * Parameter margins: The reading's margins (`margins`).
   * Returns: The arm's largest bound, metres, where every segment keeps
   * within its margin; undefined otherwise.
   */
  export function within(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    k: number,
    from: IChain,
    to: IChain,
    margins: readonly number[],
  ): number | undefined {
    const far: IReach = reach(c.frames[a]![k]!);
    const whole: readonly number[] = [far.upper, far.lower, far.hand];
    let most: number = 0;
    const each: IMotion[] = motions(from, to);
    for (let s: number = 0; s < 3; ++s) {
      const moved: number = each[s]!.travel + whole[s]! * each[s]!.chord;
      if (!(1000 * moved < margins[3 * a + s]! - ROUNDING)) return undefined;
      most = Math.max(most, moved);
    }
    return most;
  }

  /*
   * Whether a configuration is valid by another's reading alone: read at the
   * same waypoint without its task points, its coordinate terms within
   * `TOLERANCE`, each segment's points moved less than its pairs' margin, and
   * the two arms' points, together, less than their pairs' margin, each less
   * the rounding of a read distance. False asks for its own reading; it never
   * means invalid.
   * Parameter c: The context.
   * Parameter from: The reading.
   * Parameter to: The configuration.
   * Returns: Whether it is certified valid.
   */
  export function covers(c: HumanArmTrajectoryModel.IContext, from: IRead, to: IState): boolean {
    if (to.tasks || to.k !== from.k) return false;
    if (to.ranged === undefined) {
      let worst: number = -Infinity;
      to.q.forEach((v: readonly number[], a: number): void =>
        readHumanArmCoordinateExcess(c, a, v, (value: number): void => {
          if (value > worst) worst = value;
        }),
      );
      to.ranged = worst <= HumanArmTrajectoryTerms.TOLERANCE;
    }
    if (!to.ranged) return false;
    const mine: IChain[] = chains(c, to);
    let moved: number = 0;
    for (let a: number = 0; a < mine.length; ++a) {
      const arm: number | undefined = within(
        c,
        a,
        to.k,
        from.chains[a]!,
        mine[a]!,
        from.margins,
      );
      if (arm === undefined) return false;
      moved += arm;
    }
    return (
      mine.length < 2 ||
      1000 * moved < from.margins[HumanArmTrajectoryExcess.CROSSING]! - ROUNDING
    );
  }

  /*
   * A configuration's chains, read once.
   */
  function chains(c: HumanArmTrajectoryModel.IContext, state: IState): IChain[] {
    state.chains ??= state.q.map(
      (v: readonly number[], a: number): IChain =>
        HumanArmGeometry.chain(c.setups[a]!, c.frames[a]![state.k]!, v),
    );
    return state.chains;
  }
}

/*
 * The chord a point at unit distance travels between two rotations: twice the
 * sine of half their angle, `cos(theta / 2)` being their quaternions' dot
 * product (either sign) over their norms.
 */
function chord(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const dot: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  const norms: number =
    (a.x * a.x + a.y * a.y + a.z * a.z + a.w * a.w) *
    (b.x * b.x + b.y * b.y + b.z * b.z + b.w * b.w);
  return 2 * Math.sqrt(Math.max(0, 1 - (dot * dot) / norms));
}

/*
 * A segment of the arm.
 */
type Owner = "upper" | "lower" | "hand";

/*
 * The reach of each frame read so far; frames are prepared once and never
 * changed.
 */
const REACHES: WeakMap<
  IAutoMovieMotionHumanArmGeometry.IFrame,
  HumanArmMotionBound.IReach
> = new WeakMap();

/*
 * How far, millimetres, a read distance may differ from the exact one: the
 * closed-form and converged GJK distances the pairs read are exact to far
 * below a micrometre.
 */
const ROUNDING: number = 0.01;
