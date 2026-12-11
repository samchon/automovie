import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionEntityReader,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { EXTENDED as HUMAN_SWING_PUMP_DATA_EXTENDED } from "../carrier-swing/human-swing-pump-data/EXTENDED";
import { TUCKED as HUMAN_SWING_PUMP_DATA_TUCKED } from "../carrier-swing/human-swing-pump-data/TUCKED";
import { TURN as HUMAN_SWING_PUMP_DATA_TURN } from "../carrier-swing/human-swing-pump-data/TURN";
import { SIDES } from "../reference-frames/SIDES";
import { prepareExternalHumanFrame } from "../reference-frames/prepareExternalHumanFrame";
import type { IHumanLimbKey } from "./IHumanLimbKey";
import type { IPumpKey } from "./prepare-base-pump/IPumpKey";
import type { IPumpPoseKey } from "./prepare-base-pump/IPumpPoseKey";
import type { PumpBone } from "./prepare-base-pump/PumpBone";
import { prepareHumanJointTrack } from "./prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "./prepareHumanLimbTrack";
import { prepareHumanRootTrack } from "./prepareHumanRootTrack";
import { createHumanMotionAbort } from "../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Key the seated pump from its carrier's published turning instants.
 *
 * The trunk extension and knee flexion use carrier/internal/HumanSwingPump.ts.
 * The fixture supplies the turning instants, so preparation needs no scan of
 * the seat trajectory.
 */
export function prepareBasePump<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IPump<Instant>,
  entered: IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { phases, seat, hands }: IAutoMovieMotionHumanBase.IPump<Instant> = props;
  const start: number = phases.time(props.start);
  const end: number = phases.time(props.end);
  if (start < 0 || end <= start || phases.end < end)
    throw createHumanMotionAbort({
      kind: "parameter", axis: "end", value: end,
      reason: "the pump needs an ordered window inside the action",
      fix: "place the end after the start within the phases",
    });
  const lean: number = HumanMotionBound.within(
    "lean",
    props.lean ?? 30,
    0,
    45,
    "deg",
  );
  const { entry, offset }: IAutoMovieMotionHumanActionContext = context;
  const subject: string = seat.entity ?? context.subject;
  const carrier: IAutoMovieMotionEntityReader | undefined = context.entity?.(
    subject,
  );
  if (carrier === undefined || carrier.cycle("swing") === undefined)
    throw createHumanMotionAbort({
      kind: "participant", axis: "seat", value: seat,
      reason: "the seat has no published swing cycle",
      fix: "place the swing before the rider and publish its turning instants",
    });
  const target: ReturnType<typeof prepareExternalHumanFrame> = prepareExternalHumanFrame(
    context,
    seat,
  );
  const opening: IAutoMovieRigidTransform = target.at(0);
  const rotation = entry.pose.root?.rotation ?? humanPostureHeading(entry.posture);
  const relative: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(opening)(
    {
      position: entry.pose.root?.translation ?? entry.posture.root,
      rotation,
    },
  );
  const marks: number[] = [];
  let next: number | undefined;
  for (let i: number = 1; ; ++i) {
    const time: number | undefined = carrier.instant(`turn${i}`);
    if (time === undefined) break;
    const local: number = time - offset;
    if (local > end) {
      next = local;
      break;
    }
    if (local > start) marks.push(local);
  }
  const first: number = marks[0] ?? next ?? end;
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    target.at(first).position,
    target.at(start).position,
  );
  let extending: boolean = AutoMovieEngineVector3.dot(ahead, direction) >= 0;
  const poses: IPumpKey[] = [{ time: start }];
  add(
    start + Math.min(HUMAN_SWING_PUMP_DATA_TURN / 2, (first - start) / 3),
    extending,
  );
  for (const [i, mark] of marks.entries()) {
    const previous: number = marks[i - 1] ?? start;
    const after: number = marks[i + 1] ?? end;
    const half: number = Math.min(
      HUMAN_SWING_PUMP_DATA_TURN / 2,
      (mark - previous) / 3,
      (after - mark) / 3,
    );
    add(mark - half, extending);
    extending = !extending;
    add(Math.min(end, mark + half), extending);
  }
  add(end, extending);

  const grips: IAutoMovieMotionHumanPreparedContact[] = [];
  const gripInputs: IAutoMovieMotionHumanPreparedInput[] = [];
  const gripTracks: ReturnType<typeof prepareHumanLimbTrack>[] = [];
  const gripSides: readonly AutoMovieHumanSide[] = SIDES.filter(
    (side): boolean => hands?.[side] !== undefined,
  );
  const demand: readonly AutoMovieHumanoidBone[] = gripSides.flatMap(
    (side): AutoMovieHumanoidBone[] => [`${side}Hand`, `${side}LowerArm`],
  );
  const bones: IAutoMovieResolvedBones | undefined =
    demand.length === 0
      ? undefined
      : context.body.poseResolution.prepareBones(demand).map(entry.pose);
  const spine: ReturnType<typeof joint> = joint("spine");
  const poseKeys: readonly IPumpPoseKey[] = bones === undefined
    ? []
    : [...(start === 0 ? [] : [{ time: 0 }]), ...poses].map(poseKey);
  for (const side of gripSides) {
    const site: IAutoMovieMotionFrameTargetSite | undefined = hands?.[side];
    if (site === undefined) continue;
    const part = `${side}Hand` as const;
    const held: IAutoMovieMotionHumanEntryState.ISupport | undefined = entry.supports.find(
      (contact): boolean =>
        contact.kind === "grip" && contact.part === part && contact.support.kind === "prop" &&
        contact.support.subject === (site.entity ?? context.subject) && contact.support.point === site.site,
    );
    if (held === undefined)
      throw createHumanMotionAbort({
        kind: "reach", axis: `hands.${side}`, value: site,
        reason: "the pump carries a chain grip already established at entry",
        fix: "grip the chain before entering the pump",
      });
    grips.push({ ...held, start: 0, end: 1 });
    const frame: ReturnType<typeof prepareExternalHumanFrame> = prepareExternalHumanFrame(
      context,
      site,
    );
    const first: IAutoMovieRigidTransform = frame.at(0);
    const bind: ReturnType<typeof AutoMovieEngineRigidTransform.prepareRelative> =
      AutoMovieEngineRigidTransform.prepareRelative(first);
    const hand = bones![AutoMovieEngineBoneIndex[part]]!;
    const elbow = bones![AutoMovieEngineBoneIndex[`${side}LowerArm`]]!;
    const wrist: IAutoMovieRigidTransform = bind({
      position: hand.worldPosition,
      rotation: hand.worldRotation,
    });
    const bend: IAutoMovieVector3 = bind({
      position: elbow.worldPosition,
      rotation: hand.worldRotation,
    }).position;
    const input: string = `pump.${part}`;
    gripInputs.push({ name: input, target: site });
    gripTracks.push(
      prepareHumanLimbTrack({
        start: 0,
        end: phases.end,
        input,
        body: context.body,
        limb: `${side}Arm`,
        command: "AutoMovieMotionHumanBase.pump",
        ...(context.work === undefined ? {} : { work: context.work }),
        keys: poseKeys.map(
          ({ time, pose }): IHumanLimbKey => ({
            type: "stop",
            time,
            pose,
            frame: time === 0 ? first : frame.at(time),
            goal: {
              point: wrist.position,
              rotation: wrist.rotation,
              bend,
              reach: "exact",
            },
          }),
        ),
      }),
    );
  }
  return prepareHumanPart({
    ...entered,
    tracks: [
      ...entered.tracks,
      prepareHumanRootTrack({
        start: 0,
        end: phases.end,
        input: "pump.seat",
        position: [{ type: "stop", time: 0, value: relative.position }],
        rotation: [{ type: "stop", time: 0, value: relative.rotation }],
      }),
      spine,
      joint("leftLowerLeg"),
      joint("rightLowerLeg"),
      ...gripTracks,
    ],
    inputs: [
      ...entered.inputs,
      { name: "pump.seat", target: seat },
      ...gripInputs,
    ],
    events: marks.map(
      (time, i): IAutoMovieMotionEvent => ({ name: `turn${i + 1}`, time }),
    ),
    contacts: [
      {
        part: "seat",
        kind: "seat",
        start: 0,
        end: 1,
        support: { kind: "prop", subject, point: seat.site, carries: false },
      },
      ...grips,
    ],
    ends: entry.base,
  });

  function add(time: number, extend: boolean): void {
    if (poses.at(-1)!.time < time) poses.push({ time, extend });
  }

  function pumpFlexion(bone: PumpBone, extend: boolean | undefined): number {
    const initial: number = entry.posture.joints[bone]?.[0] ?? 0;
    if (extend === undefined) return initial;
    return bone === "spine"
      ? initial - (extend ? lean : 0)
      : extend
        ? HUMAN_SWING_PUMP_DATA_EXTENDED
        : HUMAN_SWING_PUMP_DATA_TUCKED;
  }

  function poseKey({ time, extend }: IPumpKey): IPumpPoseKey {
    const frame: IAutoMovieRigidTransform = time === 0
      ? opening
      : target.at(time);
    const root: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(frame)(
      relative,
    );
    const flexion: number = pumpFlexion("spine", extend);
    const saved = entry.posture.joints.spine;
    return {
      time,
      pose: {
        ...entry.pose,
        root: AutoMovieEngineTransform.of(root.position, root.rotation),
        joints: [
          ...entry.pose.joints.filter(({ bone }): boolean => bone !== "spine"),
          {
            bone: "spine",
            flexion,
            abduction: saved?.[1] ?? 0,
            twist: saved?.[2] ?? 0,
          },
        ],
      },
    };
  }

  function joint(bone: PumpBone): ReturnType<typeof prepareHumanJointTrack> {
    const saved: IAutoMovieMotionHumanPosture["joints"][AutoMovieHumanoidBone] = entry.posture.joints[bone];
    const abduction: number = saved?.[1] ?? 0;
    const twist: number = saved?.[2] ?? 0;
    return prepareHumanJointTrack({
      start,
      end: phases.end,
      bone,
      blend: "replace",
      angles: poses.map(({ time, extend }) => ({
        type: "stop",
        time,
        value: {
          x: pumpFlexion(bone, extend),
          y: abduction,
          z: twist,
        },
      })),
    });
  }
}
