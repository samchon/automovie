import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanAuditTangle,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangle } from "../../audit/internal/AutoMovieMotionHumanAuditTangle";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../internal/arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "../../internal/limb-swivel/ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { TrajectoryLimbSwivelKnotsRates } from "../../internal/limb-swivel/TrajectoryLimbSwivelKnotsRates";
import {
  prepareTrajectoryLimbSwivelKnotsBetween,
} from "../../internal/limb-swivel/prepareTrajectoryLimbSwivelKnotsBetween";
import {
  prepareTrajectoryLimbSwivelKnotsRates as trajectoryLimbSwivelKnotsRates,
} from "../../internal/limb-swivel/prepareTrajectoryLimbSwivelKnotsRates";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFitHumanLimb } from "../../internal/arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * Arms that hold a moving control (a tiller, a scull's handle) through a span,
 * placed in closed form from fits at the span's own instants.
 *
 * Each arm is fitted once at each instant the law names (a stroke's catch and
 * finish, a tack's foot changes): the first on its own and each later one
 * continuing the one before (`IAutoMovieSwivelNear`), so the arm keeps its bend
 * branch and elbow side. Between them its swivel and forearm twist follow the
 * minimum-jerk path through those fits (Flash and Hogan 1985,
 * `trajectoryLimbSwivelKnots`). The law writes that seed on the arm's goal
 * (`IAutoMovieHumanLimbGoal.seed`), so the display and every audit place the
 * arm there in closed form (`refitHumanPosture`), one arm for all of them, with
 * no fit searched per sample, as ozz-animation's `IKTwoBoneJob` places a chain
 * from its target and pole alone (744eb9d,
 * `src/animation/runtime/ik_two_bone_job.cc`). The placement reads no bend hint,
 * since the swivel is given (`fitHingedChainAt`), so a sample's goal needs none
 * of the law's elbow search.
 *
 * The fits are made in order when the law's plan is made, so a read only
 * evaluates them and gives the same arm in any order. Each fit, and the arm
 * between fits, is read against the arm's own body (`prepare`, `clear`)
 * before any second is shown.
 */
export namespace AquaticHeld {
  /*
   * What the arms are fitted from.
   */
  export interface IProps {
    /*
     * The performer's body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The law's posture at a second, every held arm's goal on its control.
     */
    posture: (t: number) => IAutoMovieMotionHumanPosture;

    /*
     * The held arms.
     */
    sides: readonly AutoMovieHumanSide[];

    /*
     * The instants fitted, seconds from the plan's start, ascending.
     */
    instants: readonly number[];

    /*
     * Whether the span repeats: its last instant is its first again, one
     * period on, and takes the first fit's arm, so a replay wraps without a
     * step.
     */
    loop?: boolean;

    /*
     * The arm that passes beneath the other where two held hands cross (a
     * sculler's right, under the leading left): after both arms are fitted
     * as a pair, it is fitted again on the pose with the other arm placed,
     * which it keeps clear of (`fitHumanLimb`). None when
     * absent.
     */
    beneath?: AutoMovieHumanSide;

    /*
     * The law's posture at a second as a sample reads it, each held arm's goal
     * without the elbow place its seed makes unread; `posture` when absent.
     */
    shown?: (t: number) => IAutoMovieMotionHumanPosture;
  }

  /*
   * The arms' prepared hold.
   */
  export interface IHeld {
    /*
     * Each held arm's seed at a second inside the span; the first instant's
     * before it and the last's after it.
     */
    seeds: (
      t: number,
    ) => Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>>;

    /*
     * Each instant's fitted pose, the arms as their seeds place them.
     */
    readings: readonly IReading[];

    /** Verify fitted and additional poses against the prepared clearance. */
    clear(readings: readonly IReading[], fix: string): void;
  }

  /*
   * A pose the clearance reading reads (`clear`).
   */
  export interface IReading {
    /*
     * The time, in seconds from the plan's start.
     */
    time: number;

    /*
     * The pose there.
     */
    pose: IAutoMoviePose;
  }

  /*
   * Fit the held arms at the instants and prepare the seeds between them.
   *
   * The instants are refined where the closed-form arm needs it, as AutoKnots
   * keeps the knots at a path's own instants and adds others only where the
   * required bound fails (Vitenti et al. 2024): the bound here is the
   * clearance the tangle audit reads (`clear`). Each interval between two fits
   * is read at its middle on the arm its seeds place there; an interval whose
   * middle passes an arm into the body is cut there by one more fit,
   * continuing the fit before it, and its halves are read the same way, down
   * to the frame step (`HUMAN_ARM_TRAJECTORY_STEP`). A middle still
   * failing at that step is kept among the readings, which `clear` then
   * refuses.
   * Parameter props: The body, the law's posture, the arms and the instants.
   * Returns: The seeds at any second and the poses read.
   */
  export function prepare(props: IProps): IHeld {
    const { body, sides, instants, loop }: IProps = props;
    const limbs: readonly AutoMovieHumanLimb[] = sides.map(
      (side: AutoMovieHumanSide): AutoMovieHumanLimb => `${side}Arm`,
    );
    const under: AutoMovieHumanLimb | undefined =
      props.beneath === undefined ? undefined : `${props.beneath}Arm`;
    const shown: (t: number) => IAutoMovieMotionHumanPosture =
      props.shown ?? props.posture;
    const arms: readonly RegExp[] = patterns(sides);
    const resolve = prepareResolveHumanPosture(body);
    const refitUnder =
      under === undefined ? undefined : prepareFitHumanLimb(body, under);

    // One fit at a second, continuing the knot before it.
    function fit(
      t: number,
      before: ITrajectoryLimbSwivelKnotsSwivelKnot | undefined,
    ): { knot: ITrajectoryLimbSwivelKnotsSwivelKnot; reading: IReading } {
      const near: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> =
        {};
      for (const limb of limbs) {
        const seed: IAutoMovieSwivelSeed | undefined = before?.seeds[limb];
        if (seed === undefined) continue;
        near[limb] = {
          ...seed,
          tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
        };
      }
      const posture: IAutoMovieMotionHumanPosture = props.posture(t);
      const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded = resolve(
        posture,
        { near },
      );
      const goal: IAutoMovieHumanLimbGoal | undefined =
        under === undefined ? undefined : posture.limbs[under];
      if (
        under !== undefined &&
        refitUnder !== undefined &&
        goal !== undefined
      ) {
        const paired: IAutoMovieSwivelSeed | null | undefined =
          solved.seeds[under];
        const refit: IAutoMovieSeededChainFit = refitUnder(
          solved.pose,
          goal,
          ["left", "right"],
          undefined,
          near[under] ??
            (paired === undefined || paired === null
              ? undefined
              : {
                  ...paired,
                  tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
                }),
        );
        solved.pose = refit.pose;
        solved.seeds[under] = refit.seed;
      }
      const seeds: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>> =
        {};
      for (const limb of limbs) {
        const seed: IAutoMovieSwivelSeed | null | undefined =
          solved.seeds[limb];
        if (seed === undefined || seed === null)
          throw new Error(
            `The ${limb}'s fit on its control at ${t} s places no hinged chain`,
          );
        seeds[limb] = seed;
      }
      return {
        knot: {
          time: t,
          seeds,
          held: limbs,
        },
        reading: { time: t, pose: solved.pose },
      };
    }

    const knots: ITrajectoryLimbSwivelKnotsSwivelKnot[] = [];
    const readings: IReading[] = [];
    instants.forEach((t: number, i: number): void => {
      if (loop === true && i === instants.length - 1 && i > 0) {
        knots.push({ ...knots[0]!, time: t });
        return;
      }
      const fitted = fit(t, knots.at(-1));
      knots.push(fitted.knot);
      readings.push(fitted.reading);
    });

    // Whether the interval between a knot and the next was read, by the
    // knot's place; a cut replaces its interval by its two halves.
    const read: boolean[] = knots.slice(1).map((): boolean => false);
    const tangled: ReturnType<typeof prepareDeepest> = prepareDeepest(
      body,
      arms,
    );
    const clear: IHeld["clear"] = prepareClear(tangled);
    for (;;) {
      const seedsAt: IHeld["seeds"] = prepareSeeds(
        knots,
        trajectoryLimbSwivelKnotsRates(knots, limbs),
      );
      const cut: number[] = [];
      for (let i: number = 0; i + 1 < knots.length; ++i) {
        if (read[i] === true) continue;
        read[i] = true;
        const start: number = knots[i]!.time;
        const end: number = knots[i + 1]!.time;
        const middle: number = (start + end) / 2;
        const reading: IReading = {
          time: middle,
          pose: resolve(seeded(shown(middle), seedsAt(middle))).pose,
        };
        if (tangled(reading.pose) === undefined) continue;
        if (end - start < 2 * HUMAN_ARM_TRAJECTORY_STEP) readings.push(reading);
        else cut.push(i);
      }
      if (cut.length === 0) return { readings, seeds: seedsAt, clear };
      for (const i of cut.reverse()) {
        const middle: number = (knots[i]!.time + knots[i + 1]!.time) / 2;
        const fitted = fit(middle, knots[i]);
        knots.splice(i + 1, 0, fitted.knot);
        read.splice(i, 1, false, false);
        readings.push(fitted.reading);
      }
    }
  }

  /*
   * A posture with each held arm's goal carrying its seed; an arm the posture
   * writes no goal for is left as it is.
   * Parameter posture: The posture.
   * Parameter seeds: The seeds (`IHeld.seeds`).
   * Returns: The posture.
   */
  export function seeded(
    posture: IAutoMovieMotionHumanPosture,
    seeds: Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>>,
  ): IAutoMovieMotionHumanPosture {
    const goals: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    if (seeds.leftArm !== undefined && goals.leftArm !== undefined)
      goals.leftArm = { ...goals.leftArm, seed: seeds.leftArm };
    if (seeds.rightArm !== undefined && goals.rightArm !== undefined)
      goals.rightArm = { ...goals.rightArm, seed: seeds.rightArm };
    return { ...posture, limbs: goals };
  }

  /*
   * The seeds at a second between the fitted knots: the first knot's before it
   * and the last's after it.
   */
  function prepareSeeds(
    knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[],
    rates: readonly TrajectoryLimbSwivelKnotsRates[],
  ): IHeld["seeds"] {
    const index = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      knots.length,
      (i) => knots[i]!.time,
    );
    const intervals = knots
      .slice(0, -1)
      .map((knot, i) =>
        prepareTrajectoryLimbSwivelKnotsBetween(
          knot,
          knots[i + 1]!,
          rates[i]!,
          rates[i + 1]!,
        ),
      );
    return (
      t: number,
    ): Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> => {
      const i: number = Math.max(0, index(t) - 1);
      return i + 1 === knots.length || t <= knots[0]!.time
        ? knots[i]!.seeds
        : intervals[i]!(t);
    };
  }

  /*
   * Refuse a hold whose arm passes into its own body at an instant its closed
   * form is decided. The reading is the tangle audit's own, one pose at a time
   * (`AutoMovieMotionHumanAuditTangle.pose`): the same colliders, the same
   * reference depths and the same limit, the skin's give (`BUILT`), so an arm
   * admitted at these instants reads clear there in the verdict. A failing
   * instant refuses rather than hands its stretch to the arm planner, whose
   * optimised end would not meet the seeded hold.
   * Parameter body: The body.
   * Parameter sides: The held arms.
   * Parameter readings: The poses read.
   * Parameter fix: What the author changes when an arm does not clear.
   */
  function prepareClear(
    tangled: ReturnType<typeof prepareDeepest>,
  ): IHeld["clear"] {
    return (readings: readonly IReading[], fix: string): void => {
      for (const { time, pose } of readings) {
        const worst: IAutoMovieMotionHumanAuditTangle.IPair | undefined =
          tangled(pose);
        if (worst !== undefined)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "clearance",
            value: {
              seconds: time,
              a: worst.a,
              b: worst.b,
              depth: worst.depth,
            },
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: AutoMovieEngineFilmTolerance.SELF,
              unit: "m",
            },
            reason: `the ${worst.a} lies ${(worst.depth * 1000).toFixed(1)} mm in the ${worst.b} at ${time.toFixed(3)} s while the hand holds its control`,
            fix,
          });
      }
    };
  }
}

/*
 * The bones of each held arm: its chain and its hand's digits.
 */
function patterns(sides: readonly AutoMovieHumanSide[]): RegExp[] {
  return sides.map(
    (side: AutoMovieHumanSide): RegExp =>
      new RegExp(
        `^${side}(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)`,
      ),
  );
}

/*
 * The deepest pair of a pose's tangle reading with a held arm's segment in
 * it, past the audit's limit (`AquaticHeld.clear`); none when every held arm
 * clears.
 */
function prepareDeepest(
  body: IAutoMovieMotionHumanBody,
  arms: readonly RegExp[],
): (
  pose: IAutoMoviePose,
) => IAutoMovieMotionHumanAuditTangle.IPair | undefined {
  const bonesOf = preparePoseBones(body);
  const measure = AutoMovieMotionHumanAuditTangle.preparePose(body);
  const member: boolean[] = [];
  for (const bone of Object.keys(
    AutoMovieEngineBoneIndex,
  ) as AutoMovieHumanoidBone[])
    member[AutoMovieEngineBoneIndex[bone]] = arms.some((arm) => arm.test(bone));
  return (
    pose: IAutoMoviePose,
  ): IAutoMovieMotionHumanAuditTangle.IPair | undefined => {
    let worst: IAutoMovieMotionHumanAuditTangle.IPair | undefined;
    for (const pair of measure(bonesOf(pose)))
      if (
        pair.depth > AutoMovieEngineFilmTolerance.SELF &&
        (worst === undefined || pair.depth > worst.depth) &&
        (member[AutoMovieEngineBoneIndex[pair.a]] ||
          member[AutoMovieEngineBoneIndex[pair.b]])
      )
        worst = pair;
    return worst;
  };
}
