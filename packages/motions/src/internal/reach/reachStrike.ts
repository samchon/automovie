import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanVariation,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanReach } from "../../primitives/human/authoring/reach/AutoMovieMotionHumanReach";
import { AutoMovieMotionHumanVariation } from "../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { HUMAN_PATH_FINEST } from "../action-preparation/HUMAN_PATH_FINEST";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import type { HumanReachTrajectoryRead } from "../reach-placement/HumanReachTrajectoryRead";
import { observeHumanReach } from "../reach-placement/observeHumanReach";
import { SHIN } from "../reach-placement/prepare-human-reach-trajectory-leg/SHIN";
import { soleSocket } from "../reach-placement/prepare-human-reach-trajectory-leg/soleSocket";
import { prepareAutomaticLegBase } from "../reach-placement/prepareAutomaticLegBase";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { prepareHumanReachTrajectoryArmResult } from "../reach-placement/prepareHumanReachTrajectoryArmResult";
import { prepareHumanReachTrajectoryLeg } from "../reach-placement/prepareHumanReachTrajectoryLeg";
import { prepareHumanShin } from "../reach-placement/prepareHumanShin";
import { readHumanLimbPoint } from "../reach-placement/readHumanLimbPoint";
import { readHumanReachMiddleBone as middleBone } from "../reach-placement/readHumanReachMiddleBone";
import { ZERO } from "../reference-frames/ZERO";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanStrikeCorrection } from "../striking-target/prepareHumanStrikeCorrection";
import { CHANNELS } from "./CHANNELS";
import type { IStrikePosition } from "./IStrikePosition";
import type { IStrikeProfile } from "./IStrikeProfile";
import type { ITrajectory } from "./ITrajectory";
import type { ITrajectoryKey } from "./ITrajectoryKey";
import { goalAtEntry } from "./goalAtEntry";
import { keyedLimb } from "./keyedLimb";
import { landed } from "./landed";
import { peaked } from "./peaked";
import { prepareStaged } from "./prepareStaged";
import { prepareStrikeChamber } from "./prepareStrikeChamber";
import { prepareStrikePosition } from "./prepareStrikePosition";
import { prepareStrikeSpeed } from "./prepareStrikeSpeed";

/**
 * A strike: a goal met at a speed along `through` (a boundary velocity at
 * contact, Putnam 1993), followed through past the contact, the contact event
 * at the decisive instant.
 */
export function reachStrike<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IStrike<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const start: number = props.phases.time(props.start);
  const time: number = props.phases.time(props.time);
  const end: number = props.phases.time(props.end);
  if (time <= start || end <= time)
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "start",
      value: `${props.start} ${props.time} ${props.end}`,
      reason: `a strike needs its start, contact and return in that order (${start}, ${time}, ${end} s)`,
      fix: "name instants with from before at and at before to",
    }, context.offset + start);
  const units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[] =
    props.corrections ?? [];
  const invalid: IAutoMovieSuperposeMinimumJerk.IUnit | undefined = units.find(
    (unit, i): boolean =>
      unit.start < start || unit.end !== time || unit.start >= time ||
      (i > 0 && unit.start <= units[i - 1]!.start),
  );
  if (invalid !== undefined)
    return refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "corrections",
      value: `${invalid.start} to ${invalid.end}`,
      reason: `a correction starts in ascending order between ${start} s and the contact at ${time} s, where it ends`,
      fix: "order the correction starts within the delivery and end them at the contact",
    }, context.offset + invalid.start);
  const driven: ReturnType<typeof prepareStrikeSpeed> = prepareStrikeSpeed(
    context,
    props,
    time,
  );
  if (!driven.success) return driven;
  const speed: number = driven.value;
  const arm: boolean = props.limb === "leftArm" || props.limb === "rightArm";
  const left: boolean = props.side === "left";
  const uses: IAutoMovieMotionHumanDefault.IUse[] = [];
  const variations: IAutoMovieMotionHumanVariation.IUse[] = [];
  const effector: typeof props.goal.effector = props.goal.effector;
  const share: number = effector.type === "shin" ? (effector.at ?? SHIN) : 0;
  const shin: ReturnType<typeof prepareHumanShin> | undefined =
    share > 0 ? prepareHumanShin(context, share, props.side) : undefined;
  const automaticKnee: boolean = shin !== undefined && props.bend === undefined;
  const prepare: typeof prepareHumanReachTrajectoryArmResult | typeof prepareHumanReachTrajectoryLeg =
    arm ? prepareHumanReachTrajectoryArmResult : prepareHumanReachTrajectoryLeg;
  // The ball of the foot presses the target plane. A turn about the
  // sole normal keeps that material point fixed and the sole facing it.
  const turnSole: boolean = effector.type === "foot" && effector.point === "ball" &&
    props.goal.align === "contact" && props.goal.freedom === undefined;
  const goal: ReturnType<typeof prepare> = prepare(context, {
    side: props.side,
    ...(shin === undefined ? {} : { driveShin: true }),
    goal: turnSole ? {
      ...props.goal,
      freedom: {
        type: "slab",
        normal: soleSocket(context, props.side, "ball").normal,
      },
    } : props.goal,
    shape: "relaxed",
    opening: time,
    contact: time,
    back: 0,
    uses,
    variations,
    // With no bend named, the middle joint bends toward where the posture
    // so far holds it: the bend the limb has at `start`.
    bend: props.bend ?? {
      type: "pole",
      target: {
        type: "link",
        link: middleBone(arm, left),
      },
    },
  });
  if (!goal.success) return withContactWarnings(goal, driven);
  const read: HumanReachTrajectoryRead = goal.value;
  const measure: ReturnType<ReturnType<typeof AutoMovieMotionHumanReach.prepareMeasureFrame>> =
    AutoMovieMotionHumanReach.prepareMeasureFrame(context, {
      limb: props.limb,
      side: props.side,
      target: props.goal.target,
      effector: props.goal.effector,
    })(time);
  if (!measure.success) return withContactWarnings(measure, driven, goal);
  const frame: IAutoMovieRigidTransform = measure.value.frame;
  const direction: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
    AutoMovieCoreQuaternion.rotateVector(frame.rotation, props.through),
  );
  const travel: number = measure.value.measured.travel;
  // The limb's three channels recruited proximal to distal as the
  // performer's skill recruits them (Putnam 1993): the effector's path, the
  // middle joint's swivel and the end's attitude, each with its own onset
  // and share of its excursion; the contact's instant and speed unchanged.
  const coordination: ReturnType<typeof AutoMovieMotionHumanVariation.coordination> =
    AutoMovieMotionHumanVariation.coordination(context, {
      segments: CHANNELS,
      duration: time - start,
    });
  if (!coordination.success)
    return withContactWarnings(coordination, driven, goal, measure);
  const coordinated: IAutoMovieMotionHumanVariation.ICoordinated = coordination.value;
  variations.push(...coordinated.uses);
  const preparation: ReturnType<typeof prepare> | undefined =
    props.windup?.bend === undefined
      ? undefined
      : prepare(context, {
          side: props.side,
          ...(shin === undefined ? {} : { driveShin: true }),
          goal: props.goal,
          shape: "relaxed",
          opening: time,
          contact: time,
          back: 0,
          uses,
          variations,
          bend: props.windup.bend,
        });
  if (preparation !== undefined && !preparation.success)
    return withContactWarnings(preparation, driven, goal, measure, coordination);
  const windupRead: HumanReachTrajectoryRead | undefined = preparation?.value;
  const swivelled: (t: number) => number = prepareStaged(
    start + (coordinated.delays[1] ?? 0),
    time,
    coordinated.gains[1] ?? 1,
  );
  const turned: (t: number) => number = prepareStaged(
    start + (coordinated.delays[2] ?? 0),
    time,
    coordinated.gains[2] ?? 1,
  );
  const attitude: IAutoMovieQuaternion | undefined = props.windup?.rotation;
  const driving: ReturnType<typeof landed> =
    props.impact === undefined
      ? { success: true, value: peaked(
          speed,
          Math.min((time - start) / 2, travel / speed) *
            (coordinated.gains[0] ?? 1),
          props.follow,
        ) }
      : landed(speed, props.impact, props.follow, context, time);
  if (!driving.success)
    return withContactWarnings(driving, driven, goal, measure, coordination, preparation);
  const profile: IStrikeProfile = driving.value;
  const windup: number = time - profile.before;
  const through: number = time + profile.after;
  if (through >= end)
    return withContactWarnings(refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "follow",
      value: props.follow,
      feasible: {
        kind: "range",
        minimum: 0,
        maximum: (props.follow * (end - time)) / profile.after,
        unit: "m",
      },
      reason: `the follow-through of ${props.follow} m ends ${profile.after} s after the contact, past the return at ${end} s`,
      fix: "shorten the follow-through, or move the return later",
    }, context.offset + time), driven, goal, measure, coordination, preparation, driving);
  if (windup <= start)
    return withContactWarnings(refuseHumanMotion({
      performer: context.subject,
      kind: "parameter",
      axis: "start",
      value: props.start,
      feasible: {
        kind: "range",
        minimum: -Infinity,
        maximum: windup,
        unit: "s",
      },
      reason: `the strike's run toward the contact starts ${profile.before} s before it, at ${windup} s, not after the strike opens at ${start} s`,
      fix: "open the strike earlier, or shorten the follow-through",
    }, context.offset + start), driven, goal, measure, coordination, preparation, driving);
  const correction: ReturnType<typeof prepareHumanStrikeCorrection> | undefined =
    units.length === 0
      ? undefined
      : prepareHumanStrikeCorrection(units, through, end);
  // The observed submovements' offset at a second, read wherever the fit
  // places a key, so the declared path stays continuous between keys.
  function adjustment(t: number): IAutoMovieVector3 | undefined {
    return correction?.at(t);
  }
  // The drive rides with the shoulder or hip underneath the limb. Bind the
  // authored chamber against that same carried frame at the wind-up second.
  const check: ReturnType<typeof prepareCheckHumanReach> =
    prepareCheckHumanReach(context.body, props.limb);
  let beneath: ReturnType<typeof prepareHumanBeneathObservation> =
    prepareHumanBeneathObservation(context);
  const touching: ReturnType<typeof beneath> = beneath(time);
  if (!touching.success)
    return withContactWarnings(touching, driven, goal, measure, coordination, preparation, driving);
  function ride(
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    return AutoMovieCoreVector3.subtract(
      check(posture, point).root,
      contactRoot,
    );
  }
  const aim: IAutoMovieResult<IAutoMovieRigidTransform, IAutoMovieMotionError, null> | undefined =
    props.windup?.target === undefined
      ? undefined
      : prepareHumanFrame(context, props.windup.target)().at(windup);
  if (aim?.success === false)
    return withContactWarnings(aim, driven, goal, measure, coordination, preparation, driving, touching);
  const winding: ReturnType<typeof beneath> | undefined = aim === undefined
    ? undefined
    : beneath(windup);
  if (winding?.success === false)
    return withContactWarnings(winding, driven, goal, measure, coordination, preparation, driving, touching, aim);
  type IGoalResult = ReturnType<typeof observeHumanReach<IAutoMovieHumanLimbGoal>>;
  const landing: IGoalResult | undefined = shin === undefined
    ? undefined
    : observeHumanReach(read, touching.value, time);
  if (landing?.success === false)
    return withContactWarnings(landing, driven, goal, measure, coordination, preparation, driving, touching, aim, winding);
  // Reserve enough travel for the adjacent velocity observations while
  // retaining the authored chamber and recovery on the original base.
  const placement: ReturnType<typeof prepareAutomaticLegBase> =
    automaticKnee && landing !== undefined
      ? prepareAutomaticLegBase(
          context,
          props.side,
          touching.value,
          AutoMovieCoreVector3.add(
            landing.value.point,
            adjustment(time) ?? ZERO,
          ),
          share,
          speed * HUMAN_PATH_FINEST + AutoMovieCoreFilmTolerance.REFINEMENT,
          windup,
          time,
          end,
        )
      : undefined;
  const based: IAutoMovieMotionHumanActionContext = placement === undefined
    ? context
    : { ...context, beneath: [...(context.beneath ?? []), placement.part] };
  if (placement !== undefined) beneath = placement.observe;
  const contactPose: IAutoMovieMotionHumanPosture = placement?.posture ??
    touching.value;
  const { root: contactRoot, length }: IAutoMovieMotionHumanReach.ICheck = check(
    contactPose,
    ZERO,
  );
  // Carry the chamber and follow-through with the hip, but let the
  // material point cross the contact at the authored world velocity.
  const approach = shin === undefined
    ? undefined
    : prepareStaged(windup, time, 1);
  const exit = shin === undefined ? undefined : prepareStaged(time, through, 1);
  const wound: IGoalResult | undefined = winding === undefined
    ? undefined
    : observeHumanReach(read, winding.value, windup);
  if (wound?.success === false)
    return withContactWarnings(wound, driven, goal, measure, coordination, preparation, driving, touching, aim, winding);
  const chamber: IStrikePosition["chamber"] = aim === undefined || winding === undefined || wound === undefined
    ? undefined
    : prepareChamber(aim.value.position, winding.value, wound.value);
  function prepareChamber(
    mark: IAutoMovieVector3,
    posture: IAutoMovieMotionHumanPosture,
    goal: IAutoMovieHumanLimbGoal,
  ): IStrikePosition["chamber"] {
    const localOrigin: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      surfaceOf(goal),
      ride(posture, goal.point),
    );
    const settled: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      mark,
      AutoMovieCoreVector3.add(localOrigin, adjustment(windup) ?? ZERO),
    );
    const prior: IAutoMovieVector3 =
      AutoMovieCoreVector3.scale(direction, profile.along(windup - time));
    if (AutoMovieCoreVector3.distance(prior, settled) === 0) return undefined;
    return prepareStrikeChamber(
      settled,
      direction,
      speed,
      profile.acceleration,
      windup,
      time,
    );
  }
  // The drive laid at a second, in the world: the contact's place moved back
  // along the drive, its bend and attitude staged by their channels.
  function laid(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
    goal: IAutoMovieHumanLimbGoal,
    initial: IAutoMovieHumanLimbGoal | undefined,
  ): IGoalResult {
    const drive: IAutoMovieVector3 = chamber !== undefined && t <= time
      ? chamber(t)
      : AutoMovieCoreVector3.scale(direction, profile.along(t - time));
    const offset: IAutoMovieVector3 | undefined = adjustment(t);
    const shift: IAutoMovieVector3 =
      offset === undefined ? drive : AutoMovieCoreVector3.add(drive, offset);
    // An authored pole retains the original world-space interpolation.
    // The implicit plane depends on the final, carried material point.
    const progress: number = initial === undefined ? 1 : swivelled(t);
    const bend: IAutoMovieVector3 = initial === undefined
      ? goal.bend
      : automaticKnee
        ? initial.bend
        : readHumanLimbPoint(initial.bend, goal.bend, progress);
    if (shin !== undefined) {
      const hip: IAutoMovieVector3 = check(posture, goal.point).root;
      // The partner frame switches from the delayed read to the actual
      // contact at acquisition. Carry both the hip and the observed target
      // continuously into that exact key, with zero relative endpoint rate.
      const carry: number = t <= time ? 1 - approach!(t) : exit!(t);
      const target: IAutoMovieVector3 = !landing?.success || t === time || carry === 1
        ? goal.point
        : readHumanLimbPoint(landing.value.point, goal.point, carry);
      const mark: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
        AutoMovieCoreVector3.add(target, shift),
        AutoMovieCoreVector3.subtract(hip, contactRoot),
        carry,
      );
      return shin(
        hip,
        mark,
        automaticKnee
          ? { yaw: posture.yaw, origin: bend, progress }
          : AutoMovieCoreVector3.subtract(bend, hip),
        t,
        t === time || (t === windup && aim !== undefined),
      );
    }
    // The end turns from its wind-up attitude toward the contact's by its
    // channel's share, the effector point kept on the path, so the
    // contact's place and speed hold.
    const rotation: IAutoMovieQuaternion | undefined =
      attitude === undefined || goal.rotation === undefined
        ? goal.rotation
        : AutoMovieCoreQuaternion.prepareSlerp(
            attitude,
            goal.rotation,
          )(turned(t));
    const contact: IAutoMovieVector3 = goal.contact ?? ZERO;
    const surface: IAutoMovieVector3 = surfaceOf(goal);
    const wrist: IAutoMovieVector3 =
      rotation === undefined
        ? goal.point
        : AutoMovieCoreVector3.subtract(
            surface,
            AutoMovieCoreQuaternion.rotateVector(rotation, contact),
          );
    const { elbow: _rule, ...hinted } = goal;
    const point: IAutoMovieVector3 = AutoMovieCoreVector3.add(wrist, shift);
    let carried: IAutoMovieVector3 = ride(posture, point);
    // The carried root translation cancels in the reach vector. Generated
    // approach keys can leave the sphere even with reachable endpoints.
    // Leave an authored chamber and the impact itself unchanged.
    // prepareStrikePosition adds each displacement with zero end velocity.
    if (t !== time && (t !== windup || aim === undefined)) {
      const radial: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        point,
        contactRoot,
      );
      const distance: number = AutoMovieCoreVector3.length(radial);
      const limit: number = length - AutoMovieCoreFilmTolerance.REFINEMENT;
      if (distance > limit)
        carried = AutoMovieCoreVector3.add(
          carried,
          AutoMovieCoreVector3.scale(radial, (limit - distance) / distance),
        );
    }
    return {
      success: true,
      value: {
        ...(initial === undefined ? goal : hinted),
        point: AutoMovieCoreVector3.add(point, carried),
        bend: AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.add(bend, shift),
          carried,
        ),
        ...(rotation === undefined ? {} : { rotation }),
      },
    };
  }
  const rawEntry: IHumanLimbKey["goal"] = goalAtEntry(
    context,
    props.limb,
    props.side,
  );
  const carryEntry: boolean = arm && (context.beneath?.length ?? 0) > 0;
  const assembleEntry: ReturnType<typeof prepareAssembleHumanPosture> | undefined =
    carryEntry ? prepareAssembleHumanPosture(context.body) : undefined;
  const shoulderBone: AutoMovieHumanoidBone = left
    ? "leftShoulder"
    : "rightShoulder";
  const shoulderIndex: number = AutoMovieCoreBoneIndex[shoulderBone];
  const readShoulderBones: ReturnType<typeof preparePoseBones> | undefined =
    carryEntry ? preparePoseBones(context.body, [shoulderBone]) : undefined;
  const readShoulder = (pose: IAutoMoviePose): IAutoMovieResolvedBone =>
    readShoulderBones!(pose)[shoulderIndex]!;
  const entryShoulder: IAutoMovieResolvedBone | undefined = carryEntry
    ? readShoulder(context.entry.pose)
    : undefined;
  const yawAxis: (angle: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const entryYaw: number = context.entry.posture.yaw;
  function entryAt(
    posture: IAutoMovieMotionHumanPosture,
  ): IHumanLimbKey["goal"] {
    if (
      !carryEntry ||
      assembleEntry === undefined ||
      readShoulderBones === undefined ||
      entryShoulder === undefined
    )
      return rawEntry;
    const now: IAutoMovieResolvedBone = readShoulder(
      assembleEntry(posture).pose,
    );
    const turn: number = posture.yaw - entryYaw;
    const delta: IAutoMovieQuaternion =
      turn === 0 ? { x: 0, y: 0, z: 0, w: 1 } : yawAxis(turn);
    const move = (p: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(
        now.worldPosition,
        turn === 0
          ? AutoMovieCoreVector3.subtract(p, entryShoulder.worldPosition)
          : AutoMovieCoreQuaternion.rotateVector(
              delta,
              AutoMovieCoreVector3.subtract(p, entryShoulder.worldPosition),
            ),
      );
    return {
      ...rawEntry,
      point: move(rawEntry.point),
      bend: move(rawEntry.bend),
      ...(rawEntry.rotation === undefined || turn === 0
        ? {}
        : {
            rotation: AutoMovieCoreQuaternion.normalize(
              AutoMovieCoreQuaternion.multiply(delta, rawEntry.rotation),
            ),
          }),
    };
  }
  const trajectoryStart: number = Math.min(
    start + Math.min(coordinated.delays[0] ?? 0, (windup - start) / 2),
    units[0]?.start ?? Infinity,
  );
  const startBeneath: ReturnType<typeof beneath> | undefined = carryEntry
    ? beneath(trajectoryStart)
    : undefined;
  if (startBeneath?.success === false)
    return withContactWarnings(
      startBeneath,
      driven,
      goal,
      measure,
      coordination,
      preparation,
      driving,
      touching,
      aim,
      winding,
      wound,
    );
  const startEntry: IHumanLimbKey["goal"] =
    startBeneath === undefined ? rawEntry : entryAt(startBeneath.value);
  // The limb's root (shoulder or hip) rides the body beneath: a step, a
  // trunk turn or a pivot laid under the strike carries it. The drive rides
  // with it from the contact's root, so the contact holds and a wind-up
  // before a step stays with the limb instead of reaching back for it.
  function observe(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IGoalResult {
    if (carryEntry && t >= end)
      return { success: true, value: entryAt(posture) };
    // The chamber already admitted this key and carries its warnings.
    const placed: IGoalResult = t === windup && wound?.success === true
      ? { success: true, value: wound.value }
      : t === time && landing?.success === true
        ? { success: true, value: landing.value }
        : observeHumanReach(read, posture, t);
    if (!placed.success) return placed;
    const initial: IGoalResult | undefined = windupRead === undefined
      ? undefined
      : observeHumanReach(windupRead, posture, t);
    if (initial?.success === false) return withContactWarnings(initial, placed);
    const result: IGoalResult = laid(posture, t, placed.value, initial?.value);
    return withContactWarnings(result, placed, initial);
  }
  function sample(
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieHumanLimbGoal {
    if (carryEntry && t >= end) return entryAt(posture);
    const result: IGoalResult = laid(
      posture,
      t,
      read(posture, t),
      windupRead?.(posture, t),
    );
    if (!result.success)
      throw new Error("Playback requested an inadmissible strike key.");
    return result.value;
  }
  // Keep the same off-axis contact fit at the fine approach keys as at
  // impact. Otherwise a free foot turn would be lost just before contact.
  const driveKeys: ITrajectoryKey[] = [
    { time: windup, type: "stop" },
    ...[2, 1]
      .map((steps: number): number => time - steps * HUMAN_PATH_FINEST)
      .filter((t: number): boolean => t > windup)
      .map((t: number): ITrajectoryKey => ({ time: t, type: "pass" })),
    { time, type: "pass" },
    ...(shin !== undefined && time + HUMAN_PATH_FINEST < through
      ? [{ time: time + HUMAN_PATH_FINEST, type: "pass" as const }] : []),
    { time: through, type: "stop" },
  ];
  const trajectory: ITrajectory = {
    read: Object.assign(sample, { observe }),
    // The path's onset in the chain, within the first half of its way to
    // the wind-up so it still leaves rest before it.
    start: trajectoryStart,
    ready: windup,
    relax: through,
    ...(turnSole || (effector.type === "hand" && props.goal.align === "contact")
      ? { contactKeys: new Set(driveKeys.map((key: ITrajectoryKey): number => key.time)) }
      : {}),
    // A rigidly aimed face needs the wrist attitude as well as its point.
    // Keep the velocity key and both sides of the drive free to move.
    ...(arm && props.goal.effector.type === "held" &&
        props.goal.effector.axis === undefined && props.goal.align === "frame" &&
        props.goal.freedom?.type === "fixed"
      ? { fixedWristKeys: new Set([time]) }
      : {}),
    ...(carryEntry ? {} : { end }),
    // The drive's last stretch is keyed at the finest step a recording
    // resolves, so the displayed effector meets the contact at the drive's
    // rate and along its line rather than at a joint interpolation's.
    keys: carryEntry ? [...driveKeys, { time: end, type: "stop" }] : driveKeys,
  };
  const position: IStrikePosition = {
    windup,
    time,
    through,
    direction,
    profile,
    ...(shin === undefined ? {} : { shin: { share, speed } }),
    ...(chamber === undefined ? {} : { chamber }),
  };
  const fitted: ReturnType<typeof keyedLimb> = keyedLimb(based, {
    limb: props.limb,
    side: props.side,
    trajectory,
    ...(automaticKnee && share < 1 ? { shinShare: share, shinTime: time } : {}),
    entry: startEntry,
    end: carryEntry ? end : props.phases.end,
    command: "AutoMovieMotionHumanReach.strike",
    position: (
      keys: readonly IHumanLimbKey[],
    ): IAutoMovieMotionHumanPreparedCurve => {
      if (correction === undefined)
        return prepareStrikePosition(keys, position);
      const committed: readonly IHumanLimbKey[] = keys.map((
        key: IHumanLimbKey,
      ): IHumanLimbKey => {
        const offset: IAutoMovieVector3 | undefined = adjustment(key.time);
        return offset === undefined ? key : {
          ...key,
          goal: { ...key.goal, point: AutoMovieCoreVector3.subtract(key.goal.point, offset) },
        };
      });
      return correction.add(prepareStrikePosition(committed, position));
    },
  });
  const warnings: IAutoMovieMotionError[] = [
    ...(driven.warnings ?? []),
    ...(goal.warnings ?? []),
    ...(measure.warnings ?? []),
    ...(coordination.warnings ?? []),
    ...(preparation?.warnings ?? []),
    ...(driving.warnings ?? []),
    ...(touching.warnings ?? []),
    ...(landing?.warnings ?? []),
    ...(aim?.warnings ?? []),
    ...(winding?.warnings ?? []),
    ...(wound?.warnings ?? []),
    ...(startBeneath?.warnings ?? []),
    ...(fitted.warnings ?? []),
  ];
  const notes: Pick<typeof fitted, "warnings"> = warnings.length === 0
    ? {}
    : { warnings };
  if (!fitted.success) return { ...fitted, ...notes };
  if (landing !== undefined) {
    const lay: ReturnType<typeof prepareLayPreparedLimb> = prepareLayPreparedLimb(
      context.body,
      fitted.value.track,
    );
    const { lower, effector: ankle }: IAutoMoviePlantChain = context.body.chains[props.limb]!.chain;
    const resolve: ReturnType<typeof prepareDirectPostureBones> = prepareDirectPostureBones(
      context.body,
      [lower, ankle],
    );
    function displayed(
      t: number,
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieVector3 {
      const bones: IAutoMovieResolvedBones = resolve(lay(t, [], posture));
      return readHumanLimbPoint(
        bones[AutoMovieCoreBoneIndex[lower]]!.worldPosition,
        bones[AutoMovieCoreBoneIndex[ankle]]!.worldPosition,
        share,
      );
    }
    const expected: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      landing.value.point,
      adjustment(time) ?? ZERO,
    );
    const gap: number = AutoMovieCoreVector3.distance(
      displayed(time, contactPose),
      expected,
    );
    if (gap > AutoMovieCoreFilmTolerance.SITE)
      return withContactWarnings(refuseHumanMotion({
        performer: context.subject, kind: "reach", axis: "goal.effector.shin",
        value: gap,
        feasible: { kind: "range", minimum: 0, maximum: AutoMovieCoreFilmTolerance.SITE, unit: "m" },
        reason: `the displayed shin misses the contact by ${gap} m after joint projection`,
        fix: "move the target or choose a knee pole within the hip's range",
      }, context.offset + time), notes);
    // Compare travel over the two neighbouring capture intervals. This
    // uses the same spatial resolution as the position curve refinement.
    const h: number = Math.min(
      HUMAN_PATH_FINEST,
      time - windup,
      through - time,
    );
    const before: ReturnType<typeof beneath> = beneath(time - h);
    if (!before.success) return withContactWarnings(before, notes);
    const after: ReturnType<typeof beneath> = beneath(time + h);
    if (!after.success) return withContactWarnings(after, notes, before);
    const travel: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      displayed(time + h, after.value),
      displayed(time - h, before.value),
    );
    const error: number = AutoMovieCoreVector3.distance(
      travel,
      AutoMovieCoreVector3.scale(direction, 2 * h * speed),
    );
    const angle: number = AutoMovieCoreVector3.angleBetween(travel, direction) * 180 /
      Math.PI;
    if (
      error > AutoMovieCoreFilmTolerance.REFINEMENT ||
      angle > AutoMovieCoreFilmTolerance.SITE_ATTITUDE
    )
      return withContactWarnings(refuseHumanMotion({
        performer: context.subject, kind: "reach", axis: "drive.speed",
        value: AutoMovieCoreVector3.length(travel) / (2 * h),
        reason: `the displayed shin differs from the requested ${speed} m/s drive by ${error / (2 * h)} m/s at ${angle} degrees`,
        fix: "adjust the contact direction, speed or knee pole",
      }, context.offset + time), notes, before, after);
    warnings.push(...(before.warnings ?? []), ...(after.warnings ?? []));
  }
  const value: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [...(placement?.part.tracks ?? []), fitted.value.track],
    events: [{ name: "contact", time }],
    defaults: uses,
    variations,
  });
  return warnings.length === 0
    ? { success: true, value }
    : { success: true, value, warnings };

  function surfaceOf(goal: IAutoMovieHumanLimbGoal): IAutoMovieVector3 {
    return goal.rotation === undefined || goal.contact === undefined
      ? goal.point
      : AutoMovieCoreVector3.add(
          goal.point,
          AutoMovieCoreQuaternion.rotateVector(goal.rotation, goal.contact),
        );
  }
}
