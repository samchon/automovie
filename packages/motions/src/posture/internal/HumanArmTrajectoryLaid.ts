import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanArmTrajectory,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { HumanArmTrajectory } from "./HumanArmTrajectory";
import {
  prepareHumanArmTrajectoryDetour,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmTrajectoryDetour";
import {
  HUMAN_ARM_DETOUR_REGION,
} from "../../internal/arm-trajectory/clearance/HUMAN_ARM_DETOUR_REGION";
import type {
  IHumanArmTrajectoryDetour,
} from "../../internal/arm-trajectory/clearance/IHumanArmTrajectoryDetour";
import {
  HUMAN_ARM_DETOUR_MAX_REGION,
} from "../../internal/arm-trajectory/clearance/HUMAN_ARM_DETOUR_MAX_REGION";
import {
  HUMAN_ARM_DETOUR_REGION_GROWTH,
} from "../../internal/arm-trajectory/clearance/HUMAN_ARM_DETOUR_REGION_GROWTH";
import type {
  IHumanArmTrajectoryKnotRates,
} from "../../internal/arm-trajectory/timing/IHumanArmTrajectoryKnotRates";
import {
  prepareBoundedHumanArmKnotRates,
} from "../../internal/arm-trajectory/timing/prepareBoundedHumanArmKnotRates";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanArmTrajectoryLayTransport } from "../../internal/arm-trajectory/kinematics/IHumanArmTrajectoryLayTransport";
import { isHumanArmMirrorLeftFirst } from "../../internal/arm-trajectory/solver/isHumanArmMirrorLeftFirst";
import { mirrorHumanArmTrajectory } from "./mirrorHumanArmTrajectory";
import { prepareEncodeHumanArm } from "./prepareEncodeHumanArm";
import { prepareHumanArmTrajectoryContext } from "./prepareHumanArmTrajectoryContext";
import { prepareHumanArmTrajectoryEvaluate } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryEvaluate";
import { prepareHumanArmTrajectoryLay } from "../../internal/arm-trajectory/kinematics/prepareHumanArmTrajectoryLay";
import { prepareHumanArmTrajectoryPlayback } from "../../internal/arm-trajectory/timing/prepareHumanArmTrajectoryPlayback";
import { preparePlaceHumanArm } from "./preparePlaceHumanArm";
import { prepareReadHumanArmTravelStep } from "./prepareReadHumanArmTravelStep";

/*
 * An arms' trajectory laid without optimisation and read by the trajectory model
 * (`HumanArmTrajectory.admitted`): kept when the model admits it, the
 * optimiser's seed and frame grid when not.
 */
export namespace HumanArmTrajectoryLaid {
  /*
   * A laid trajectory as `admitted` read it, and what that reading built, which a
   * following `HumanArmTrajectory.solve` of the same problem reads instead of
   * building it again.
   */
  export interface IAdmitted {
    /*
     * Each arm's reader, materialized when preparation admits it for playback
     * or uses its decoded path to start another solve.
     */
    trajectories: IAutoMovieMotionHumanArmTrajectory.Trajectory[];

    /*
     * Whether the model admits the trajectory.
     */
    admitted: boolean;

    /*
     * The model term that refuses the trajectory (`HumanArmTrajectoryModel.IEvaluation.worst.term`);
     * empty when admitted.
     */
    refused: string;

    /*
     * The reading: the context builder bound to the problem's body and arms
     * (`HumanArmTrajectoryContext.prepare`), the context of the trajectory's
     * waypoints and its evaluator, in the mirror image `solve` reads the problem
     * in.
     */
    read: IRead;
  }

  /*
   * A trajectory laid without optimisation, admitted when it meets what a solved
   * trajectory must meet. The caller gives each arm on the hold, where its
   * goal's fit puts it; the reach and the return are laid here, in the model's
   * own coordinates (`encodeHumanArm`: the upper arm on its swing-twist chart, so no
   * clinical alias turns a continuous arm into a jump): every arm of the group
   * blended on one ratio from its rest to its arm at the hold's first waypoint,
   * and from the hold's last to its return. The ratio is timed along the arc of
   * the fastest bounded probe (`HUMAN_ARM_TRAJECTORY_SPEED`: elbow, wrist, fingertips) of any arm,
   * using minimum jerk (Flash and Hogan 1985). The straight trajectory fixes the
   * law's own pace, `HumanArmTrajectoryModel.UNIT` times its arc over the transport's seconds. The
   * arc is read on the first waypoint's base. The model measures actual speed
   * on each waypoint's own base, including changes such as fingers closing.
   * Where the reading finds a transport inside a shape past what the admission
   * allows, the transport is laid again round a detour of its deepest waypoint
   * (`prepareHumanArmTrajectoryDetour`), `DETOURS` rounds at most.
   *
   * The trajectory is read by the model's own evaluation (`HumanArmTrajectoryModel.evaluate`: every site,
   * range, clearance, crossing and speed bound) at the problem's own waypoints,
   * its first and its returned last waypoint the problem's rest and back, and
   * admitted only when its worst violation is within `HumanArmTrajectoryModel.TOLERANCE`, the test
   * `solve` refuses by. The caller gives waypoints no more than a frame apart,
   * so the trajectory is read on the frame grid a solved trajectory is admitted
   * on.
   * Parameter problem: The problem on the trajectory's waypoints.
   * Parameter held: Each arm's clinical triples at each waypoint of the hold, in
   * the problem's order; a waypoint of the reach or the return is not read.
   * Parameter tempo: The explicit replan's duration multiplier. It recovers the
   * original seconds for the law's pace, which is never held below
   * `HumanArmTrajectoryModel.ENVELOPE`, whether or not the span stretches.
   * Parameter inheritedPace: The original action's speed bound in metres per second
   * by time, retained on another contact branch.
   * Returns: The trajectory's readers, its admission with the refusing term, and
   * its reading; a trajectory not admitted is `solve`'s seed.
   */
  export function admitted(
    problem: HumanArmTrajectory.IProblem,
    held: IHeld,
    tempo: number = 1,
    inheritedPace?: HumanArmTrajectoryModel.IContext["speed"],
  ): IAdmitted {
    // Read in the mirror image when the first arm is the left, as `solve`
    // reads it, so a trajectory and its mirror are admitted alike to the bit;
    // clinical triples read the same on either side.
    const read: HumanArmTrajectory.IProblem = isHumanArmMirrorLeftFirst(problem)
      ? mirrorHumanArmTrajectory(problem)
      : problem;
    const of: ReturnType<typeof prepareHumanArmTrajectoryContext> =
      prepareHumanArmTrajectoryContext(
        read.body,
        read.arms.map(
          (arm: HumanArmTrajectory.IArm): AutoMovieHumanSide => arm.side,
        ),
      );
    return layTrajectory(
      { problem: read, of, context: of(read) },
      held,
      tempo,
      inheritedPace,
    );
  }

  /*
   * Admit a changed hold on its original frames, sites, and pace. Lay the
   * transports again and read the entire new path in those prepared frames.
   * Parameter trajectory: The original laid trajectory of the same canonical problem.
   * Parameter held: The replacement hold in the trajectory's arm order.
   * Parameter tempo: The explicit replan's duration multiplier.
   * Returns: A fresh admission of the replacement hold.
   */
  export function readmit(
    trajectory: IAdmitted,
    held: IHeld,
    tempo: number = 1,
  ): IAdmitted {
    return layTrajectory(
      trajectory.read,
      held,
      tempo,
      trajectory.read.context.speed,
      trajectory.read,
    );
  }

  /*
   * The prepared inputs and verdict shared by admission and fallback.
   */
  interface IRead {
    /*
     * The input in the frame the context was prepared in.
     */
    readonly problem: HumanArmTrajectory.IProblem;

    /*
     * The context builder.
     */
    of: ReturnType<typeof prepareHumanArmTrajectoryContext>;

    /*
     * The context at the trajectory's waypoints, the frame grid of the span.
     */
    readonly context: HumanArmTrajectoryModel.IContext;

    /*
     * The all-waypoint evaluator on this exact context and pace.
     */
    readonly evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate>;

    /*
     * The trajectory's coordinates at those waypoints, each arm's.
     */
    x: number[][][];

    /*
     * The bounded rates given to the returned trajectory reader.
     */
    rates?: IHumanArmTrajectoryKnotRates;

    /*
     * The model's reading of the trajectory there; absent for a stretch cut from a
     * refused trajectory (`HumanArmTrajectory.solve`), which is solved from that
     * trajectory alone.
     */
    evaluation?: HumanArmTrajectoryModel.IEvaluation;
  }

  /*
   * The inputs shared by every admission of a different hold in one problem.
   */
  type IPrepared = Pick<IRead, "problem" | "of" | "context">;

  /*
   * Each arm's coordinates at authored hold waypoints, in problem order.
   */
  type IHeld = readonly (readonly (
    | IAutoMovieMotionHumanArmClearance.IArm
    | undefined
  )[])[];

  /*
   * Lay, time and certify the path on the prepared problem's frames.
   */
  function layTrajectory(
    prepared: IPrepared,
    held: IHeld,
    tempo: number,
    inheritedPace: HumanArmTrajectoryModel.IContext["speed"] | undefined,
    earlier?: IRead,
  ): IAdmitted {
    const { problem: read, of, context: canonical } = prepared;
    const n: number = canonical.n;
    const times: readonly number[] = canonical.times;
    const hold: number[] = [];
    for (let k: number = 0; k < n; ++k)
      if (
        held.every(
          (
            arm: readonly (
              | IAutoMovieMotionHumanArmClearance.IArm
              | undefined
            )[],
          ): boolean => arm[k] !== undefined,
        )
      )
        hold.push(k);
    const first: number = hold.length === 0 ? n - 1 : hold[0]!;
    const last: number = hold.length === 0 ? n - 1 : hold[hold.length - 1]!;
    const start: number[][][] = held.map(
      (
        trajectory: readonly (IAutoMovieMotionHumanArmClearance.IArm | undefined)[],
        a: number,
      ): number[][] => {
        const ranged: ReturnType<typeof HumanArmTrajectoryModel.prepareRanged> =
          HumanArmTrajectoryModel.prepareRanged(canonical, a);
        const encode: ReturnType<typeof prepareEncodeHumanArm> =
          prepareEncodeHumanArm(canonical.setups[a]!);
        return trajectory.map(
          (
            arm: IAutoMovieMotionHumanArmClearance.IArm | undefined,
            k: number,
          ): number[] =>
            k === 0
              ? [...canonical.rest[a]!]
              : k === n - 1 && !canonical.open
                ? [...canonical.back[a]!]
                : arm === undefined || k < first || k > last
                  ? []
                  : ranged(encode(arm)),
        );
      },
    );

    // The reach and the return laid on their blends, then each laid again
    // round the deepest waypoint the reading finds inside a shape past what
    // the admission allows (`prepareHumanArmTrajectoryDetour`), `DETOURS`
    // rounds at most, every detour of a transport kept as it is laid again.
    // A transport's region grows by the optimiser's own factor after a
    // detour that made the transport shallower, and a detour that did not is
    // taken back and ends that transport's detours: the trust region's rule
    // (Nocedal and Wright, Algorithm 4.1) on the detour's own steps.
    function transport(
      from: number,
      to: number,
      coordinates: readonly (readonly (readonly number[])[])[],
    ): ITransport {
      const lay: ReturnType<typeof prepareHumanArmTrajectoryLay> =
        prepareHumanArmTrajectoryLay(
          { context: canonical, read, times },
          from,
          to,
        );
      return {
        from,
        to,
        lay,
        detour: prepareHumanArmTrajectoryDetour(canonical, from, to),
        detours: [],
        laid: lay(coordinates, []),
        region: HUMAN_ARM_DETOUR_REGION,
        last: 0,
        done: false,
      };
    }
    const reach: ITransport = transport(0, first, start);
    const reaching: number[][][] = laidInto(start, reach);
    const back: ITransport = transport(last, n - 1, reaching);
    const transports: ITransport[] = [reach, back];
    let x: number[][][] = laidInto(reaching, back);

    // The law's own pace at every second (`HumanArmTrajectoryModel.IContext.speed`): each
    // transport's, read on its straight trajectory above, and on the hold the
    // fastest of the hold's own motion (the arm on its sites, as the caller
    // gives it) and the two transports'. A transport the law does not move
    // takes the fastest of the others; an arm the law moves nowhere has no
    // pace to keep and none bounds it.
    // In readmission the canonical context already carries the original pace.
    let context: HumanArmTrajectoryModel.IContext = canonical;
    if (earlier === undefined) {
      let speed: HumanArmTrajectoryModel.IContext["speed"] | undefined =
        inheritedPace;
      if (speed === undefined) {
        const widest: number = Math.max(
          reach.laid.pace,
          back.laid.pace,
          holdPace(canonical, x, first, last),
        );
        // Stretching decides how a refusal for speed is handled. The daily
        // reach envelope applies on every span.
        const paced: ReturnType<typeof preparePaced> = preparePaced(
          widest,
          tempo,
        );
        speed = prepareSpeed(
          times[first]!,
          times[last]!,
          paced(reach.laid.pace),
          paced(widest),
          paced(back.laid.pace),
        );
      }
      context = { ...canonical, speed };
    }
    const evaluate: ReturnType<typeof prepareHumanArmTrajectoryEvaluate> =
      earlier?.evaluate ?? prepareHumanArmTrajectoryEvaluate(context);

    // The earlier reading shares this exact clock, pace and geometry. Mark
    // any changed coordinate so evaluation also rereads the adjacent sweep
    // windows that use it.
    let kept: Parameters<typeof evaluate>[1] = undefined;
    if (earlier?.evaluation !== undefined) {
      const coordinates: number[][][] = x;
      const laid: boolean[] = times.map((_: number, k: number): boolean =>
        coordinates.some((arm: number[][], a: number): boolean => {
          const before: number[] = earlier.x[a]![k]!;
          const after: number[] = arm[k]!;
          return (
            before.length !== after.length ||
            after.some(
              (value: number, d: number): boolean =>
                !Object.is(value, before[d]),
            )
          );
        }),
      );
      if (laid.some((changed: boolean): boolean => !changed))
        kept = { reading: earlier.evaluation, laid };
    }
    let reading: HumanArmTrajectoryModel.IEvaluation = evaluate(x, kept);
    const relaid: boolean[] = new Array<boolean>(n).fill(false);
    for (let i: number = 0; i < transports.length; ++i) {
      const t: ITransport = transports[i]!;
      if (
        !t.laid.effector ||
        !reading.failing.slice(t.from + 1, t.to).some(Boolean)
      )
        continue;
      const again: ITransport = { ...t, laid: t.lay(x, [], t.laid.pace) };
      transports[i] = again;
      x = laidInto(x, again);
      if (t.from + 1 < t.to) relaid.fill(true, t.from + 1, t.to);
    }
    if (relaid.some(Boolean)) reading = evaluate(x, { reading, laid: relaid });
    for (
      let round: number = 0;
      round < DETOURS && reading.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE;
      ++round
    ) {
      let moved: boolean = false;

      // The waypoints this round lays again, a transport's inner ones: every
      // other waypoint keeps its coordinates, so the round's reading reads
      // only these (`HumanArmTrajectoryModel.evaluate`'s `kept`).
      const laid: boolean[] = new Array<boolean>(n).fill(false);
      for (let i: number = 0; i < transports.length; ++i) {
        const t: ITransport = transports[i]!;
        if (t.done) continue;
        // One detour per arm still inside; the transport's depth is the
        // deepest of them, the progress the rule below reads.
        const found: IHumanArmTrajectoryDetour[] = t.detour(
          x,
          reading,
          t.laid.ratios,
          t.region,
        );
        if (found.length === 0) {
          transports[i] = { ...t, done: true };
          continue;
        }
        const depth: number = Math.max(
          0,
          ...found.map((d: IHumanArmTrajectoryDetour): number => d.depth),
        );
        const taken: boolean = t.depth === undefined || depth < t.depth;
        const detours: readonly IHumanArmTrajectoryDetour[] = taken
          ? [...t.detours, ...found]
          : t.detours.slice(0, t.detours.length - t.last);
        const again: ITransport = {
          ...t,
          detours,
          laid: t.lay(x, detours, t.laid.pace),
          ...(taken
            ? {
                region:
                  t.depth === undefined
                    ? t.region
                    : Math.min(
                        HUMAN_ARM_DETOUR_MAX_REGION,
                        t.region * HUMAN_ARM_DETOUR_REGION_GROWTH,
                      ),
                depth,
                last: found.length,
              }
            : { done: true }),
        };
        transports[i] = again;
        x = laidInto(x, again);
        if (t.from + 1 < t.to) laid.fill(true, t.from + 1, t.to);
        moved = true;
      }
      if (!moved) break;
      reading = evaluate(x, { reading, laid });
    }
    const worst: HumanArmTrajectoryModel.IEvaluation["worst"] = reading.worst;
    const played: number[][][] = x;
    let rates: IHumanArmTrajectoryKnotRates | undefined;
    let trajectories: IAdmitted["trajectories"] | undefined;
    function prepareRates(): IHumanArmTrajectoryKnotRates {
      return (rates ??= prepareBoundedHumanArmKnotRates(context)(played));
    }
    return {
      get trajectories(): IAdmitted["trajectories"] {
        return (trajectories ??= read.arms.map(
          (
            _: HumanArmTrajectory.IArm,
            a: number,
          ): IAutoMovieMotionHumanArmTrajectory.Trajectory =>
            prepareHumanArmTrajectoryPlayback(
              context.setups,
              context.times,
              played,
              a,
              prepareRates(),
            ),
        ));
      },
      admitted: worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE,
      refused: worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE ? "" : worst.term,
      read: {
        problem: read,
        of,
        context,
        evaluate,
        x,
        get rates(): IHumanArmTrajectoryKnotRates {
          return prepareRates();
        },
        evaluation: reading,
      },
    };
  }
}

/*
 * A transport of the trajectory, the reach or the return, as it is laid.
 */
interface ITransport {
  /*
   * Its first waypoint.
   */
  from: number;

  /*
   * Its last waypoint.
   */
  to: number;

  /*
   * Lays it.
   */
  lay: ReturnType<typeof prepareHumanArmTrajectoryLay>;

  /*
   * Finds the detours of its deepest waypoints.
   */
  detour: ReturnType<typeof prepareHumanArmTrajectoryDetour>;

  /*
   * The detours laid on it.
   */
  detours: readonly IHumanArmTrajectoryDetour[];

  /*
   * How it is laid.
   */
  laid: IHumanArmTrajectoryLayTransport;

  /*
   * The largest change of any coordinate its next detour may make.
   */
  region: number;

  /*
   * How deep it lay before its last detours; none before the first.
   */
  depth?: number;

  /*
   * How many of its detours its last round laid.
   */
  last: number;

  /*
   * Whether its detours are over.
   */
  done: boolean;
}

/*
 * The trajectory's coordinates with a transport's own waypoints as it lays
 * them.
 */
function laidInto(
  x: readonly (readonly (readonly number[])[])[],
  { from, to, laid: { poses } }: ITransport,
): number[][][] {
  return x.map((arm: readonly (readonly number[])[], a: number): number[][] =>
    arm.map((row: readonly number[], k: number): number[] =>
      poses !== undefined && k > from && k < to
        ? poses[a]![k - from - 1]!
        : [...row],
    ),
  );
}

/*
 * The fastest of a hold's own motion, metres a second: the bounded probes of the
 * arm on its sites, waypoint by waypoint.
 */
function holdPace(
  context: HumanArmTrajectoryModel.IContext,
  x: readonly (readonly (readonly number[])[])[],
  first: number,
  last: number,
): number {
  let most: number = 0;
  if (first >= last) return most;
  for (let a: number = 0; a < x.length; ++a) {
    const place: ReturnType<typeof preparePlaceHumanArm> =
      preparePlaceHumanArm(context.setups[a]!, false);
    const placed: (IAutoMovieMotionHumanArmGeometry.IPlaced | undefined)[] = x[
      a
    ]!
      .slice(first, last + 1)
      .map(
        (
          v: readonly number[],
          i: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced | undefined =>
          v.length === 0
            ? undefined
            : place(context.frames[a]![first + i]!)(v),
      );
    for (let k: number = first + 1; k <= last; ++k) {
      const before: IAutoMovieMotionHumanArmGeometry.IPlaced | undefined =
        placed[k - 1 - first];
      const after: IAutoMovieMotionHumanArmGeometry.IPlaced | undefined =
        placed[k - first];
      if (before === undefined || after === undefined) continue;
      const travel: ReturnType<typeof prepareReadHumanArmTravelStep> =
        prepareReadHumanArmTravelStep(
          context.frames[a]![k - 1]!,
          context.frames[a]![k]!,
        );
      for (const p of HUMAN_ARM_TRAJECTORY_SPEED)
        most = Math.max(
          most,
          AutoMovieEngineVector3.length(
            travel(before.probes[p]![0], after.probes[p]![0]),
          ) /
            (context.times[k]! - context.times[k - 1]!),
        );
    }
  }
  return most;
}

/*
 * The speed a stretch of the trajectory may move at, metres a second, from its
 * law's own pace.
 */
function preparePaced(
  widest: number,
  tempo: number,
): (pace: number) => number {
  const otherwise: number = widest > 0 ? widest : Infinity;
  // Replanning gives this path more seconds, so the law's pace continues
  // to read the original seconds (current seconds / tempo).
  return (pace: number): number =>
    Math.max(
      (pace > 0 ? pace : otherwise) * tempo,
      HumanArmTrajectoryModel.ENVELOPE,
    );
}

/*
 * The speed bound at a second: the reach's before the hold, the hold's on it and
 * the return's from its end.
 */
function prepareSpeed(
  start: number,
  end: number,
  reach: number,
  hold: number,
  back: number,
): (t: number) => number {
  return (t: number): number => (t < start ? reach : t < end ? hold : back);
}

/*
 * The detours a laid trajectory's transports are laid round at most, each round one
 * per transport at its deepest waypoint: the detour is the pairs'
 * linearisation, so a pair nonlinear past it is met by the next round, and a
 * trajectory still inside a shape after them is the optimiser's seed
 * (provisional).
 */
const DETOURS: number = 10;
