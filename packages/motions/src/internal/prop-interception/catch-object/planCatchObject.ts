import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbGoalAxisRange,
  IAutoMovieMotionClock,
  IAutoMovieMotionContactFreedomSphere,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanEvaluation,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPlacedAction,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanVariation,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanDominance } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanVariation } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { STEP as HUMAN_SEGMENT_CLOCK_STEP } from "../../action-placement/human-segment-clock/STEP";
import { readPreparedHumanPlan } from "../../action-preparation/readPreparedHumanPlan";
import { prepareHumanArmMoveMove } from "../../arm-motion-phrases/prepareHumanArmMoveMove";
import { prepareHumanArmTargetOrigin } from "../../arm-targeting/prepareHumanArmTargetOrigin";
import { trajectoryArmAtPace } from "../../arm-trajectory/trajectoryArmAtPace";
import { prepareHumanTimingAimed } from "../../authored-motion-timing/prepareHumanTimingAimed";
import type { IPreparedBall } from "../../ballStrike/human-ball/IPreparedBall";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { readHumanBone } from "../../body-kinematics/readHumanBone";
import { prepareHumanContactFreedomCone } from "../../contact-freedom/prepareHumanContactFreedomCone";
import { prepareHumanHandTarget } from "../../hand-kinematics/prepareHumanHandTarget";
import { halfBreadth as humanHandHalfBreadth } from "../../hand-placement/human-hand/halfBreadth";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { humanBaseUnder } from "../../partner-contact/humanBaseUnder";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { composeMotionHumanAction } from "../../phase-clock/composeMotionHumanAction";
import { prepareMotionClock } from "../../phase-clock/prepareMotionClock";
import { LEFT } from "../../reference-frames/LEFT";
import { ZERO } from "../../reference-frames/ZERO";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";
import type { ICatchObjectInterception } from "../ICatchObjectInterception";
import type { IHumanPalmOnSphereAxes } from "../IHumanPalmOnSphereAxes";
import type { IHumanPalmOnSpherePlace } from "../IHumanPalmOnSpherePlace";
import { catchObjectApproach } from "../catchObjectApproach";
import { humanPalmOnSphereAxes } from "../humanPalmOnSphereAxes";
import { humanPalmOnSphereResolutionOf } from "../humanPalmOnSphereResolutionOf";
import { prepareCatchGlovePocket } from "../prepareCatchGlovePocket";
import { prepareCatchObjectFingers } from "../prepareCatchObjectFingers";
import { prepareCatchSphereHandSupport } from "../prepareCatchSphereHandSupport";
import { prepareCatchSphereHandSupportIn } from "../prepareCatchSphereHandSupportIn";
import { prepareHumanPalmOnSpherePlace } from "../prepareHumanPalmOnSpherePlace";
import { CATCH_GIVE } from "./CATCH_GIVE";
import { CATCH_GIVE_TIME } from "./CATCH_GIVE_TIME";
import { CATCH_ROLLS } from "./CATCH_ROLLS";
import type { ICatchGrip } from "./ICatchGrip";
import type { ICatchPreferredPalm } from "./ICatchPreferredPalm";
import type { ICatchReceivePalm } from "./ICatchReceivePalm";
import { catchGloveOrigin } from "./catchGloveOrigin";
import { prepareCatchBall } from "./prepareCatchBall";
import { prepareCatchCarried } from "./prepareCatchCarried";
import { prepareCatchCarry } from "./prepareCatchCarry";
import { prepareCatchChestward } from "./prepareCatchChestward";
import { prepareCatchClock } from "./prepareCatchClock";
import { prepareCatchGave } from "./prepareCatchGave";
import { prepareCatchPocketPoint } from "./prepareCatchPocketPoint";

/**
 * Prepare a fitted reception and carry the ball into the hold.
 *
 * A staged capture supplies its own interception. Otherwise the plan reads
 * the original launch and finds the first instant the catch can meet it.
 */
export function planCatchObject(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCatchObject.IParams>,
  source: IAutoMovieMotionHumanPlacedAction,
  preparedBall: IPreparedBall,
  neutral: IAutoMovieMotionHumanPosture,
  interception?: ICatchObjectInterception,
): IAutoMovieResult<IAutoMovieMotionHumanCatchObject.IPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
  const arm: number = m.upperArm + m.forearm;
  const radius: number = preparedBall.geometry.radius;
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { ...neutral.root, y: 0 },
    yaw: neutral.yaw,
  };

  const approached: ReturnType<typeof catchObjectApproach> = interception === undefined
    ? catchObjectApproach(context, frame, arm, preparedBall, source)
    : { success: true as const, value: interception };
  if (!approached.success) return approached;
  const timing: ICatchObjectInterception = approached.value;
  const spherical: boolean = timing.sphereHands === true;
  const contact: number = timing.contact;
  // A staged overlay may meet the ball from a carrier such as an immersed
  // body. Read its shoulders and elbow geometry at the interception.
  const staged: ICatchObjectInterception["staged"] = timing.staged;
  const warnings: IAutoMovieMotionError[] = [...(approached.warnings ?? [])];
  function admit(times: ReadonlySet<number>): IAutoMovieResult<
    ReadonlyMap<number, IAutoMovieMotionHumanPosture>, IAutoMovieMotionError, null
  > {
    const observed: Map<number, IAutoMovieMotionHumanPosture> = new Map();
    if (staged === undefined) return { success: true, value: observed };
    const notices: IAutoMovieMotionError[] = [];
    const errors: IAutoMovieMotionError[] = [];
    for (const t of times) {
      const sample: ReturnType<typeof staged.observe> = staged.observe(t);
      notices.push(...(sample.warnings ?? []));
      if (sample.success) observed.set(t, sample.value);
      else errors.push(...sample.errors);
    }
    return errors.length === 0
      ? {
          success: true,
          value: observed,
          ...(notices.length ? { warnings: notices } : {}),
        }
      : {
          success: false,
          value: null,
          errors,
          ...(notices.length ? { warnings: notices } : {}),
        };
  }
  const lead: number = Math.min(HUMAN_SEGMENT_CLOCK_STEP, contact / 2);
  const entryTimes: ReadonlySet<number> = new Set(
    spherical
      ? [contact, contact - lead]
      : [
          contact,
          contact + HUMAN_SEGMENT_CLOCK_STEP,
          Math.max(0, contact - HUMAN_SEGMENT_CLOCK_STEP),
        ],
  );
  const entryRead: ReturnType<typeof admit> = admit(entryTimes);
  if (!entryRead.success) return withContactWarnings(entryRead, { warnings });
  const entered: ReadonlyMap<number, IAutoMovieMotionHumanPosture> = entryRead.value;
  warnings.push(...(entryRead.warnings ?? []));
  const prepared: ((t: number) => IAutoMovieMotionHumanPosture) | undefined = staged?.posture;
  const moving = prepared === undefined
    ? interception === undefined
      ? undefined
      : context.carrier
    : { posture: prepared };
  // The staged keys were checked at preparation. Playback remains a direct
  // read of the underlying motion at arbitrary film seconds.
  const landmark: ((t: number) => IAutoMovieMotionHumanPosture) | undefined =
    staged === undefined
      ? moving?.posture
      : (t: number): IAutoMovieMotionHumanPosture => entered.get(t)!;
  const standing: IAutoMovieMotionHumanPosture =
    interception === undefined
      ? neutral
      : (landmark?.(contact) ??
        (spherical ? context.entry.posture : neutral));
  const meet: IAutoMovieVector3 = timing.before(contact);
  const along: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(timing.speed);
  // The carrier the catch moves with, when it meets a placed flight: a
  // walking or swimming body carries the hands, the give and the ball it
  // holds with it (`carried`).
  const carried = prepareCatchCarried(
    context,
    moving,
    contact,
    spherical || prepared !== undefined ? standing : undefined,
  );
  // Measure the incoming flight relative to the point on the moving body
  // that receives it. Taking the rate on the incoming side also works when
  // contact coincides with the last instant of the carrier.
  const receptionSpeed: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
    if (!spherical || moving === undefined) return timing.speed;
    const before: number = contact - lead;
    return AutoMovieCoreVector3.subtract(
      timing.speed,
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.subtract(meet, carried(meet, before, landmark?.(before))),
        1 / lead,
      ),
    );
  })();
  // The way the ball arrives at the catcher: its velocity less the body's,
  // the carrier's root read over the shown pose's rate step
  // (`HumanSegmentClock.STEP`) either side of the contact, so a catcher
  // walking after a ball pushed ahead takes it on the side it closes on. A
  // standing catcher's is the ball's own.
  const arriving: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
    if (spherical)
      return AutoMovieCoreVector3.length(receptionSpeed) > 1e-9
        ? AutoMovieCoreVector3.normalize(receptionSpeed)
        : along;
    if (landmark === undefined) return along;
    const step: number = HUMAN_SEGMENT_CLOCK_STEP;
    const ahead: IAutoMovieVector3 = landmark(contact + step).root;
    const behind: IAutoMovieVector3 = landmark(
      Math.max(0, contact - step),
    ).root;
    const body: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.subtract(ahead, behind),
      1 / (contact + step - Math.max(0, contact - step)),
    );
    return AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(timing.speed, body),
    );
  })();
  const shoulderBones: readonly AutoMovieHumanoidBone[] = [
    "leftUpperArm",
    "rightUpperArm",
  ];
  const bones: IAutoMovieResolvedBones = preparePoseBones(
    body,
    shoulderBones,
  )(prepareResolveHumanPosture(body, shoulderBones)(standing).pose);
  const shoulders: IAutoMovieVector3 = AutoMovieCoreVector3.prepareLerp(
    bones[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
    bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
  )(0.5);
  const distance: number = AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(meet, shoulders),
  );
  if (distance > arm + m.hand + m.shoulderHalfWidth)
    return withContactWarnings(refuseHumanMotion({
      kind: "reach",
      axis: "partner",
      value: context.params.partner,
      reason: `the object passes ${distance.toFixed(2)} m from the shoulders, beyond the arms`,
      fix: "stand on the throw's path, or aim the throw at the catcher",
    }, context.offset + contact, meet), { warnings });

  const sides: AutoMovieHumanSide[] =
    (context.params.hands ?? "two") === "two"
      ? ["left", "right"]
      : [AutoMovieMotionHumanDominance.hand(context, context.params.hand)];
  const pocketRead: ReturnType<typeof prepareCatchGlovePocket> | undefined =
    context.params.glove === undefined
      ? undefined
      : prepareCatchGlovePocket(context, context.params.glove, sides);
  if (pocketRead?.success === false)
    return withContactWarnings(pocketRead, { warnings });
  const pocket: IAutoMovieVector3 | undefined = pocketRead?.value;
  // Time the longer approach in the carrier frame. The arm already has
  // a displayed pose at entry, often well below the receiving shoulder.
  const readHands: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    sides.map((side): AutoMovieHumanoidBone => `${side}Hand`),
  );
  const entryHands: IAutoMovieResolvedBones = readHands(context.entry.pose);
  // The give's length and time, this catcher's at this catch.
  const giveLength: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: CATCH_GIVE });
  const giveTime: IAutoMovieMotionHumanVariation.IQuantified =
    AutoMovieMotionHumanVariation.quantity(context, { range: CATCH_GIVE_TIME });
  const giveDirection: IAutoMovieVector3 = spherical ? arriving : along;
  // Each palm on the object's surface: from the sides with two hands, from
  // behind with one.
  const left: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: ZERO,
    yaw: spherical ? standing.yaw : frame.yaw,
  })(LEFT);
  const resolveBefore = prepareResolveHumanPosture(body);
  const pocketPoint = prepareCatchPocketPoint(pocket);
  const chestward = prepareCatchChestward(body, sides, radius);
  // Two palms side by side on the side the ball arrives into, thumbs
  // together, each turned off the ball's leading point across its path by
  // the angle at which a palm's half breadth spans the ball (sin α = e / r):
  // each palm's normal opposes the ball's velocity as far as the two hands
  // allow, so the ball moves into both palms at contact and recedes from
  // neither. Across is the catcher's left less its part along the path, or
  // the vertical's for a ball flying along the catcher's left.
  const across: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
    const stance: IAutoMovieVector3 = spherical
      ? AutoMovieCoreVector3.normalize(
          AutoMovieCoreVector3.subtract(
            bones[AutoMovieCoreBoneIndex.leftUpperArm]!.worldPosition,
            bones[AutoMovieCoreBoneIndex.rightUpperArm]!.worldPosition,
          ),
        )
      : left;
    const lateral: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      stance,
      AutoMovieCoreVector3.scale(
        arriving,
        AutoMovieCoreVector3.dot(stance, arriving),
      ),
    );
    if (AutoMovieCoreVector3.length(lateral) > 1e-9)
      return AutoMovieCoreVector3.normalize(lateral);
    const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    return AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(
        up,
        AutoMovieCoreVector3.scale(
          arriving,
          AutoMovieCoreVector3.dot(up, arriving),
        ),
      ),
    );
  })();
  // The least angle off the leading point a palm takes: where its half
  // breadth spans the ball; a hand without a solid takes the ball from the
  // side.
  const halfBreadths: Partial<Record<AutoMovieHumanSide, number>> = {};
  if (sides.length === 2)
    for (const side of sides) {
      const half: number | undefined = humanHandHalfBreadth(body, side);
      if (half !== undefined) halfBreadths[side] = half;
    }
  function spread(side: AutoMovieHumanSide): number {
    const half: number | undefined = halfBreadths[side];
    return half === undefined
      ? Math.PI / 2
      : Math.asin(Math.min(1, half / radius));
  }
  function beside(
    side: AutoMovieHumanSide,
    angle: number,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.scale(arriving, Math.cos(angle)),
      AutoMovieCoreVector3.scale(
        across,
        Math.sin(angle) * (side === "left" ? 1 : -1),
      ),
    );
  }
  const fingers = prepareCatchObjectFingers({
    body,
    standing,
    yaw: spherical ? standing.yaw : frame.yaw,
    radius,
    rolls: CATCH_ROLLS,
    pocketPoint,
  });
  // The hand's attitude at the chest-catch finish: its palm on the ball's
  // side across the catcher's left-right axis, where the ball is carried to
  // before the sternum, the fingers turned by the contact's own law there.
  function finished(
    side: AutoMovieHumanSide,
    shape: IAutoMovieMotionHumanHand.Shape,
    carried: IAutoMovieVector3,
    finger: ReturnType<typeof fingers>,
  ): IAutoMovieQuaternion {
    const outward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      left,
      side === "left" ? 1 : -1,
    );
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      carried,
      AutoMovieCoreVector3.scale(outward, radius),
    );
    return prepareHumanHandTarget(body, side, outward, {
      surface: "palm",
      shape,
      forward: finger(outward, carried),
      bend: "hang",
    })(standing, point).rotation;
  }
  // A fitted palm lies flat on the ball, its surface the palm solid's
  // calibrated support off it (`prepareCatchSphereHandSupport`). A bare
  // relaxed hand stands off it where its first part meets the ball, the
  // thumb standing proud of the palm toward it
  // (`prepareCatchSphereHandSupportIn`); a glove's pocket meets it by its
  // own correction (`prepareCatchGlovePocket`).
  const supports: Partial<Record<AutoMovieHumanSide, number>> = {};
  for (const side of sides) {
    const support: number | undefined = spherical
      ? prepareCatchSphereHandSupport(body, side)(radius)
      : context.params.glove !== undefined
        ? 0
        : (prepareCatchSphereHandSupportIn(body, side, "relaxed")(radius) ?? 0);
    if (support === undefined)
      return withContactWarnings(refuseHumanMotion({
        kind: "reach",
        axis: "ball",
        value: context.params.ball,
        reason: "the palm material has no measured tangent along its normal",
        fix: "use a catcher with an exterior palm surface for this ball",
      }, context.offset + contact, meet), { warnings }, pocketRead);
    supports[side] = support;
  }
  // A spherical reception centers each hand's rolling band halfway between
  // the first position that clears the other palm and the side of the ball.
  // At the first position there is room only toward the side. Centering the
  // band there spends part of it on the other palm and can exclude a wrist
  // attitude that keeps both hands in contact as they give with the ball.
  function preferred(
    side: AutoMovieHumanSide,
    finger: ReturnType<typeof fingers>,
  ): ICatchPreferredPalm {
    const first: number = spread(side);
    const nominal: IAutoMovieVector3 =
      sides.length === 2
        ? beside(side, spherical ? (first + Math.PI / 2) / 2 : first)
        : arriving;
    const outward: IAutoMovieVector3 = spherical
      ? reachablePalm(side, nominal)
      : nominal;
    const reach: number = radius + supports[side]!;
    const half: number | undefined = halfBreadths[side];
    const optical: number = spherical ? opticalBand(side) : 0;
    const band: number | undefined =
      spherical && half !== undefined
        ? Math.min(
            (Math.asin(Math.min(1, half / reach)) * 180) / Math.PI,
            optical,
          )
        : undefined;
    const movedDeg: number =
      (AutoMovieCoreVector3.angleBetween(nominal, outward) * 180) / Math.PI;
    const otherNominal: IAutoMovieVector3 | undefined =
      sides.length === 2
        ? beside(
            side === "left" ? "right" : "left",
            spherical
              ? (spread(side === "left" ? "right" : "left") + Math.PI / 2) / 2
              : spread(side === "left" ? "right" : "left"),
          )
        : undefined;
    const obliqueCap: number =
      movedDeg > optical + 1e-6 && otherNominal !== undefined
        ? Math.max(
            0,
            ((AutoMovieCoreVector3.angleBetween(outward, otherNominal) -
              2 * first) *
              90) /
              Math.PI,
          )
        : Math.max(0, optical - movedDeg);
    return {
      point: AutoMovieCoreVector3.add(
        meet,
        AutoMovieCoreVector3.scale(outward, reach),
      ),
      facing: AutoMovieCoreVector3.scale(outward, -1),
      forward: finger(outward, meet),
      ...(band === undefined
        ? {}
        : {
            band,
            incomingBand: Math.min(band, obliqueCap),
          }),
    };
  }
  // The hemisphere between the spanning angle and the side-on limit
  // leaves each hand its own side of the ball. If the preferred point is
  // outside the arm's link-and-palm reach, start at the nearest point in
  // that optical cap, before the trajectory checks fitted joint reach.
  function reachablePalm(
    side: AutoMovieHumanSide,
    nominal: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const shoulder: IAutoMovieVector3 =
      bones[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!.worldPosition;
    const local: IAutoMovieMotionHumanHand.IFrame =
      humanHandPrepareOffset(body, side, "palm", "flat")();
    const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      local.normal,
    );
    const depth: number = AutoMovieCoreVector3.dot(local.point, normal);
    const inset: number = AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.cross(local.point, normal),
    );
    const reach: number = radius + supports[side]!;
    const effectiveRadius: number = reach + depth;
    const wristRadius: number = Math.hypot(effectiveRadius, inset);
    const tangentAngle: number = Math.atan2(inset, effectiveRadius);
    const maxArm: number = armReach(side);
    const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      shoulder,
      meet,
    );
    const distance: number = AutoMovieCoreVector3.length(toward);
    if (distance <= 1e-9) return nominal;
    const unitToward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      toward,
      1 / distance,
    );
    const currentAngle: number = AutoMovieCoreVector3.angleBetween(
      nominal,
      unitToward,
    );
    const wristDistAt = (angle: number): number =>
      Math.sqrt(
        Math.max(
          0,
          distance * distance +
            wristRadius * wristRadius -
            2 * distance * wristRadius * Math.cos(angle - tangentAngle),
        ),
      );
    if (wristDistAt(currentAngle) <= maxArm) return nominal;
    const solveAngle = (targetArm: number): number => {
      const cosDelta: number =
        (distance * distance + wristRadius * wristRadius -
          targetArm * targetArm) /
        (2 * distance * wristRadius);
      const delta: number =
        cosDelta >= 1 ? 0 : cosDelta <= -1 ? Math.PI : Math.acos(cosDelta);
      return tangentAngle + delta;
    };
    const neededAngle: number = solveAngle(maxArm);
    if (currentAngle <= neededAngle) return nominal;
    const minStepDeg: number =
      (Math.max(0, currentAngle - neededAngle) + 1e-3) * (180 / Math.PI);
    const opticalDeg: number = opticalBand(side);
    if (minStepDeg <= opticalDeg)
      return prepareHumanContactFreedomCone(minStepDeg)(nominal, unitToward);
    // On an oblique or sideways deflection the ball's velocity vector can
    // point away from this shoulder so the optical cap edge lies beyond
    // tangent-palm wrist reach. Rotate toward `unitToward` just until the
    // orthogonal-inset wrist distance fits inside arm reach (`0.975 * armReach`)
    // so both palms stay well separated on opposite sides of the ball while
    // leaving room for give inside `giveReach`'s `0.98 * armReach` bound.
    const targetArm: number = 0.985 * maxArm;
    const cosOrtho: number =
      (distance * distance +
        effectiveRadius * effectiveRadius +
        inset * inset -
        targetArm * targetArm) /
      (2 * distance * effectiveRadius);
    const orthoAngle: number =
      cosOrtho >= 1 ? 0 : cosOrtho <= -1 ? Math.PI : Math.acos(cosOrtho);
    const stepRad: number = Math.max(0, currentAngle - orthoAngle);
    const obliqueStepDeg: number = (stepRad + 1e-3) * (180 / Math.PI);
    const candidate: IAutoMovieVector3 = prepareHumanContactFreedomCone(
      obliqueStepDeg,
    )(nominal, unitToward);
    const minReceiving: number = 0.05;
    const aligned: number = AutoMovieCoreVector3.dot(candidate, arriving);
    if (aligned >= minReceiving) return candidate;
    // Keep the palm cleanly on the receiving hemisphere (`dot(outward, arriving) >= 0.22`)
    // by projecting `candidate` onto the receiving cone so the incoming ball
    // never clips the hand collider before contact.
    const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      candidate,
      AutoMovieCoreVector3.scale(arriving, aligned),
    );
    const tangentLen: number = AutoMovieCoreVector3.length(tangent);
    if (tangentLen <= 1e-9) return arriving;
    return AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(
          tangent,
          Math.sqrt(1 - minReceiving * minReceiving) / tangentLen,
        ),
        AutoMovieCoreVector3.scale(arriving, minReceiving),
      ),
    );
  }
  function armReach(side: AutoMovieHumanSide): number {
    return (
      AutoMovieCoreVector3.length(
        readHumanBone(body, `${side}LowerArm`)!.rest.translation,
      ) +
      AutoMovieCoreVector3.length(
        readHumanBone(body, `${side}Hand`)!.rest.translation,
      )
    );
  }
  // A free roll places the wrist on a circle in the tangent plane of
  // the palm. Aim its offset toward the shoulder, then intersect that
  // wrist's give ray with the arm's outer reach sphere. This bounds the
  // authored give from a reachable wrist without admitting any pose.
  function giveReach(
    side: AutoMovieHumanSide,
    at: ICatchPreferredPalm,
    direction: IAutoMovieVector3 = giveDirection,
  ): number {
    const shoulder: IAutoMovieVector3 =
      bones[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!.worldPosition;
    const local: IAutoMovieMotionHumanHand.IFrame =
      humanHandPrepareOffset(body, side, "palm", "flat")();
    const normal: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      local.normal,
    );
    const depth: number = AutoMovieCoreVector3.dot(local.point, normal);
    const inset: number = AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.cross(local.point, normal),
    );
    const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      shoulder,
      at.point,
    );
    const tangent: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
      at.facing,
      AutoMovieCoreVector3.cross(toward, at.facing),
    );
    const from: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      AutoMovieCoreVector3.subtract(
        AutoMovieCoreVector3.scale(at.facing, -depth),
        toward,
      ),
      AutoMovieCoreVector3.scale(
        AutoMovieCoreVector3.normalize(
          AutoMovieCoreVector3.length(tangent) > 1e-9 ? tangent : at.forward,
        ),
        inset,
      ),
    );
    const across: number = AutoMovieCoreVector3.length(
      AutoMovieCoreVector3.cross(from, direction),
    );
    const span: number = armReach(side);
    return across > span
      ? 0
      : Math.sqrt(span * span - across * across) -
        AutoMovieCoreVector3.dot(from, direction);
  }
  function opticalBand(side: AutoMovieHumanSide): number {
    return ((Math.PI / 2 - spread(side)) * 90) / Math.PI;
  }
  // The turns of two palms' contact: first toward the side-on limit, across
  // the ball's path to the catcher's side, then about the ball's path, each
  // square to the preferred contact's direction.
  function turning(side: AutoMovieHumanSide): IHumanPalmOnSphereAxes {
    const outward: IAutoMovieVector3 = beside(side, spread(side));
    const first: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.cross(
        outward,
        AutoMovieCoreVector3.scale(across, side === "left" ? 1 : -1),
      ),
    );
    return {
      first,
      second: AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.cross(first, outward),
      ),
    };
  }
  // A hand's grip on the ball at the family's values (`hand`): the contact
  // moved round the ball (`humanPalmOnSpherePlace`) and the fingers turned
  // about the palm's normal, its outward direction, the target it is placed
  // by, a pocketed catch's correction, and the attitude it meets the ball
  // in.
  const shape: IAutoMovieMotionHumanHand.Shape = spherical ? "flat" : "relaxed";
  function prepareGrip(
    side: AutoMovieHumanSide,
    at: IHumanPalmOnSpherePlace,
  ): (values: readonly number[]) => ICatchGrip {
    const support: number = supports[side]!;
    // Only two hands that are not fitted to a sphere have a family of places.
    const place =
      sides.length !== 2 || spherical
        ? undefined
        : prepareHumanPalmOnSpherePlace(radius + support, turning(side));
    // Roll the hand around the pocket itself. A palm target corrected
    // before fitting moves the pocket again when the wrist turns.
    const pocketOffset: IAutoMovieVector3 | undefined = pocket === undefined
      ? undefined
      : AutoMovieCoreVector3.add(
          humanHandPrepareOffset(body, side, "palm", shape)().point,
          pocket,
        );
    return (values: readonly number[]): ICatchGrip => {
      const moved: IHumanPalmOnSpherePlace =
        place === undefined ? at : place(at, values[0]!, values[1]!);
      const outward: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.scale(moved.facing, -1),
      );
      const prepared: ReturnType<typeof prepareHumanHandTarget> =
        prepareHumanHandTarget(body, side, outward, {
          surface: "palm",
          shape,
          forward: moved.forward,
          // The elbow hangs below the catching hand, a named place, so a read
          // of the moving target never sweeps the elbow afresh.
          bend: "hang",
        });
      return {
        outward,
        reach: radius + support,
        prepared,
        pocketOffset,
        meeting0: prepared(standing, meet).rotation,
      };
    };
  }
  // A hand's target at a grip with the ball's centre at a place and the hand
  // in an attitude: the palm on the ball's surface where the attitude turns
  // the contact's outward direction, or with a glove the pocket on it.
  function prepareAimed({
    outward,
    reach,
    prepared,
    pocketOffset,
    meeting0,
  }: ICatchGrip): (
    posture: IAutoMovieMotionHumanPosture,
    centre: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion | undefined,
  ) => IAutoMovieMotionHumanArmTarget.ITarget {
    const inverse: IAutoMovieQuaternion =
      AutoMovieCoreQuaternion.inverse(meeting0);
    return (
      posture: IAutoMovieMotionHumanPosture,
      centre: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion | undefined,
    ): IAutoMovieMotionHumanArmTarget.ITarget => {
      const facing: IAutoMovieVector3 =
        rotation === undefined
          ? outward
          : AutoMovieCoreQuaternion.rotateVector(
              AutoMovieCoreQuaternion.multiply(rotation, inverse),
              outward,
            );
      const back: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        centre,
        AutoMovieCoreVector3.scale(facing, reach),
      );
      const placed: IAutoMovieMotionHumanArmTarget.ITarget = prepared(
        posture,
        back,
      );
      const target: IAutoMovieMotionHumanArmTarget.ITarget =
        rotation === undefined ? placed : { ...placed, rotation };
      return pocketOffset === undefined
        ? target
        : { ...target, offset: pocketOffset };
    };
  }
  // A hand's move at the family's values. The chest-catch finish of two
  // hands: through the give and the carry the palms roll from the attitude
  // they met the ball in to the ball's sides across the catcher's left-right
  // axis (`finished`), so the elbows flare as the ball comes to the chest.
  // The attitude is the slerp between the two on the hold's minimum-jerk
  // progress, and the palm stays on the ball's surface where that attitude
  // turns the contact's outward direction.
  const palms: readonly ICatchReceivePalm[] = sides.map(
    (side: AutoMovieHumanSide): ICatchReceivePalm => {
      const finger = fingers(side);
      return { side, finger, at: preferred(side, finger) };
    },
  );
  const minGiveAlong = (dir: IAutoMovieVector3): number =>
    Math.min(
      ...palms.map(({ side, at }: ICatchReceivePalm): number =>
        giveReach(side, at, dir),
      ),
    );
  const reachLimited: boolean =
    spherical &&
    moving === undefined &&
    (palms.some(({ at }: ICatchReceivePalm): boolean => at.incomingBand !== at.band) ||
      minGiveAlong(giveDirection) < giveLength.value);
  // A standing pair near full extension gives along the incoming ray
  // only as far as both wrists can follow it. When an oblique deflection
  // exits reach immediately, steer the cushion toward the chest carry
  // direction so the 5–15 cm give stays inside both arms' reach.
  const cushionDirection: IAutoMovieVector3 = ((): IAutoMovieVector3 => {
    if (!reachLimited) return giveDirection;
    const needed: number = Math.max(0.05, giveLength.value);
    if (minGiveAlong(giveDirection) >= needed) return giveDirection;
    const toChest: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      chestward(standing),
      meet,
    );
    const toChestLen: number = AutoMovieCoreVector3.length(toChest);
    if (toChestLen <= 1e-9) return giveDirection;
    const inward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      toChest,
      1 / toChestLen,
    );
    const dirAt = (u: number): IAutoMovieVector3 => {
      const blended: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(giveDirection, 1 - u),
        AutoMovieCoreVector3.scale(inward, u),
      );
      const len: number = AutoMovieCoreVector3.length(blended);
      return len > 1e-9 ? AutoMovieCoreVector3.scale(blended, 1 / len) : inward;
    };
    if (minGiveAlong(inward) < needed) return inward;
    let lo: number = 0;
    let hi: number = 1;
    for (let i: number = 0; i < 10; ++i) {
      const mid: number = (lo + hi) / 2;
      if (minGiveAlong(dirAt(mid)) >= needed) hi = mid;
      else lo = mid;
    }
    return dirAt(hi);
  })();
  const give: number = reachLimited
    ? Math.max(
        0.05,
        Math.min(
          giveLength.value,
          ...palms.map(({ side, at }: ICatchReceivePalm): number =>
            giveReach(side, at, cushionDirection),
          ),
        ),
      )
    : giveLength.value;
  const given: IAutoMovieVector3 = AutoMovieCoreVector3.add(
    meet,
    AutoMovieCoreVector3.scale(cushionDirection, give),
  );
  // Use the receiving surface in the departure frame. The two hands meet
  // different points even when the ball follows one fixed flight.
  const aimed: (metres: number) => number = prepareHumanTimingAimed(2 * radius);
  const sites = palms.map(({ side, at }: ICatchReceivePalm) => {
    const palm: IAutoMovieVector3 = humanHandPrepareOffset(body, side, "palm", "relaxed")().point;
    return {
      hand: AutoMovieCoreBoneIndex[`${side}Hand`],
      offset: pocket === undefined
        ? palm
        : AutoMovieCoreVector3.add(palm, pocket),
      target: at.point,
    };
  });
  function travelAt(
    time: number,
    posture: IAutoMovieMotionHumanPosture,
    hands: IAutoMovieResolvedBones,
  ): number {
    let longest: number = 0;
    for (const site of sites) {
      const hand: IAutoMovieResolvedBone = hands[site.hand]!;
      const start: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        hand.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(hand.worldRotation, site.offset),
      );
      const target: IAutoMovieVector3 = carried(site.target, time, posture);
      longest = Math.max(longest, AutoMovieCoreVector3.distance(start, target));
    }
    return aimed(longest);
  }
  const tempo: number = context.tempo ?? 1;
  const travel: number = travelAt(0, context.entry.posture, entryHands);
  const sharedWarnings: readonly IAutoMovieMotionError[] = warnings;
  const planned: ReturnType<typeof planCatchObject> = trace(travel, true);
  if (planned.success || !spherical || moving !== undefined) return planned;
  // Keep the flight and give fixed. As well as reserving the approach
  // lead, change the paired rotation during the carry. An earlier reach
  // by itself cannot change a failure after the ball has been secured.
  const early: ReturnType<typeof planCatchObject> = trace(
    travel,
    false,
    "prepare",
  );
  if (early.success) return early;
  // Preserve the original preview and both sets of findings.
  return { ...planned, errors: [...planned.errors, ...early.errors] };

  function trace(
    travel: number,
    adjust: boolean,
    arrive: "contact" | "prepare" = "contact",
  ): ReturnType<typeof planCatchObject> {
    const warnings: IAutoMovieMotionError[] = [...sharedWarnings];
    const timed: ReturnType<typeof prepareCatchClock> = prepareCatchClock(
      contact,
      travel,
      tempo,
      context.params.partner,
      giveTime.value,
      arrive,
    );
    if (!timed.success) return withContactWarnings({
      ...timed,
      errors: timed.errors.map((
        error: IAutoMovieMotionError,
      ): IAutoMovieMotionError => ({
        ...error, location: { ...error.location, filmTime: context.offset + contact, point: meet },
      })),
    }, { warnings });
    warnings.push(...(timed.warnings ?? []));
    const clock: IAutoMovieMotionClock = timed.value;
    const reach: number = clock.time("reach");
    const secured: number = clock.time("secured");
    const duration: number = clock.end;
    const heldTimes: Set<number> = new Set([
      reach,
      clock.time("prepare"),
      secured,
      clock.time("held"),
    ]);
    for (const t of entryTimes) heldTimes.delete(t);
    const heldRead: ReturnType<typeof admit> = admit(heldTimes);
    if (!heldRead.success) return withContactWarnings(heldRead, { warnings });
    warnings.push(...(heldRead.warnings ?? []));

    // The object: on its path before contact, given with after it, then
    // carried to before the sternum. The give comes to rest on the body, which
    // a carrier moves on meanwhile (`carried`): a give at rest in the world
    // would leave a walking catcher closing on the ball, its arms pressed into
    // its trunk.
    const through = prepareMotionClock(clock, "contact", "secured").linear;
    const carry = arrive === "prepare" ? prepareCatchCarry(clock) : undefined;
    const carrying = carry?.progress ??
      prepareMotionClock(clock, "secured", "held").progress;
    function throughGive(t: number): IAutoMovieVector3 {
      if (t < contact) return timing.before(t);
      if (t === contact) return meet;
      return carried(giveLine(gave(through(t))), t);
    }
    function object(
      t: number,
      posture: IAutoMovieMotionHumanPosture,
      carrierPosture?: IAutoMovieMotionHumanPosture,
    ): IAutoMovieVector3 {
      if (t < secured) return throughGive(t);
      return AutoMovieCoreVector3.prepareLerp(
        carried(given, t, carrierPosture),
        chestward(posture),
      )(carrying(t));
    }

    const reachingFrom: IAutoMovieMotionHumanPosture | undefined =
      reach <= 0
        ? undefined
        : prepared === undefined
          ? spherical
            ? moving?.posture(reach)
            : undefined
          : (entryTimes.has(reach) ? entered : heldRead.value).get(reach)!;
    const reachPose: IAutoMovieMotionHumanEntryState["pose"] =
      reachingFrom === undefined
        ? context.entry.pose
        : resolveBefore(reachingFrom).pose;
    const entryBones: IAutoMovieResolvedBones = reachingFrom === undefined
      ? entryHands
      : readHands(reachPose);
    // A carrier may already have moved the hand by the departure key.
    // Correct the entry estimate once from that admitted pose.
    if (adjust && reachingFrom !== undefined) {
      const required: number = travelAt(reach, reachingFrom, entryBones);
      if (required > travel) return trace(required, false);
    }
    const giving: number = secured - contact;
    // Start no faster than the ball or the give's constant-deceleration speed.
    const meeting: number = Math.min(
      AutoMovieCoreVector3.length(receptionSpeed),
      (2 * give) / giving,
    );
    const gave = prepareCatchGave((meeting * giving) / give);
    const giveLine = AutoMovieCoreVector3.prepareLerp(meet, given);
    const shaping = prepareMotionClock(clock, "reach", "prepare").progress;
    const reaching = prepareMotionClock(clock, "reach", "contact").linear;
    const turningIn = prepareMotionClock(
      clock,
      reachLimited ? "secured" : "contact",
      "held",
    ).progress;
    const turnWithGive = spherical
      ? prepareMotionClock(clock, "contact", "secured").progress
      : turningIn;
    // Both hands already use object(t, posture) as the common centre.
    // On a failed carry, turn them on one clock. At the reach limit,
    // spread the turn across the give and carry. Otherwise let both
    // hands cushion first and then rotate with the chestward stroke.
    const pairedTurn: ((t: number) => number) | undefined =
      arrive !== "prepare"
        ? undefined
        : reachLimited
          ? prepareMotionClock(clock, "contact", "held").progress
          : carrying;
    const jerk = AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
    function weight(t: number): number {
      return jerk(reaching(t));
    }
    function prepareHandAt(
      side: AutoMovieHumanSide,
      finger: ReturnType<typeof fingers>,
      at: IHumanPalmOnSpherePlace,
      turnProgress: (t: number) => number,
    ): (values: readonly number[]) => IAutoMovieMotionHumanPrimitive {
      const grip = prepareGrip(side, at);
      const finish: IAutoMovieQuaternion | undefined =
        sides.length === 2
          ? finished(side, shape, chestward(standing), finger)
          : undefined;
      const palm: IAutoMovieMotionHumanArmTarget.IOrigin =
        prepareHumanArmTargetOrigin(body, side, "palm")(entryBones, {
          origin: (reachingFrom ?? context.entry.posture).root,
          yaw: (reachingFrom ?? context.entry.posture).yaw,
        });
      const origin: IAutoMovieMotionHumanArmTarget.IOrigin = catchGloveOrigin(
        palm,
        pocket,
      );
      return (values: readonly number[]): IAutoMovieMotionHumanPrimitive => {
        const held: ICatchGrip = grip(values);
        const aimed = prepareAimed(held);
        const turn =
          finish === undefined
            ? undefined
            : AutoMovieCoreQuaternion.prepareSlerp(held.meeting0, finish);
        const preContactLead: number = reachLimited
          ? Math.max(0, AutoMovieCoreVector3.dot(held.outward, arriving))
          : 1;
        // The hand is taken from where the reach begins: before it a carrier's
        // arm and fingers stay its own. Palms fitted to a sphere are flat by
        // `prepare` (Lacquaniti and Maioli 1989), before the arm meets the ball.
        return prepareHumanArmMoveMove({
          ...(spherical ? { shaped: shaping } : {}),
          body,
          side,
          start: reach,
          end: duration,
          origin,
          target: (
            posture: IAutoMovieMotionHumanPosture,
            t: number,
          ): IAutoMovieMotionHumanArmTarget.ITarget =>
            // Before contact the hands already move with the ball (velocity
            // matching): the place they meet it slides back along its path at
            // the meeting speed, on the body the carrier moves (`carried`), so
            // they reach it at contact moving as the give starts, and the ball,
            // never slower than they are, runs into them. On an oblique
            // reach-limited reception, attenuate the upstream lead by how much
            // the palm lies on the receiving hemisphere so an equatorial palm
            // waits near `meet` instead of clipping the incoming ball early.
            t < contact
              ? aimed(
                  posture,
                  carried(
                    AutoMovieCoreVector3.add(
                      meet,
                      AutoMovieCoreVector3.scale(
                        giveDirection,
                        meeting * preContactLead * (t - contact),
                      ),
                    ),
                    t,
                  ),
                  undefined,
                )
              : aimed(posture, object(t, posture), turn?.(turnProgress(t))),
          weight,
        });
      };
    }
    // Each hand's move: its goal at the values the planner took, and, with
    // two hands, the family it admits (`IAutoMovieHumanLimbGoal.IFamily`): the
    // palm on the ball (`HumanPalmOnSphere`), its contact turned first toward
    // the side-on limit from where the palm's half breadth spans the ball
    // (`spread`, the most opposing), then either way about the ball's path
    // within the palm's covering band, the contact's turns resolved to the
    // model's millimetre on the ball; the fingers' turn about the palm's
    // normal is free (`freedom`). The planner, not the catch, admits or refuses
    // the hold at each. Through contact the ball is in flight, a sphere the
    // arm keeps clear of at every waypoint and between them as both move, so
    // the trajectory's last interval, which ends at the contact, is read too; at
    // the contact the palm meets its surface, and after it the ball is held.
    function hand({
      side,
      finger,
      at,
    }: ICatchReceivePalm): IAutoMovieMotionHumanPrimitive {
      // Palms fitted flat on a sphere move round it continuously within the
      // palm's covering band (`freedom.round` below), which the arm planner
      // reads directly: a discrete family of contact turns, read with the
      // palm's normal held exactly, exhausts its search. Other two-hand
      // catches keep the family.
      const axes: readonly IAutoMovieHumanLimbGoalAxisRange[] =
        sides.length !== 2 || spherical
          ? []
          : [
              {
                from: 0,
                to: 90 - (spread(side) * 180) / Math.PI,
                resolution: humanPalmOnSphereResolutionOf(radius),
                unit: "deg",
              },
              humanPalmOnSphereAxes(body, side, radius)[1] ?? {
                from: 0,
                to: 0,
                resolution: humanPalmOnSphereResolutionOf(radius),
                unit: "deg",
              },
            ];
      // The fingers' turn about the palm's normal is the goal's freedom
      // (`IAutoMovieHumanLimbGoal.freedom`, a sphere's): a palm on a ball
      // fixes only its normal through the centre, so the arm planner turns
      // the hand about the normal through the contact as the arm needs, one
      // hand or two.
      // Fitted palms may also move round the ball, from the centre to the
      // palm's surface, within the arc the palm's half breadth spans there
      // (`humanPalmOnSphereAxes`'s band).
      const reach: number = radius + supports[side]!;
      const freedom: IAutoMovieMotionContactFreedomSphere = {
        type: "sphere",
        normal: AutoMovieCoreVector3.normalize(
          humanHandPrepareOffset(body, side, "palm", shape)().normal,
        ),
        ...(at.incomingBand === undefined
          ? {}
          : { round: { radius: reach, band: at.incomingBand } }),
      };
      const rolled: number = (at.band ?? 0) - (at.incomingBand ?? 0);
      // Once the ball is held, a palm that came in at the optical limit can
      // spend the original material band as it leaves the incoming cap.
      const handAt = prepareHandAt(
        side,
        finger,
        at,
        pairedTurn ?? (rolled > 0 && !reachLimited ? turnWithGive : turningIn),
      );
      function freedomAt(t: number): IAutoMovieMotionContactFreedomSphere {
        if (freedom.round === undefined || rolled <= 0 || t <= contact)
          return freedom;
        return {
          ...freedom,
          round: {
            radius: reach,
            band: freedom.round.band + rolled * turnWithGive(t),
          },
        };
      }
      const arm: "leftArm" | "rightArm" = side === "left"
        ? "leftArm"
        : "rightArm";
      const key: string = `catchObject:${side}`;
      const owner: object = {};
      const first: readonly number[] = axes.map(
        (axis: IAutoMovieHumanLimbGoalAxisRange): number => axis.from,
      );
      const nominal: IAutoMovieMotionHumanPrimitive = handAt(first);
      const nominalWrite = prepareWrite(nominal.write);
      function prepareWrite(
        write: IAutoMovieMotionHumanPrimitive["write"],
      ): IAutoMovieMotionHumanPrimitive["write"] {
        return (posture, t, read, projection, evaluation) => {
          const written = write(posture, t, read, projection, evaluation);
          const goal: IAutoMovieHumanLimbGoal | undefined = written.limbs?.[arm];
          if (goal === undefined) return written;
          // Read the ball on its flight, then where the hands give with and
          // carry it. A fitted palm closes on it exactly at contact.
          return {
            ...written,
            limbs: {
              ...written.limbs,
              [arm]: {
                ...goal,
                clearExternal: [
                  ...(goal.clearExternal ?? []),
                  (spherical && reachLimited && t >= prepareTime && t < contact
                    ? approachBall
                    : ball)(object(t, posture)),
                ],
                ...(spherical && t === contact ? { touch: true as const } : {}),
                ...(goal.rotation === undefined ? {} : { freedom: freedomAt(t) }),
              },
            },
          };
        };
      }
      function prepare(
        values: readonly number[],
      ): IAutoMovieMotionHumanPrimitive["write"] {
        return first.every((value, axis) => value === values[axis])
          ? nominalWrite
          : prepareWrite(handAt(values).write);
      }
      if (axes.length === 0) return { ...nominal, write: nominalWrite };
      return {
        ...nominal,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
          read?: IAutoMovieMotionHumanPrimitive.Reader,
          projection?: IAutoMovieMotionHumanPosture.Projection,
          evaluation?: IAutoMovieMotionHumanEvaluation,
        ): IAutoMovieMotionHumanPosture => {
          const write: IAutoMovieMotionHumanPrimitive["write"] =
            evaluation?.armChoices?.get(owner) ?? nominalWrite;
          const written: IAutoMovieMotionHumanPosture = write(
            posture,
            t,
            read,
            projection,
            evaluation,
          );
          const goal: IAutoMovieHumanLimbGoal | undefined = written.limbs?.[arm];
          if (goal === undefined) return written;
          const family: IAutoMovieHumanLimbGoal.IPreparedFamily = {
            key,
            axes,
            owner,
            prepare,
            atPrepared: (candidate) =>
              candidate(posture, t, read, projection, evaluation).limbs[arm]!,
          };
          return {
            ...written,
            limbs: { ...written.limbs, [arm]: { ...goal, family } },
          };
        },
      };
    }
    const prepareTime: number = clock.time("prepare");
    const ball: ReturnType<typeof prepareCatchBall> = prepareCatchBall(
      context.params.ball,
      radius,
    );
    // Between `prepare` and `contact` on a reach-limited oblique catch, the
    // incoming ball curves under gravity between grid stations; inflate the
    // in-flight sphere slightly and sample the midpoint so the catching hand
    // clears the continuous flight sweep before closing onto `radius` at contact.
    const approachBall: ReturnType<typeof prepareCatchBall> = prepareCatchBall(
      context.params.ball,
      radius + 0.0125,
    );

    const base: IAutoMovieMotionHumanActionPlan = prepared === undefined
      ? humanBaseUnder(context, duration)
      : { end: duration, events: [], contacts: [], posture: prepared };
    // The arm before the catch: the carrier's own as the reach begins,
    // its goal for this arm stripped, or the entry's when nothing carries
    // or the reach begins as the catch is entered. Entered there, the arm is
    // where it is shown (an earlier overlay's, a dribble's push), not where
    // the carrier would hold it: planned from the carrier's arm, the hand
    // would go out to that place and back to the ball.
    function before(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanEntryState["pose"] {
      const carried: IAutoMovieMotionHumanPosture | undefined =
        reach <= 0
          ? undefined
          : (reachingFrom ?? context.carrier?.posture(reach));
      if (carried === undefined) return context.entry.pose;
      const { leftArm, rightArm, ...legs } = carried.limbs;
      const other: IAutoMovieMotionHumanPosture["limbs"] =
        side === "left"
          ? { ...(rightArm === undefined ? {} : { rightArm }) }
          : { ...(leftArm === undefined ? {} : { leftArm }) };
      return resolveBefore({
        ...carried,
        limbs: { ...legs, ...other },
      }).pose;
    }
    // Each catching arm is one admitted trajectory over where its goal is
    // written, from the reach through the contact, the give and the carry,
    // at the law's own pace, never refitted per second. The instants the law
    // states the hand at (formed by `prepare`, at rest on the body at
    // `secured`, before the chest at `held`) are its knots, instants of the
    // trajectory's grid (`ISpan.knots`), so the hand is played there as stated,
    // not between two frames.
    const knots: number[] = [
      ...(["prepare", "secured", "held"] as const).map(
        (name: "prepare" | "secured" | "held"): number => clock.time(name),
      ),
      ...(carry?.joins ?? []),
      ...(spherical && reachLimited && prepareTime < contact
        ? [
            prepareTime + (contact - prepareTime) * 0.5,
            prepareTime + (contact - prepareTime) * 0.75,
            prepareTime + (contact - prepareTime) * 0.9,
          ]
        : []),
    ]
      .filter((t: number): boolean => t > reach && t < duration)
      .sort((a: number, b: number): number => a - b);
    const span: IAutoMovieMotionHumanArmPlanned.ISpan = {
      start: reach,
      ready: contact,
      relax: duration,
      end: duration,
      knots,
    };
    const assembled: ReturnType<typeof composeMotionHumanAction> = composeMotionHumanAction({
      base,
      clock,
      contact: "contact",
      // Each arm's move owns its hand channel and shapes its palm.
      primitives: palms.map(hand),
    });
    if (!assembled.success)
      return withContactWarnings(assembled, { warnings }, pocketRead);
    const goals: IAutoMovieMotionHumanActionPlan = assembled.value;
    let composed: IAutoMovieMotionHumanActionPlan = goals;
    const traces: readonly AutoMovieHumanSide[] = spherical ? ["left"] : sides;
    for (const side of traces) {
      composed = trajectoryArmAtPace(
        { body, entry: { pose: spherical ? reachPose : before(side) } },
        composed,
        side,
        span,
        spherical ? "right" : undefined,
      );
      // A refused trajectory has a preview with no contact event. Its deferred
      // result owns the findings, before the launch can be checked for timing.
      if (composed.contact === undefined) {
        const traced: ReturnType<typeof readPreparedHumanPlan> = readPreparedHumanPlan(
          composed,
        );
        if (!traced.success) {
          const timing: string =
            `catch reach at ${reach.toFixed(3)} s, contact at ${contact.toFixed(3)} s, secured at ${secured.toFixed(3)} s`;
          return withContactWarnings(
            {
              ...traced,
              errors: traced.errors.map(
                (error: IAutoMovieMotionError): IAutoMovieMotionError => ({
                  ...error,
                  reason: `${error.reason} (${timing})`,
                }),
              ),
            },
            { warnings },
            pocketRead,
            assembled,
          );
        }
        throw new Error(
          "An admitted catch trajectory must retain its contact event.",
        );
      }
    }
    // The ball follows the sternum and heading. Keep the catch's arm and hand
    // writers outside this demand, including at the last instant of the hold.
    const chestAt: IAutoMovieMotionHumanActionPlan.Read =
      composed.preparePosture?.(["root", "trunk"]) ?? composed.posture;
    function path(t: number): IAutoMovieVector3 {
      if (t < secured) return throughGive(t);
      const posture: IAutoMovieMotionHumanPosture = chestAt(t);
      // Within the action, the same read carries the spherical give: the
      // catch writes neither the carrier's root nor its yaw.
      return object(t, posture, t <= duration ? posture : undefined);
    }
    const value: IAutoMovieMotionHumanCatchObject.IPlan = {
      ...composed,
      variations: [...(composed.variations ?? []), giveLength.use, giveTime.use],
      object: path,
    };
    return withContactWarnings(
      { ...assembled, value },
      { warnings },
      pocketRead,
    );
  }
}
