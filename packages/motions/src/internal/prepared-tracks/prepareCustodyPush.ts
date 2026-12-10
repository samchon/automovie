import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePrepareChainConstants,
  IAutoMovieRigidTransform,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanSlot } from "../../authoring/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareFrameHumanBone } from "../action-preparation/prepareFrameHumanBone";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { admitHumanDrivenGripKeys } from "../object-articulation/admitHumanDrivenGripKeys";
import { joinHumanParts } from "../part-composition/joinHumanParts";
import type { IPreparedLimbGoal } from "../prepared-track-sampling/IPreparedLimbGoal";
import { prepareReadPosedLimb } from "../prepared-track-sampling/prepareReadPosedLimb";
import { measureCustodyPush } from "../prop-custody/measureCustodyPush";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IContactKey } from "./prepare-custody-push/IContactKey";
import type { IPushCourse } from "./prepare-custody-push/IPushCourse";
import { prepareCourse } from "./prepare-custody-push/prepareCourse";
import { preparePushUnderlay } from "./prepare-custody-push/preparePushUnderlay";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "./prepareHumanLimbTrack";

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
): IAutoMovieMotionHumanPreparedPart {
  const measured: ReturnType<typeof measureCustodyPush> = measureCustodyPush(
    context,
    props,
  );
  if (!measured.success) throw new AutoMovieMotionHumanRefusal(measured);
  const motionEnd: number = props.phases.end;
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const release: number =
    props.release === undefined ? motionEnd : props.phases.time(props.release);
  if (start >= end)
    throw new AutoMovieMotionHumanRefusal({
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
    });
  if (release < end)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "release",
      value: release,
      feasible: { kind: "range", minimum: end, maximum: motionEnd, unit: "s" },
      reason: "the handles are released before the carrier stops",
      fix: "release at or after the stop",
    });
  // The set: the lean grows and the hands travel to the handles before the
  // carrier starts.
  const set: number =
    props.set === undefined ? start : props.phases.time(props.set);
  if (set > start)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "set",
      value: set,
      feasible: { kind: "range", minimum: 0, maximum: start, unit: "s" },
      reason: "the hands set on the handles after the carrier starts",
      fix: "name a set instant at or before the start",
    });

  const beneath: ReturnType<typeof prepareHumanBeneath> =
    preparePushUnderlay(context, motionEnd);
  const course: IPushCourse = prepareCourse(context, props, {
    start,
    end,
    entry: measured.entry,
    beneath,
  });
  const lean: number = measured.effort.lean;
  // With a set, the lean opens there and is at full weight as the hands
  // close and the carrier starts.
  const trunk: IAutoMovieMotionHumanPreparedPart =
    lean === 0
      ? prepareHumanPart({})
      : AutoMovieMotionHumanTrunk.lean(context, {
          phases: props.phases,
          start: props.set ?? props.start,
          end: props.end,
          ...(set < start ? { rise: start - set } : {}),
          toward: { type: "heading", azimuth: lean > 0 ? 0 : 180 },
          angle: Math.abs(lean),
        });
  const under: ReturnType<typeof prepareHumanBeneath> =
    lean === 0
      ? beneath
      : preparePushUnderlay(
          AutoMovieMotionHumanAuthoring.over(context, [trunk]),
          motionEnd,
        );
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(context.body);
  function key(time: number, frame: IAutoMovieRigidTransform): IContactKey {
    const posture: IAutoMovieMotionHumanPosture = under(time);
    return { time, frame, posture, pose: assemble(posture).pose };
  }
  const keys: IContactKey[] = course.times.map((time: number): IContactKey =>
    key(time, course.at(time)),
  );
  if (release > end) keys.push(key(release, keys[keys.length - 1]!.frame));
  const setKey: IContactKey | undefined =
    set < start ? key(set, measured.entry) : undefined;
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
  const bind: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
    AutoMovieEngineRigidTransform.prepareRelative(measured.entry);
  const local: ReturnType<typeof AutoMovieEngineRigidTransform.prepareLocalPoint> =
    AutoMovieEngineRigidTransform.prepareLocalPoint(measured.entry);
  const stopped: IAutoMovieMotionHumanPropReader = {
    ...measured.reader,
    frame: (): IAutoMovieRigidTransform => measured.entry,
  };
  const gripping: IAutoMovieMotionHumanActionContext = {
    ...context,
    prop: (): IAutoMovieMotionHumanPropReader => stopped,
  };
  const hands: IAutoMovieMotionHumanPreparedPart[] = props.handles.map(
    (
      { side, site }: IAutoMovieMotionHumanCustody.IHandle,
      index: number,
    ): IAutoMovieMotionHumanPreparedPart => {
      const grip: IAutoMovieMotionHumanGrip.IHeld =
        AutoMovieMotionHumanGrip.prepareAt(gripping, {
          side,
          target: { type: "site", entity: props.carrier, site },
        })(0);
      const wrist: IAutoMovieRigidTransform = bind({
        position: grip.goal.point,
        rotation: grip.goal.rotation!,
      });
      const goal: IHumanLimbKey["goal"] = {
        reach: "exact",
        point: wrist.position,
        rotation: wrist.rotation,
        bend: local(grip.goal.bend),
        contact: grip.goal.contact!,
        freedom: { type: "fixed" },
      };
      const carries: boolean = index === 0;
      const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
      // With a set, the hand leaves its entry place at the set, its arm as it
      // stands (its own swivel and twist), and reaches the handle at the start.
      const approach: IHumanLimbKey[] =
        setFrame === undefined ? [] : [entered(`${side}Arm`, ...setFrame)];
      try {
        const limb: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
          start: set,
          end: release,
          body: context.body,
          limb: `${side}Arm`,
          input: input.name,
          keys: [
            ...approach,
            ...keys.map(
              (key: IContactKey): IHumanLimbKey => ({
                ...key,
                type: "stop",
                goal,
              }),
            ),
          ],
          command: "AutoMovieMotionHumanCustody.push",
          ...(context.work === undefined ? {} : { work: context.work }),
        });
        const handle: IAutoMovieAffordance = measured.reader.prop.affordances!
          .find(({ id }: IAutoMovieAffordance): boolean => id === site)!;
        admitHumanDrivenGripKeys({
          body: context.body,
          track: limb,
          hand: `${side}Hand`,
          keys,
          point: handle.frame.translation,
          contact: grip.goal.contact!,
          rotation: wrist.rotation,
        });
        tracks.push(limb);
      } catch (error) {
        if (
          !(error instanceof AutoMovieMotionHumanRefusal) ||
          error.kind !== "reach"
        )
          throw error;
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: `handles[${index}]`,
          value: error.value,
          feasible: error.feasible,
          reason: `${side} hand at "${site}": ${error.reason}`,
          fix: error.fix,
        });
      }
      for (const [bone, angles] of Object.entries(grip.closure.joints)) {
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
      return prepareHumanPart({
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
                  fingers: grip.closure.joints,
                },
              ]
            : [],
      });
    },
  );
  return joinHumanParts([
    trunk,
    prepareHumanPart({
      inputs: course.input === undefined ? [input] : [course.input, input],
      tracks: [course.track],
    }),
    ...hands,
  ]);
}
