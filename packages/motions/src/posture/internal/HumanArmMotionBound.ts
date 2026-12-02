import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry, IAutoMovieQuaternion } from "@automovie/interface";

import { prepareResolveHumanArmChain } from "./resolveHumanArmChain";
import { HUMAN_ARM_EXCESS_CROSSING } from "./HUMAN_ARM_EXCESS_CROSSING";
import type { IHumanArmExcess } from "./IHumanArmExcess";
import { createHumanArmExcess } from "./createHumanArmExcess";
import type { IHumanArmViolation } from "./IHumanArmViolation";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "./HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { prepareHumanArmTrajectoryInvalid } from "./HumanArmTrajectoryInvalid";
import { prepareHumanArmCoordinateExcess } from "./HumanArmTrajectoryInvalid";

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
 * gap)`, from above (`IHumanArmExcess`), a pair its screen leaves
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
   * An arm's chain: its joints and segment rotations (`resolveHumanArmChain`).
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
     * (`readHumanArmExcessBucket`, `.CROSSING`): a segment's own pairs
     * by that segment's points' motion, the two arms' pairs by both arms'.
     */
    margins: number[];
  }

  /*
   * A configuration.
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
  }

  /*
   * A configuration to certify, its chains and coordinate terms read once
   * however many readings it is compared with.
   */
  export interface ICompared extends IState {
    /*
     * Each arm's chain.
     */
    chains: readonly IChain[];

    /*
     * Whether its coordinate terms keep within `TOLERANCE`.
     */
    ranged: boolean;
  }

  /*
   * An upper bound on how far any point the reading reads on an arm moves
   * between two of its chains in one frame, metres: over its segments, the
   * joint's travel plus the segment's reach times the chord of its rotation.
   * Parameter reach: The arm's reach in that frame.
   * Returns: The reader of the bound at the two chains.
   */
  export function prepareDisplacement(
    reach: IReach,
  ): (from: IChain, to: IChain) => number {
    return (from: IChain, to: IChain): number => {
      const [upper, lower, hand]: [IMotion, IMotion, IMotion] = motions(
        from,
        to,
      );
      return Math.max(
        upper.travel + reach.upper * upper.chord,
        lower.travel + reach.lower * lower.chord,
        hand.travel + reach.hand * hand.chord,
      );
    };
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
   * Read a configuration's validity as `prepareHumanArmTrajectoryInvalid` does,
   * with the margin the reading leaves.
   * Parameter c: The context.
   * Parameter waypoints: Its waypoints' validities (`prepareWaypoints`).
   * Returns: The reader at a configuration: null where it is invalid; its
   * reading otherwise.
   */
  export function prepareRead(
    c: HumanArmTrajectoryModel.IContext,
    waypoints: readonly IWaypoint[],
  ): (state: IState) => IRead | null {
    const chains: ReturnType<typeof prepareChains> = prepareChains(c);
    return (state: IState): IRead | null => {
      const excess: IHumanArmExcess = createHumanArmExcess();
      const { approach, hold }: IWaypoint = waypoints[state.k]!;
      if (
        !(
          (state.tasks ? hold : approach)(state.q, excess).value <=
          HUMAN_ARM_TRAJECTORY_TOLERANCE
        )
      )
        return null;
      return { k: state.k, chains: chains(state), margins: margins(excess) };
    };
  }

  /*
   * A context's waypoints' validities.
   * Parameter c: The context.
   * Returns: Each waypoint's.
   */
  export function prepareWaypoints(
    c: HumanArmTrajectoryModel.IContext,
  ): IWaypoint[] {
    const invalid: ReturnType<typeof prepareHumanArmTrajectoryInvalid> =
      prepareHumanArmTrajectoryInvalid(c);
    return c.times.map(
      (_: number, k: number): IWaypoint => ({
        approach: invalid(k, false, false),
        hold: invalid(k, false, true),
      }),
    );
  }

  /*
   * A waypoint's validity, with and without the hold's task points.
   */
  export interface IWaypoint {
    /*
     * Without them.
     */
    approach: Validity;

    /*
     * With them.
     */
    hold: Validity;
  }

  /*
   * A waypoint's validity.
   */
  type Validity = ReturnType<
    ReturnType<typeof prepareHumanArmTrajectoryInvalid>
  >;

  /*
   * A configuration with what its certificates read of it.
   * Parameter c: The context.
   * Returns: The reader at a configuration.
   */
  export function prepareCompared(
    c: HumanArmTrajectoryModel.IContext,
  ): (state: IState) => ICompared {
    const chains: ReturnType<typeof prepareChains> = prepareChains(c);
    const coordinates: readonly ReturnType<
      typeof prepareHumanArmCoordinateExcess
    >[] = c.setups.map(
      (
        _: IAutoMovieMotionHumanArmGeometry.ISetup,
        a: number,
      ): ReturnType<typeof prepareHumanArmCoordinateExcess> =>
        prepareHumanArmCoordinateExcess(c, a),
    );
    return (state: IState): ICompared => ({
      ...state,
      chains: chains(state),
      ranged: state.q.every((v: readonly number[], a: number): boolean =>
        coordinates[a]!(v).every(
          (term: IHumanArmViolation): boolean =>
            !(term.value > HUMAN_ARM_TRAJECTORY_TOLERANCE),
        ),
      ),
    });
  }

  /*
   * The margins a pair reading leaves, millimetres by bucket: how far below
   * the refusal (`TOLERANCE` past the skin) each bucket's largest noted bound
   * stands; unbounded where the reading noted none.
   * Parameter excess: The bounds the reading noted, complete: no reader of it
   * stopped at a witness.
   * Returns: The margins.
   */
  export function margins(excess: IHumanArmExcess): number[] {
    return excess.values.map(
      (value: number): number => HUMAN_ARM_TRAJECTORY_TOLERANCE + HUMAN_ARM_TRAJECTORY_SKIN - value,
    );
  }

  /*
   * Whether every segment of one arm moves its points less than its pairs'
   * margin between two chains in one frame, less the rounding of a read
   * distance.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter k: The waypoint.
   * Returns: The reader, at the chain read, the other chain and the reading's
   * margins (`margins`), of the arm's largest bound, metres, where every segment
   * keeps within its margin; undefined otherwise.
   */
  export function prepareWithin(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    k: number,
  ): (
    from: IChain,
    to: IChain,
    margins: readonly number[],
  ) => number | undefined {
    const { upper, lower, hand }: IReach = c.frames[a]![k]!.reach;
    const reaches: readonly [number, number, number] = [upper, lower, hand];
    return (
      from: IChain,
      to: IChain,
      margins: readonly number[],
    ): number | undefined => {
      const moved: number[] = motions(from, to).map(
        ({ travel, chord }: IMotion, s: number): number =>
          travel + reaches[s]! * chord,
      );
      return moved.every(
        (distance: number, s: number): boolean =>
          1000 * distance < margins[3 * a + s]! - ROUNDING,
      )
        ? Math.max(0, ...moved)
        : undefined;
    };
  }

  /*
   * Whether a configuration is valid by another's reading alone: read at the
   * same waypoint without its task points, its coordinate terms within
   * `TOLERANCE`, each segment's points moved less than its pairs' margin, and
   * the two arms' points, together, less than their pairs' margin, each less
   * the rounding of a read distance. False asks for its own reading; it never
   * means invalid.
   * Parameter c: The context.
   * Returns: The reader, at the reading, of the reader of whether a
   * configuration is certified valid.
   */
  export function prepareCovers(
    c: HumanArmTrajectoryModel.IContext,
  ): (from: IRead) => (to: ICompared) => boolean {
    const withins: readonly (readonly ReturnType<typeof prepareWithin>[])[] =
      c.frames.map(
        (
          frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[],
          a: number,
        ): ReturnType<typeof prepareWithin>[] =>
          frames.map(
            (
              _: IAutoMovieMotionHumanArmGeometry.IFrame,
              k: number,
            ): ReturnType<typeof prepareWithin> => prepareWithin(c, a, k),
          ),
      );
    return (from: IRead): ((to: ICompared) => boolean) => {
      const arms: readonly ReturnType<typeof prepareWithin>[] = withins.map(
        (
          waypoints: readonly ReturnType<typeof prepareWithin>[],
        ): ReturnType<typeof prepareWithin> => waypoints[from.k]!,
      );
      const crossing: number =
        from.margins[HUMAN_ARM_EXCESS_CROSSING]! - ROUNDING;
      return (to: ICompared): boolean => {
        if (to.tasks || to.k !== from.k || !to.ranged) return false;
        let moved: number = 0;
        for (let a: number = 0; a < to.chains.length; ++a) {
          const arm: number | undefined = arms[a]!(
            from.chains[a]!,
            to.chains[a]!,
            from.margins,
          );
          if (arm === undefined) return false;
          moved += arm;
        }
        return to.chains.length < 2 || 1000 * moved < crossing;
      };
    };
  }

  /*
   * A configuration's chains.
   */
  function prepareChains(
    c: HumanArmTrajectoryModel.IContext,
  ): (state: IState) => IChain[] {
    const resolves: readonly ReturnType<typeof prepareResolveHumanArmChain>[] =
      c.setups.map(
        (
          setup: IAutoMovieMotionHumanArmGeometry.ISetup,
        ): ReturnType<typeof prepareResolveHumanArmChain> =>
          prepareResolveHumanArmChain(setup),
      );
    return (state: IState): IChain[] =>
      state.q.map(
        (v: readonly number[], a: number): IChain =>
          resolves[a]!(c.frames[a]![state.k]!)(v),
      );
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
 * How far, millimetres, a read distance may differ from the exact one: the
 * closed-form and converged GJK distances the pairs read are exact to far
 * below a micrometre.
 */
const ROUNDING: number = 0.01;
