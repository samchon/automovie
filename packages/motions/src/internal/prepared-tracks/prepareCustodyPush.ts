import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePrepareChainConstants,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanSlot } from "../../primitives/human/authoring/group/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import type { IFixedHumanHandover } from "../action-preparation/IFixedHumanHandover";
import { prepareFixedHumanPlan } from "../action-preparation/prepareFixedHumanPlan";
import { prepareFrameHumanBone } from "../action-preparation/prepareFrameHumanBone";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import type { GraspStance } from "../body-kinematics/prepare-human-grasp-search/GraspStance";
import { prepareGraspStance } from "../body-kinematics/prepare-human-grasp-search/prepareGraspStance";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { prepareHumanGripChoice } from "../grasp/prepareHumanGripChoice";
import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { compileLimbTracks } from "../motion-compiler/contact/compileLimbTracks";
import { prepareGripFits } from "../motion-compiler/contact/prepareGripFits";
import type { IGripKey } from "../object-articulation/admit-human-driven-grip-keys/IGripKey";
import { extendHumanAuthoringContext } from "../part-composition/extendHumanAuthoringContext";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import type { IPreparedLimbGoal } from "../prepared-track-sampling/IPreparedLimbGoal";
import { prepareReadPosedLimb } from "../prepared-track-sampling/prepareReadPosedLimb";
import { measureCustodyPush } from "../prop-custody/measureCustodyPush";
import { prepareAuthoredHumanTrunkLean } from "../trunk-authoring/prepareAuthoredHumanTrunkLean";
import { prepareAuthoredHumanTrunkCrouch } from "../trunk-crouch/prepareAuthoredHumanTrunkCrouch";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "./IHumanLimbTrackKeys";
import type { IContactKey } from "./prepare-custody-push/IContactKey";
import type { IPushCourse } from "./prepare-custody-push/IPushCourse";
import { prepareCourse } from "./prepare-custody-push/prepareCourse";
import { preparePushUnderlay } from "./prepare-custody-push/preparePushUnderlay";
import { pushGripStops } from "./prepare-custody-push/pushGripStops";
import { pushGripTimes } from "./prepare-custody-push/pushGripTimes";
import { refinePushGrip } from "./prepare-custody-push/refinePushGrip";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanLimbTrackResult } from "./prepareHumanLimbTrackResult";

/**
 * Prepare the carrier track and the arms that close on its moving frame. With
 * a set (`IAutoMovieMotionHumanCustody.IPush.set`), the haul's lean grows from
 * the set to its full weight at the start, and each hand travels from where
 * it stands to its handle over the same span, so it closes on the handle of
 * the leaned trunk.
 */
export function prepareCustodyPush<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IPush<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const admission: ReturnType<typeof measureCustodyPush> = measureCustodyPush(
    context,
    props,
  );
  if (!admission.success) return admission;
  const measured: typeof admission.value = admission.value;
  const warnings: IAutoMovieMotionError[] = [...(admission.warnings ?? [])];
  function decline(
    failure: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
    return warnings.length === 0
      ? failure
      : { ...failure, warnings: [...warnings, ...(failure.warnings ?? [])] };
  }
  const motionEnd: number = props.phases.end;
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const release: number =
    props.release === undefined ? motionEnd : props.phases.time(props.release);
  if (start >= end)
    return decline(refuseHumanMotion({
      kind: "parameter",
      axis: "end",
      value: end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: motionEnd,
        unit: "s",
        open: "minimum",
      },
      reason: "the carrier must stop after it starts",
      fix: "name a later stop instant",
    }, context.offset + end));
  if (release < end)
    return decline(refuseHumanMotion({
      kind: "parameter",
      axis: "release",
      value: release,
      feasible: { kind: "range", minimum: end, maximum: motionEnd, unit: "s" },
      reason: "the handles are released before the carrier stops",
      fix: "release at or after the stop",
    }, context.offset + release));
  // The set: the lean grows and the hands travel to the handles before the
  // carrier starts.
  const set: number =
    props.set === undefined ? start : props.phases.time(props.set);
  if (set > start)
    return decline(refuseHumanMotion({
      kind: "parameter",
      axis: "set",
      value: set,
      feasible: { kind: "range", minimum: 0, maximum: start, unit: "s" },
      reason: "the hands set on the handles after the carrier starts",
      fix: "name a set instant at or before the start",
    }, context.offset + set));

  // For a load following the walk, lower the hips below low handles by
  // one forearm radius so the wrist has room to turn. Keep the walking
  // feet and bind the load's entry offset on this lowered root.
  const depth: number = context.body.measure.hipHeight - measured.height;
  const lower: ReturnType<typeof prepareAuthoredHumanTrunkCrouch> | undefined =
    props.path === undefined && depth > 0
      ? prepareAuthoredHumanTrunkCrouch(context, {
          phases: props.phases,
          start: props.set ?? props.start,
          end: props.release ?? props.end,
          rise: start - set,
          fall: 0,
          depth: depth + context.body.measure.forearmRadius,
          pitch: 0,
          legs: [],
        })
      : undefined;
  if (lower?.success === false) return decline(lower);
  warnings.push(...(lower?.warnings ?? []));
  const support: IAutoMovieMotionHumanActionContext =
    lower === undefined
      ? context
      : extendHumanAuthoringContext(context, [lower.value]);
  const lean: number = measured.effort.lean;
  const beneath: ReturnType<typeof preparePushUnderlay> | undefined =
    lean === 0 || props.path === undefined
      ? preparePushUnderlay(support, motionEnd)
      : undefined;
  const courseResult: ReturnType<typeof prepareCourse> = prepareCourse(
    support,
    props,
    {
      start,
      end,
      entry: measured.entry,
      ...(beneath === undefined ? {} : { beneath }),
    },
  );
  if (!courseResult.success) return decline(courseResult);
  warnings.push(...(courseResult.warnings ?? []));
  const course: IPushCourse = courseResult.value;
  // With a set, the lean opens there and is at full weight as the hands
  // close and the carrier starts.
  const leaned: ReturnType<typeof prepareAuthoredHumanTrunkLean> | undefined =
    lean === 0
      ? undefined
      : prepareAuthoredHumanTrunkLean(support, {
          phases: props.phases,
          start: props.set ?? props.start,
          end: props.end,
          ...(set < start ? { rise: start - set } : {}),
          toward: { type: "heading", azimuth: lean > 0 ? 0 : 180 },
          angle: Math.abs(lean),
        });
  if (leaned?.success === false) return decline(leaned);
  warnings.push(...(leaned?.warnings ?? []));
  const trunk: IAutoMovieMotionHumanPreparedPart = leaned?.value ??
    prepareHumanPart({});
  const under: ReturnType<typeof preparePushUnderlay> =
    lean === 0
      ? beneath!
      : preparePushUnderlay(
          AutoMovieMotionHumanAuthoring.over(support, [trunk]),
          motionEnd,
        );
  const limbs: ReturnType<typeof compileLimbTracks> =
    compileLimbTracks(context.body);
  function key(
    time: number,
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieResult<IGripKey, IAutoMovieMotionError, null> {
    const posed: ReturnType<typeof under> = under(time);
    if (!posed.success) return posed;
    const posture: IAutoMovieMotionHumanPosture = posed.value;
    return {
      ...posed,
      value: { time, frame, posture },
    };
  }
  const handles: IAutoMovieAffordance[] = props.handles.map(({ site }) =>
    measured.reader.prop.affordances!.find(({ id }): boolean => id === site)!,
  );
  const stops: readonly number[] = release > end
    ? [...course.times, release]
    : course.times;
  const times: readonly number[] = handles.some(
    (handle): boolean => handle.length !== undefined,
  )
    ? pushGripTimes(stops, support.beneath ?? [], motionEnd)
    : stops;
  const keys: IContactKey[] = [];
  const observations: IContactKey[] = [];
  function observe(time: number): ReturnType<typeof key> {
    if (time > end) return key(time, keys[course.times.length - 1]!.frame);
    const posed: ReturnType<typeof under> = lean === 0 && time === start && course.opening !== undefined
      ? { success: true, value: course.opening }
      : under(time);
    if (!posed.success) return posed;
    warnings.push(...(posed.warnings ?? []));
    const posture: IAutoMovieMotionHumanPosture = posed.value;
    const frame: ReturnType<typeof course.at> = course.at(
      time,
      lean === 0 ? posture : time === start ? course.opening : undefined,
    );
    if (!frame.success) return frame;
    warnings.push(...(frame.warnings ?? []));
    return {
      success: true,
      value: { time, frame: frame.value, posture },
    };
  }
  // The shoulder screen and track fits need the assembled pose. Interior
  // checks only lay the fitted joints onto the observed posture.
  function contact(observation: IGripKey): IContactKey {
    return { ...observation, pose: limbs.pose(observation.posture) };
  }
  for (const time of times) {
    const observed: ReturnType<typeof key> = observe(time);
    if (!observed.success) return decline(observed);
    warnings.push(...(observed.warnings ?? []));
    const at: IContactKey = contact(observed.value);
    observations.push(at);
    if (time === stops[keys.length]) keys.push(at);
  }
  // Reuse additional observations across both hands and the fixed-roll retry.
  const interior: Map<number, IGripKey> = new Map();
  function sample(time: number): ReturnType<typeof key> {
    const prior: IGripKey | undefined = interior.get(time);
    if (prior !== undefined) return { success: true, value: prior };
    const result: ReturnType<typeof key> = observe(time);
    if (result.success) interior.set(time, result.value);
    return result;
  }
  const setting: ReturnType<typeof key> | undefined = set < start
    ? key(set, measured.entry)
    : undefined;
  if (setting?.success === false) return decline(setting);
  warnings.push(...(setting?.warnings ?? []));
  const setKey: IContactKey | undefined =
    setting === undefined ? undefined : contact(setting.value);
  const setFrame: readonly [
    IContactKey,
    IAutoMovieSkeletonPoseResolution.IReading,
  ] | undefined =
    setKey === undefined
      ? undefined
      : [setKey, context.body.poseResolution.read(setKey.pose)];
  // Place the wrist, elbow and fitted angles at the displayed set pose.
  function entered(
    limb: "leftArm" | "rightArm",
    at: IContactKey,
    displayed: IAutoMovieSkeletonPoseResolution.IReading,
  ): IHumanLimbKey {
    const chain: IAutoMoviePrepareChainConstants.IConstants =
      context.body.chains[limb]!;
    const posed: IPreparedLimbGoal = prepareReadPosedLimb(context.body, limb)(
      prepareFrameHumanBone(context.body, chain.parent!)(displayed),
      at.pose,
    );
    const placed: IAutoMovieRigidTransform = bind({
      position: posed.position,
      rotation: posed.rotation,
    });
    const elbow: IAutoMovieRigidTransform = prepareFrameHumanBone(
      context.body,
      chain.chain.lower,
    )(displayed);
    return {
      ...at,
      type: "stop",
      goal: {
        reach: "exact",
        point: placed.position,
        rotation: placed.rotation,
        bend: local(elbow.position),
      },
      fitted: {
        swivel: (posed.swivel * 180) / Math.PI,
        twist: (posed.twist * 180) / Math.PI,
      },
    };
  }
  const input: IAutoMovieMotionHumanPreparedInput = {
    name: `custody.push:${props.carrier}:handles`,
    target: { type: "root", entity: props.carrier },
  };
  const bind: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> =
    AutoMovieCoreRigidTransform.prepareRelative(measured.entry);
  const local: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalPoint> =
    AutoMovieCoreRigidTransform.prepareLocalPoint(measured.entry);
  const openingKey: IContactKey = keys[0]!;
  const openingFrame: IAutoMovieRigidTransform = openingKey.frame;
  const bindOpening: ReturnType<typeof AutoMovieCoreRigidTransform.prepareRelative> =
    AutoMovieCoreRigidTransform.prepareRelative(openingFrame);
  const localOpening: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalPoint> =
    AutoMovieCoreRigidTransform.prepareLocalPoint(openingFrame);
  const stopped: IAutoMovieMotionHumanPropReader = {
    ...measured.reader,
    frame: (): IAutoMovieRigidTransform => openingFrame,
  };
  const gripping: IAutoMovieMotionHumanActionContext = {
    ...support,
    prop: (): IAutoMovieMotionHumanPropReader => stopped,
  };
  const hands: IAutoMovieMotionHumanPreparedPart[] = [];
  const fitting: readonly IContactKey[] = pushGripStops(
    keys,
    observations,
    end,
  );
  // Both hands rank against the same direct pose and planted feet. Prepare
  // each support only if some candidate reaches that key of the course.
  const supportAt: ReturnType<typeof prepareGraspStance> = prepareGraspStance(
    context.body,
  );
  const stances: Map<IAutoMovieMotionHumanPosture, () => GraspStance> = new Map();
  for (const { posture, pose } of fitting) {
    let stance: GraspStance | undefined;
    stances.set(
      posture,
      (): GraspStance => (stance ??= supportAt(posture, pose, reuseGrip)),
    );
  }
  // A wrist that reaches the opening bar can run out of rotation as the
  // walker turns. Carry each candidate in bar coordinates through the same
  // keys as the track, keeping each key's actual trunk and planted feet.
  const remaining = fitting.slice(1).map(({ frame, posture }: IContactKey) => ({
    posture,
    place: AutoMovieCoreRigidTransform.prepareCompose(frame),
    point: AutoMovieCoreRigidTransform.preparePoint(frame),
  }));
  // A carrier can travel farther than the walker's shoulder. Bring each
  // later shoulder back with the carrier to test reach at the opening wrist.
  // The limb track fits the moving body's wrist and elbow at each key.
  type Shoulder = (
    read: ReturnType<typeof prepareFrameHumanBone>,
  ) => IAutoMovieVector3;
  let later: Shoulder[] | undefined;
  function shoulders(bone: AutoMovieHumanoidBone): IAutoMovieVector3[] {
    if (later === undefined) {
      const world: ReturnType<typeof AutoMovieCoreRigidTransform.preparePoint> =
        AutoMovieCoreRigidTransform.preparePoint(openingFrame);
      later = observations.slice(1).map((key: IContactKey): Shoulder => {
        const pose: IAutoMovieSkeletonPoseResolution.IReading =
          context.body.poseResolution.read(key.pose);
        const point: ReturnType<typeof AutoMovieCoreRigidTransform.prepareLocalPoint> =
          AutoMovieCoreRigidTransform.prepareLocalPoint(key.frame);
        return (read): IAutoMovieVector3 => world(point(read(pose).position));
      });
    }
    const read: ReturnType<typeof prepareFrameHumanBone> =
      prepareFrameHumanBone(context.body, bone);
    return later.map((at: Shoulder): IAutoMovieVector3 => at(read));
  }
  // Settlement still samples the carrier and checks every displayed grip.
  // The arm fits and the curve have different input sets.
  const handover: IFixedHumanHandover | undefined = context.handover;
  const reuseGrip: ReturnType<typeof prepareGripFits> = prepareGripFits(
    context.body,
    handover,
    "pushGrips",
  );
  const plans: NonNullable<IFixedHumanHandover["fixed"]>["push"] =
    handover?.fixed === undefined ? undefined : (handover.fixed.push ??= []);
  let ordinal: number = 0;
  function fitTrack(
    track: IHumanLimbTrackKeys,
  ): ReturnType<typeof prepareHumanLimbTrackResult> {
    if (plans === undefined) return limbs.fit(track);
    const index: number = ordinal++;
    const { body: _body, work: _work, ...inputs } = track;
    return prepareFixedHumanPlan(
      context,
      plans[index] ??= {},
      inputs,
      (): ReturnType<typeof prepareHumanLimbTrackResult> => limbs.fit(track),
    );
  }
  for (const [index, { side, site }] of props.handles.entries()) {
    const handle: IAutoMovieAffordance = handles[index]!;
    const hangBend: IAutoMovieVector3 = AutoMovieMotionHumanBend.prepareHang(
      context.body,
      side,
    )(openingKey.posture);
    const bend: IAutoMovieVector3 = localOpening(hangBend);
    const course = remaining.map(({ posture, place, point }) => ({
      posture,
      place,
      bend: point(bend),
    }));
    function* follow(
      candidate: IAutoMovieMotionHumanHand.IWrist,
    ): Generator<IAutoMovieMotionHumanGrasp.IKey> {
      const localWrist: IAutoMovieRigidTransform = bindOpening({
        position: candidate.point,
        rotation: candidate.rotation,
      });
      for (const key of course) {
        const carried: IAutoMovieRigidTransform = key.place(localWrist);
        yield {
          posture: key.posture,
          wrist: { point: carried.position, rotation: carried.rotation },
          bend: key.bend,
        };
      }
    }
    // Choose a reachable symmetry turn and oblique power-grip tilt on the
    // leaned push posture instead of forcing the unrotated declared grip, which
    // can exceed wrist ROM at handle height.
    const chosenResult: ReturnType<typeof prepareHumanGripChoice> =
      prepareHumanGripChoice(gripping, {
        prop: props.carrier,
        site,
        side,
        posture: openingKey.posture,
        openingBend: hangBend,
        stances,
        ...(course.length === 0 ? {} : { course: follow }),
        ...(handle.length === undefined
          ? {}
          : { socket: true, shoulders: shoulders(`${side}UpperArm`) }),
        time: openingKey.time,
      });
    if (!chosenResult.success) return decline(chosenResult);
    warnings.push(...(chosenResult.warnings ?? []));
    const chosen: typeof chosenResult.value = chosenResult.value;
    const closure: ReturnType<ReturnType<typeof prepareCloseHumanGrip>> =
      chosen.closure ?? prepareCloseHumanGrip(context.body, side, chosen.grip)(
        chosen.wrist,
        chosen.colliders,
      );
    const wrist: IAutoMovieRigidTransform = bindOpening({
      position: chosen.wrist.point,
      rotation: chosen.wrist.rotation,
    });
    const pivot: IAutoMovieVector3 | undefined = handle.length === undefined
      ? undefined
      : prepareOffset(context.body, side, "grip")().point;
    const contactLocal: IAutoMovieVector3 = pivot ?? AutoMovieCoreQuaternion.rotateVector(
      AutoMovieCoreQuaternion.inverse(wrist.rotation),
      AutoMovieCoreVector3.subtract(handle.frame.translation, wrist.position),
    );
    // A round handle lets the hand roll around its axis. Keep the same
    // contact freedom when fitting and when checking the displayed wrist.
    const freedom: IAutoMovieMotionContactFreedom = chosen.freedom ??
      { type: "fixed" };
    const fixed: boolean = freedom.type === "fixed";
    const goal: IHumanLimbKey["goal"] = {
      reach: "exact",
      // Keep the wrist that actually closed clear of the material. The
      // socket is checked against the declared handle again after fitting.
      point: wrist.position,
      rotation: wrist.rotation,
      bend,
      elbow: "strain",
      contact: contactLocal,
      freedom,
    };
    const carries: boolean = index === 0;
    const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
    // With a set, the hand leaves its entry place at the set, its arm as it
    // stands (its own swivel and twist), and reaches the handle at the start.
    const approach: IHumanLimbKey[] =
      setFrame === undefined ? [] : [entered(`${side}Arm`, ...setFrame)];
    const checks: IContactKey[] = pivot === undefined ? keys : observations;
    function lay(
      lock: boolean,
    ): ReturnType<typeof prepareHumanLimbTrackResult> {
      const target: IHumanLimbKey["goal"] = lock
        ? { ...goal, freedom: { type: "fixed" } }
        : goal;
      function reach(key: IContactKey): IHumanLimbKey {
        return {
          ...key,
          type: "stop",
          ...(lock ? { fixedWrist: true } : fixed ? {} : { retainFittedWrist: true, refineContact: true }),
          goal: target,
        };
      }
      const freedoms: IAutoMovieMotionContactFreedom[] | undefined = fixed || lock
        ? undefined
        : checks.map((): IAutoMovieMotionContactFreedom => freedom);
      return refinePushGrip(
        {
          start: set,
          end: release,
          body: context.body,
          limb: `${side}Arm`,
          input: input.name,
          pivot,
          keys: [...approach, ...fitting.map(reach)],
          command: "AutoMovieMotionHumanCustody.push",
          ...(context.work === undefined ? {} : { work: context.work }),
        },
        {
          hand: `${side}Hand`,
          keys: checks,
          materialize: contact,
          ...(freedoms === undefined ? {} : { freedoms }),
          point: handle.frame.translation,
          contact: contactLocal,
          rotation: wrist.rotation,
        },
        context.offset,
        reach,
        sample,
        fitTrack,
      );
    }
    // A point-only correction can turn the wrist off the bar. Retain the
    // closure's rigid frame at every key when the free roll fails admission.
    let fitted = lay(false);
    if (!fitted.success && freedom.type === "cylinder" &&
        fitted.errors.every(({ kind }) => kind === "reach")) {
      const locked = lay(true);
      if (locked.success) fitted = locked;
    }
    if (!fitted.success) return handleFailure(fitted);
    warnings.push(...(fitted.warnings ?? []));
    tracks.push(fitted.value);

    function handleFailure(
      failure: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>,
    ): IAutoMovieResult.IFailure<null, IAutoMovieMotionError> {
      return decline({
        ...failure,
        errors: failure.errors.map(
          (error: IAutoMovieMotionError): IAutoMovieMotionError =>
            error.kind !== "reach"
              ? error
              : {
                  ...error,
                  path: `handles[${index}]`,
                  axis: `handles[${index}]`,
                  reason: `${side} hand at "${site}": ${error.reason}`,
                  source: error.source ?? error,
                  location: error.location ?? { filmTime: context.offset + start },
                },
        ),
      });
    }
    for (const [bone, angles] of Object.entries(closure.joints)) {
      if (angles === undefined) continue;
      tracks.push(
        prepareHumanJointTrack({
          start,
          end: release,
          bone: bone as AutoMovieHumanoidBone,
          blend: "replace",
          angles: [
            {
              type: "stop",
              time: start,
              value: { x: angles[0], y: angles[1], z: angles[2] },
            },
          ],
        }),
      );
    }
    const claim: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanSlot.claim(context, {
        phases: props.phases,
        entity: props.carrier,
        site,
        role: "grip",
        side,
        start: props.start,
        end: props.release ?? "after",
      });
    hands.push(prepareHumanPart({
      tracks,
      claims: claim.claims,
      contacts: [
        {
          part: `${side}Hand`,
          kind: "grip",
          start: start / motionEnd,
          end: release / motionEnd,
          support: {
            kind: "prop",
            subject: props.carrier,
            point: site,
            carries,
          },
        },
      ],
      holds:
        props.release === undefined && carries
          ? [
              {
                prop: props.carrier,
                side,
                start: start / motionEnd,
                fingers: closure.joints,
              },
            ]
          : [],
    }));
  }
  const value: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    ...(lower === undefined ? [] : [lower.value]),
    trunk,
    prepareHumanPart({
      inputs: course.input === undefined ? [input] : [course.input, input],
      tracks: [course.track],
    }),
    ...hands,
  ]);
  return warnings.length === 0
    ? { success: true, value }
    : { success: true, value, warnings };
}
