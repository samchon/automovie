import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMath,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBendLower,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanBalanceSupport } from "../../balance-reading/prepareHumanBalanceSupport";
import { BEND_LOWER_STOOP_BACK } from "../../bend-lowering/BEND_LOWER_STOOP_BACK";
import { THIGH } from "../../bend-lowering/THIGH";
import { TRUNK } from "../../bend-lowering/TRUNK";
import { choose as bendChoose } from "../../bend-lowering/bend/choose";
import { prepareBendLowerLower } from "../../bend-lowering/prepareBendLowerLower";
import { prepareBendLowerPitch } from "../../bend-lowering/prepareBendLowerPitch";
import { prepareBendLowerStance } from "../../bend-lowering/prepareBendLowerStance";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { preparePose as autoMovieMotionHumanAuditTanglePreparePose } from "../../collider-audit/auto-movie-motion-human-audit-tangle/preparePose";
import { WALK_FROUDE } from "../../gait-admission/WALK_FROUDE";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { walkWalking } from "../../locomotion/walkWalking";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import { STATURE as PICK_UP_ADJUST_STATURE } from "../pick-up-adjust/STATURE";
import { STEP as PICK_UP_ADJUST_STEP } from "../pick-up-adjust/STEP";
import { STEPPING as PICK_UP_ADJUST_STEPPING } from "../pick-up-adjust/STEPPING";
import { prepareHumanGripBones } from "../prepareHumanGripBones";
import type { IStance as IPickUpPostureStance } from "./IStance";
import { STAGGER } from "./STAGGER";
import { prepareLateral } from "./prepareLateral";

/**
 * The standing body lowered toward a wrist's place over the stance's free
 * freedoms, when the bend law's own key folds the trunk into the thighs or
 * leaves the arm in them: the reaching side's foot set back, the strategy's
 * depth, and the trunk inclined toward the reaching side, each over its coarse
 * ladder (`STAGGER`), with the least inclination that brings the shoulder
 * within reach (`bendLowerPitch`). A key is offered only where it keeps the
 * trunk out of the thighs and every other segment outside the reaching arm out
 * of another within the tangle audit's skin, keeps both feet on their goals,
 * and keeps the centre of mass over the base of support: whole-body reaching
 * apportions the movement among the legs, the trunk and the arm under the hand
 * on its target and the centre of mass over the feet (Sha and Thomas 2011,
 * arXiv:1108.1940). The set-back foot leaves and lands as an adjustment step's
 * does (`pickUpAdjustStepped`).
 * Parameter context: The action's context; its entry is the standing body.
 * Parameter side: The reaching arm.
 * Parameter aim: The wrist's place, world metres.
 * Parameter reach: How near the shoulder must come to it, metres.
 * Returns: The admitted stances in the ladders' order, at most
 * `STAGGER.probes`; then the refusal that counts what the keys tried broke.
 */
export function* staggered(
  context: IAutoMovieMotionHumanActionContext<object>,
  side: AutoMovieHumanSide,
  aim: IAutoMovieVector3,
  reach: number,
): Generator<
  IPickUpPostureStance,
  IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
  undefined
> {
  const body: IAutoMovieMotionHumanActionContext<object>["body"] = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const complete: ReturnType<typeof prepareBendLowerStance> =
    prepareBendLowerStance(body, context.entry);
  const upright: IAutoMovieMotionHumanPosture = complete(entry);
  const leg: `${AutoMovieHumanSide}Leg` = `${side}Leg`;
  const backward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: entry.yaw,
  })({ x: 0, y: 0, z: -1 });
  const longest: number =
    (PICK_UP_ADJUST_STEP * body.measure.stature) / PICK_UP_ADJUST_STATURE;
  const clearance: number =
    walkWalking(WALK_FROUDE.normal).lift * body.measure.hipHeight;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const timeOf: ReturnType<
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerkTime
  > = AutoMovieCoreMotionSampling.prepareMinimumJerkTime();

  // The law's strategy for the place first, then the others.
  const strategies: readonly Strategy[] =
    bendChoose(body, aim, "auto") === "semiSquat"
      ? ["semiSquat", "squat", "stoop"]
      : ["stoop", "semiSquat", "squat"];
  const pitchOf: Record<Strategy, ReturnType<typeof prepareBendLowerPitch>> = {
    stoop: prepareBendLowerPitch(body, side, "stoop"),
    semiSquat: prepareBendLowerPitch(body, side, "semiSquat"),
    squat: prepareBendLowerPitch(body, side, "squat"),
  };
  const lowers: Record<Strategy, ReturnType<typeof prepareBendLowerLower>> = {
    stoop: prepareBendLowerLower(body, "stoop"),
    semiSquat: prepareBendLowerLower(body, "semiSquat"),
    squat: prepareBendLowerLower(body, "squat"),
  };
  // Each strategy's own balance shift (`bendLowerSolve`).
  const leans: Record<Strategy, number> = {
    stoop: BEND_LOWER_STOOP_BACK * body.measure.stature,
    semiSquat: 0,
    squat: 0,
  };

  // The trunk inclined toward the reaching side: toward the side whose
  // shoulder lies off the hips (`bendLowerLateralTilt`).
  const law: number = prepareLateral(context, side)(aim);
  const toward: number = Math.sign(
    body.rest[AutoMovieCoreBoneIndex.hips]!.x -
      body.rest[
        side === "left"
          ? AutoMovieCoreBoneIndex.leftUpperArm
          : AutoMovieCoreBoneIndex.rightUpperArm
      ]!.x,
  );

  // The static checks on a key's displayed bones.
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const pairsOf: ReturnType<typeof autoMovieMotionHumanAuditTanglePreparePose> =
    autoMovieMotionHumanAuditTanglePreparePose(body);
  const supportOf: ReturnType<typeof prepareHumanBalanceSupport> =
    prepareHumanBalanceSupport(body);
  const hullOf: ReturnType<typeof AutoMovieCoreMath.prepareConvexHull2D> =
    AutoMovieCoreMath.prepareConvexHull2D();
  // The reaching arm's segments: the grasp, not the lowering, places them.
  const digits: ReturnType<typeof prepareHumanGripBones> =
    prepareHumanGripBones(side);
  const reaching: ReadonlySet<AutoMovieHumanoidBone> = new Set<AutoMovieHumanoidBone>([
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
    ...(["Thumb", "Index", "Middle", "Ring", "Little"] as const).flatMap(
      (digit) => digits(digit),
    ),
  ]);

  // What the keys tried broke, for the refusal when none is admitted.
  let tried: number = 0;
  let missed: number = 0;
  let folded: number = 0;
  let tangled: number = 0;
  let lifted: number = 0;
  let unbalanced: number = 0;
  let least: { fold: number; label: string } | undefined;
  let offered: number = 0;
  for (const rung of STAGGER.steps) {
    const set: number = rung * longest;
    if (set > 0 && upright.limbs[leg] === undefined) break;
    const placed: IAutoMovieMotionHumanPosture = moved(upright, set, 1);
    for (const strategy of strategies)
      for (const depth of STAGGER.depths)
        for (const added of STAGGER.laterals) {
          ++tried;
          const lateral: number = law + toward * added;
          const solved: ReturnType<ReturnType<typeof prepareBendLowerPitch>> =
            pitchOf[strategy](
              placed,
              aim,
              leans[strategy],
              reach,
              undefined,
              lateral,
              depth,
            );
          if (!solved.success) {
            ++missed;
            continue;
          }
          const pitch: number = solved.value;
          const key: IAutoMovieMotionHumanPosture = lowers[strategy](
            placed,
            pitch,
            depth,
            leans[strategy] * Math.sin((pitch * Math.PI) / 180),
            lateral,
          );
          const bones: IAutoMovieResolvedBones = posed(resolve(key).pose);
          let fold: number = 0;
          let other: number = 0;
          for (const pair of pairsOf(bones))
            if (
              (TRUNK[pair.a] === true && THIGH[pair.b] === true) ||
              (TRUNK[pair.b] === true && THIGH[pair.a] === true)
            )
              fold = Math.max(fold, pair.depth);
            else if (!reaching.has(pair.a) && !reaching.has(pair.b))
              other = Math.max(other, pair.depth);
          const off: number = Math.max(
            footOff(bones, key, "left"),
            footOff(bones, key, "right"),
          );
          const support: IAutoMovieMotionHumanBalance.ISupport = supportOf(key);
          const hull: IAutoMovieVector3[] = hullOf(support.points);
          const balanced: boolean =
            hull.length >= 3 &&
            AutoMovieCoreMath.preparePointInHull(hull)(support.centre);
          if (off > AutoMovieCoreFilmTolerance.REFINEMENT) ++lifted;
          else if (!balanced) ++unbalanced;
          else if (fold > AutoMovieCoreFilmTolerance.SELF) {
            ++folded;
            if (least === undefined || fold < least.fold)
              least = {
                fold,
                label: `a ${strategy} at ${(depth * 100).toFixed(0)} percent of its depth, the ${side} foot set ${(set * 1000).toFixed(0)} mm back, inclined ${lateral.toFixed(0)} degrees`,
              };
          } else if (other > AutoMovieCoreFilmTolerance.SELF) ++tangled;
          else {
            yield stance(key, set, strategy, pitch, depth, lateral);
            if (++offered >= STAGGER.probes) return refused();
          }
        }
  }
  return refused();

  /**
   * The body with the reaching side's foot set back a share of the way down:
   * it leaves and lands as an adjustment step's foot does, lifted by the
   * walk's mid-swing clearance.
   */
  function moved(
    posture: IAutoMovieMotionHumanPosture,
    set: number,
    ratio: number,
  ): IAutoMovieMotionHumanPosture {
    const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[leg];
    if (set <= 0 || ratio <= 0 || goal === undefined) return posture;
    const u: number = Math.min(
      1,
      Math.max(
        0,
        (timeOf(ratio) - PICK_UP_ADJUST_STEPPING[0]) /
          (PICK_UP_ADJUST_STEPPING[1] - PICK_UP_ADJUST_STEPPING[0]),
      ),
    );
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      goal.point,
      backward,
      set * share(u),
    );
    const stepped: IAutoMovieHumanLimbGoal = {
      ...goal,
      point: { ...point, y: point.y + clearance * Math.sin(Math.PI * u) },
    };
    return {
      ...posture,
      limbs:
        side === "left"
          ? { ...posture.limbs, leftLeg: stepped }
          : { ...posture.limbs, rightLeg: stepped },
    };
  }

  /**
   * How far a foot is shown from its goal, metres.
   */
  function footOff(
    bones: IAutoMovieResolvedBones,
    key: IAutoMovieMotionHumanPosture,
    foot: AutoMovieHumanSide,
  ): number {
    const goal: IAutoMovieHumanLimbGoal | undefined =
      key.limbs[foot === "left" ? "leftLeg" : "rightLeg"];
    return goal === undefined
      ? 0
      : AutoMovieCoreVector3.distance(
          bones[
            foot === "left"
              ? AutoMovieCoreBoneIndex.leftFoot
              : AutoMovieCoreBoneIndex.rightFoot
          ]!.worldPosition,
          goal.point,
        );
  }

  /**
   * The admitted key as a stance, lowered and stepped a share of the way.
   */
  function stance(
    key: IAutoMovieMotionHumanPosture,
    set: number,
    strategy: Strategy,
    pitch: number,
    depth: number,
    lateral: number,
  ): IPickUpPostureStance {
    const lower: IPickUpPostureStance["lower"] = (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanPosture =>
      ratio === 0
        ? posture
        : lowers[strategy](
            moved(complete(posture), set, ratio),
            pitch * ratio,
            depth * ratio,
            leans[strategy] * Math.sin((pitch * ratio * Math.PI) / 180),
            lateral,
          );
    return {
      posture: key,
      at: (ratio: number): IAutoMovieMotionHumanPosture =>
        ratio === 0 ? entry : lower(upright, ratio),
      lower,
      ...(set > 0
        ? {
            step: {
              side,
              off: PICK_UP_ADJUST_STEPPING[0],
              on: PICK_UP_ADJUST_STEPPING[1],
            },
          }
        : {}),
    };
  }

  /**
   * The count of what the keys tried broke.
   */
  function refused(): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return refuseHumanMotion({
      kind: "reach",
      axis: "stance",
      value: least?.fold ?? null,
      feasible: {
        kind: "range",
        minimum: null,
        maximum: AutoMovieCoreFilmTolerance.SELF,
        unit: "m",
      },
      reason: `${context.subject}: of ${tried} staggered lowerings toward the ${side} wrist's place ${aim.y.toFixed(3)} m high, ${missed} leave it beyond ${reach.toFixed(3)} m of the shoulder, ${lifted} pull a foot off its place, ${unbalanced} leave the centre of mass off the feet, ${folded} fold the trunk into the thighs${least === undefined ? "" : ` (the least ${(least.fold * 1000).toFixed(1)} mm, ${least.label})`}, ${tangled} pass another segment into the body, and ${offered} were searched for a grasp`,
      fix: "step closer to the prop first, or set it higher",
    }, context.entry.time, aim);
  }
}

/**
 * A strategy the bend law solves.
 */
type Strategy = IAutoMovieMotionHumanBendLower.ISolved["strategy"];
