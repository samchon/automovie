import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedProp,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { measureCustodyPush } from "../prop-custody/measureCustodyPush";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { prepareHumanPropTrack } from "../../internal/prepared-tracks/prepareHumanPropTrack";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareReadPreparedRotation } from "../prepared-track-sampling/prepareReadPreparedRotation";
import { prepareReadPreparedVector } from "../prepared-track-sampling/prepareReadPreparedVector";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import { AutoMovieMotionHumanSlot } from "../../authoring/AutoMovieMotionHumanSlot";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { admitHumanDrivenGripKeys } from "../object-articulation/admitHumanDrivenGripKeys";
import { prepareCustodyFixtureFrame } from "../prop-custody/prepareCustodyFixtureFrame";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/** Prepare the carrier track and the arms that close on its moving frame. */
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

  const beneath: ReturnType<typeof prepareHumanBeneath> =
    preparePushUnderlay(context, motionEnd);
  const course: IPushCourse = prepareCourse(context, props, {
    start,
    end,
    entry: measured.entry,
    beneath,
  });
  const lean: number = measured.effort.lean;
  const trunk: IAutoMovieMotionHumanPreparedPart =
    lean === 0
      ? prepareHumanPart({})
      : AutoMovieMotionHumanTrunk.lean(context, {
          phases: props.phases,
          start: props.start,
          end: props.end,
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
      try {
        const limb: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
          start,
          end: release,
          body: context.body,
          limb: `${side}Arm`,
          input: input.name,
          keys: keys.map(
            (key: IContactKey): IHumanLimbKey => ({
              ...key,
              type: "stop",
              goal,
            }),
          ),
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

/** Read the outgoing support pose at the closing handle key. */
function preparePushUnderlay(
  context: IAutoMovieMotionHumanActionContext,
  end: number,
): ReturnType<typeof prepareHumanBeneath> {
  return prepareHumanBeneath({
    ...context,
    // Match the placed action's terminal hold. Only this fitting reader sees
    // the ending tracks at the exact boundary; their curves keep their keys.
    beneath: (context.beneath ?? []).map(
      (
        part: IAutoMovieMotionHumanPreparedPart,
      ): IAutoMovieMotionHumanPreparedPart => ({
        ...part,
        tracks: part.tracks.flatMap(
          (
            track: IAutoMovieMotionHumanPreparedTrack,
          ): IAutoMovieMotionHumanPreparedTrack[] =>
            track.start >= end
              ? []
              : [track.end === end ? { ...track, end: Infinity } : track],
        ),
      }),
    ),
  });
}

/** A carrier course expressed in one frame throughout its prepared track. */
interface IPushCourse {
  input?: IAutoMovieMotionHumanPreparedInput;
  track: IAutoMovieMotionHumanPreparedProp;
  times: readonly number[];
  at: (t: number) => IAutoMovieRigidTransform;
}

/** The fixed inputs to preparing the course. */
interface ICourseSetup {
  start: number;
  end: number;
  entry: IAutoMovieRigidTransform;
  beneath: (t: number) => IAutoMovieMotionHumanPosture;
}

/** A common pose and carrier frame for fitting the hands at one key. */
interface IContactKey {
  time: number;
  pose: IAutoMoviePose;
  frame: IAutoMovieRigidTransform;
  posture: IAutoMovieMotionHumanPosture;
}

/** A carrier pose at a resolved action second. */
interface ICourseKey {
  time: number;
  pose: IAutoMovieRigidTransform;
}

/** Prepare the curves and the frame used to fit the grips at their keys. */
function prepareCourse<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IPush<Instant>,
  setup: ICourseSetup,
): IPushCourse {
  const { start, end, entry, beneath }: ICourseSetup = setup;
  const target: IAutoMovieMotionFrameTarget | undefined =
    props.path === undefined
      ? { type: "root" }
      : (prepareCustodyFixtureFrame(context, props.frame, end) ?? props.frame);
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    target === undefined
      ? undefined
      : { name: `custody.push:${props.carrier}:course`, target };
  const parent: ((t: number) => IAutoMovieRigidTransform) | undefined =
    props.path === undefined
      ? (t: number): IAutoMovieRigidTransform => {
          const posture: IAutoMovieMotionHumanPosture = beneath(t);
          return {
            position: posture.root,
            rotation: humanPostureHeading(posture),
          };
        }
      : target === undefined
        ? undefined
        : AutoMovieMotionHumanFrame.prepareAt(context, { target });
  const explicit: readonly ICourseKey[] | undefined = props.path?.map(
    ({ time, pose }: IAutoMovieMotionHumanCustody.IKey<Instant>): ICourseKey => ({
      time: props.phases.time(time),
      pose,
    }),
  );
  if (explicit?.length === 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path",
      value: 0,
      reason: "the carrier's path names no pose",
      fix: "give a path pose or omit the path to carry the entry offset",
    });
  if (explicit !== undefined) {
    for (const [index, { time }] of explicit.entries())
      if (
        time < start ||
        time > end ||
        (index > 0 && time <= explicit[index - 1]!.time)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: `path[${index}].time`,
          value: time,
          reason: "path keys must increase inside the carrier's travel window",
          fix: "order the keys between start and end, with one key per instant",
        });
  }
  const opening: IAutoMovieRigidTransform | undefined = parent?.(start);
  const localEntry: IAutoMovieRigidTransform =
    opening === undefined
      ? entry
      : AutoMovieEngineRigidTransform.prepareRelative(opening)(entry);
  if (explicit !== undefined) {
    const first: IAutoMovieRigidTransform = explicit[0]!.pose;
    if (
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(first.position, localEntry.position),
      ) > AutoMovieEngineFilmTolerance.SITE ||
      AutoMovieEngineQuaternion.angle(first.rotation, localEntry.rotation) >
        (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "path[0].pose",
        value: first,
        reason: "the carrier's first path pose would jump from its entry placement",
        fix: "start the path at the carrier's entry placement",
      });
  }
  const keys: readonly ICourseKey[] =
    explicit ?? [{ time: start, pose: localEntry }];
  const track: IAutoMovieMotionHumanPreparedProp = prepareHumanPropTrack({
    prop: props.carrier,
    start,
    end,
    ...(input === undefined ? {} : { input: input.name }),
    position: keys.map(
      (
        { time, pose }: ICourseKey,
        index: number,
      ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
        time,
        type: index === 0 || index === keys.length - 1 ? "stop" : "pass",
        value: pose.position,
      }),
    ),
    rotation: keys.map(
      (
        { time, pose }: ICourseKey,
        index: number,
      ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
        time,
        type: index === 0 || index === keys.length - 1 ? "stop" : "pass",
        value: pose.rotation,
      }),
    ),
  });
  const position: (t: number) => IAutoMovieVector3 = prepareReadPreparedVector(
    track.position,
  );
  const rotation: (t: number) => IAutoMovieQuaternion =
    prepareReadPreparedRotation(track.rotation);
  const times: readonly number[] = [
    start,
    ...keys
      .map(({ time }: ICourseKey): number => time)
      .filter((time: number): boolean => start < time && time < end),
    end,
  ];
  return {
    track,
    times,
    ...(input === undefined ? {} : { input }),
    at: (t: number): IAutoMovieRigidTransform => {
      const pose: IAutoMovieRigidTransform = {
        position: position(t),
        rotation: rotation(t),
      };
      return parent === undefined
        ? pose
        : AutoMovieEngineRigidTransform.prepareCompose(
            t === start ? opening! : parent(t),
          )(pose);
    },
  };
}
