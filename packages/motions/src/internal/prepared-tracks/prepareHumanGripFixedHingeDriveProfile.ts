import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineAffordanceValidation,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  type AutoMovieEngineMotionKeyCurve,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionProfile,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanGripOnAt } from "../grasp/prepareHumanGripOnAt";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { joinHumanParts } from "../../internal/part-composition/joinHumanParts";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareHumanObjectAffordance,
} from "../../internal/object-articulation/prepareHumanObjectAffordance";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { AutoMovieMotionHumanHand } from "../../authoring/AutoMovieMotionHumanHand";
import { AutoMovieMotionHumanSlot } from "../../authoring/AutoMovieMotionHumanSlot";
import { admitHumanDrivenGripKeys } from "../object-articulation/admitHumanDrivenGripKeys";
import * as humanFrameScope from "../../internal/reference-frames/humanFrameScope";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";

/**
 * Stage a rest-to-rest swing on a fixed hinge and bind the grip to its live site.
 * The limited hinge and its rigid child handle follow the structure of the
 * robosuite door rig, `824ac14cefcfb7ec125fe5eb2e0bad7364466154`,
 * `robosuite/models/assets/objects/door.xml`. Like the quintic mode in ROS 2
 * Joint Trajectory Controller, `0d3fc520831d10d4c1d16784e7378c2a0bf7b10f`,
 * the two stationary boundary states determine the degree-five segment.
 */
export function prepareHumanGripFixedHingeDriveProfile<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IDrive<Instant>,
  window: IWindow,
): IAutoMovieMotionHumanPreparedPart {
  const { profile, start, held, end, back, duration }: IWindow = window;
  if (profile.type !== "minimum-jerk")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "profile.type",
      value: profile.type,
      feasible: { kind: "alternatives", values: ["minimum-jerk"] },
      reason: "the profiled hinge swing uses a rest-to-rest stroke",
      fix: "use a minimum-jerk profile",
    });
  if (!(profile.from === 0 && held <= profile.start && profile.start < profile.end && profile.end <= end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "profile",
      value: profile,
      reason: `relative travel must start at zero and move within the grip window from ${held} s to ${end} s`,
      fix: "start the profile at zero degrees and place its action seconds within the grip window",
    });
  const { target, mechanism, effector }: IAutoMovieMotionHumanGrip.IDrive<Instant> = props;
  if (mechanism.type !== "swing" || mechanism.hinge !== undefined || effector.surface !== "grip")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "profile",
      value: mechanism.type,
      reason: "the profile needs a gripping hand and the handle's own hinge line",
      fix: "use a grip effector and a swing without an explicit hinge frame",
    });
  if (context.carrier !== undefined || (context.beneath?.length ?? 0) > 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "profile",
      value: target,
      reason: "the profiled grip fits on the entering body throughout its swing",
      fix: "stage the body at the hinge before beginning the drive",
    });
  if (target.type !== "site" || target.entity === undefined || target.entity === context.subject)
    throw hingeTarget(target.type);
  const subject: string = target.entity;
  const reader: IAutoMovieMotionHumanPropReader = readProp(context, subject);
  const prop: IAutoMovieMotionHumanProp = reader.prop;
  const sites: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const contact: ReturnType<typeof prepareHumanObjectAffordance> =
    prepareHumanObjectAffordance(prop, target.site);
  const handle: IAutoMovieAffordance | undefined = contact.rest;
  const hinge: IAutoMovieAffordance | undefined = sites.find(
    (site: IAutoMovieAffordance): boolean => site.id === handle?.rides,
  );
  if (
    prop.fixed !== true || prop.motion !== undefined || prop.poseAt !== undefined ||
    prop.point !== undefined || prop.soft !== undefined || prop.worn !== undefined ||
    prop.mounted !== undefined || prop.held !== undefined || (prop.tracks?.length ?? 0) !== 0 ||
    (prop.tethers?.length ?? 0) !== 0 || reader.prepareSite === undefined ||
    prop.articulate === undefined || contact.articulated === undefined ||
    handle?.kind !== "handle" || handle.follows !== undefined ||
    hinge?.kind !== "hinge" || hinge.rides !== undefined || hinge.follows !== undefined ||
    hinge.travel === undefined || sites.some(
      (site: IAutoMovieAffordance): boolean => site.follows?.id === hinge.id,
    )
  )
    throw hingeTarget(target.site);
  const state: Readonly<Record<string, number>> = reader.state?.(context.offset + held) ?? {};
  const base: number | null = AutoMovieEngineAffordanceArticulation.travel(
    sites,
    state,
    hinge.id,
  );
  if (base === null) throw hingeTarget(hinge.id);
  const { minimum, maximum }: ReturnType<typeof AutoMovieEngineAffordanceValidation.affordanceTravelRange> =
    AutoMovieEngineAffordanceValidation.affordanceTravelRange(hinge);
  const towardMinimum: number = minimum! - base;
  const towardMaximum: number = maximum! - base;
  // A half-turn limits the fit horizon to one swing between household stops.
  // The minimum-jerk share is monotone, so this endpoint bounds the full travel.
  const low: number = Math.max(-180, towardMinimum);
  const high: number = Math.min(180, towardMaximum);
  if (!(low <= profile.to && profile.to <= high))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "profile.to",
      value: profile.to,
      feasible: { kind: "range", minimum: low, maximum: high, unit: "deg" },
      reason: `the stroke leaves the supported travel from ${hinge.id}'s current ${base} degrees`,
      fix: "keep the displacement within the feasible swing",
    });
  const articulation: string = hinge.id;
  // A relative displacement to an admitted stop can round on subtraction.
  // The physical stop is the absolute angle the prop declared.
  const finish: number = profile.to === towardMinimum
    ? minimum!
    : profile.to === towardMaximum
      ? maximum!
      : base + profile.to;
  const keys: [
    AutoMovieEngineMotionKeyCurve.IStopKey,
    AutoMovieEngineMotionKeyCurve.IStopKey,
    ...AutoMovieEngineMotionKeyCurve.IStopKey[],
  ] = [
    { type: "stop", time: profile.start, value: base },
    { type: "stop", time: profile.end, value: finish },
  ];
  if (held < profile.start) keys.unshift({ type: "stop", time: held, value: base });
  if (profile.end < end) keys.push({ type: "stop", time: end, value: finish });
  const [firstStop, secondStop, ...laterStops] = keys;
  const travel: IAutoMovieMotionHumanPreparedCurve = {
    ...prepareHumanCurve({ type: "scalar", keys }),
    stops: [
      firstStop.value,
      secondStop.value,
      ...laterStops.map(({ value }) => value),
    ],
  };
  const read: (time: number) => number = prepareReadPreparedScalar(travel);
  const root: IAutoMovieRigidTransform = reader.frame(context.offset + held);
  const place: ReturnType<typeof AutoMovieEngineRigidTransform.prepareCompose> =
    AutoMovieEngineRigidTransform.prepareCompose(root);
  const project: NonNullable<typeof contact.articulated> = contact.articulated;
  const initial: IAutoMovieMotionHumanProp.IPosed = prop.articulate({
    ...state,
    [articulation]: base,
  });
  const initialSite: IAutoMovieAffordance | undefined = contact.posed(
    initial.affordances,
  );
  if (initialSite === undefined || initial.shapes === undefined) throw hingeTarget(target.site);
  function frameOf(site: IAutoMovieAffordance): IAutoMovieRigidTransform {
    return place({
      position: site.frame.translation,
      rotation: site.frame.rotation,
    });
  }
  const first: IAutoMovieRigidTransform = frameOf(initialSite);
  const posed: IAutoMovieMotionHumanPropReader = {
    ...reader,
    prop: { ...prop, affordances: initial.affordances, shapes: initial.shapes },
    frame: (): IAutoMovieRigidTransform => root,
    prepareSite: (): ((t: number) => IAutoMovieRigidTransform) => (): IAutoMovieRigidTransform => first,
  };
  const side: AutoMovieHumanSide = effector.side;
  const gripContext: IAutoMovieMotionHumanActionContext = {
    ...context,
    prop: (name: string): IAutoMovieMotionHumanPropReader =>
      name === subject ? posed : context.prop(name),
  };
  const grasp: ReturnType<ReturnType<typeof prepareHumanGripOnAt>> = prepareHumanGripOnAt(
    gripContext, context.body, { subject, affordance: target.site, side, bend: first.position },
  )(context.offset + held);
  const wrist: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(first)(
    {
      position: grasp.goal.point,
      rotation: grasp.goal.rotation!,
    },
  );
  const posture: IAutoMovieMotionHumanPosture = prepareHumanBeneath(context)(
    held,
  );
  const entered: IAutoMovieRigidTransform = humanFrameScope.prepareLink(context.body, `${side}Hand`)(
    posture,
  );
  const elbow: IAutoMovieVector3 = humanFrameScope.prepareLink(context.body, `${side}LowerArm`)(
    posture,
  ).position;
  const input: IAutoMovieMotionHumanPreparedInput = {
    name: `grip.drive.${side}:${subject}:${target.site}`,
    target,
  };
  // The steepest slope of the quintic share is 15/8. Fit and check the arm
  // over angular stations no farther apart than the film's attitude bound.
  const spans: number = Math.max(
    1,
    Math.ceil(
      (15 / 8) * Math.abs(profile.to) / AutoMovieEngineFilmTolerance.SITE_ATTITUDE,
    ),
  );
  const times: readonly number[] = [...new Set([
    held,
    ...Array.from({ length: spans + 1 }, (_: unknown, i: number): number =>
      i === spans ? profile.end : profile.start + ((profile.end - profile.start) * i) / spans,
    ),
    end,
  ])];
  const last: IAutoMovieRigidTransform = profile.to === 0
    ? first
    : frameAtTravel(finish);
  const { start: strokeStart, end: strokeEnd, to: displacement } = profile;
  function frameAtTravel(value: number): IAutoMovieRigidTransform {
    const site: IAutoMovieAffordance | undefined = project({
      ...state,
      [articulation]: value,
    });
    if (site === undefined) throw hingeTarget(handle!.id);
    return frameOf(site);
  }
  function sample(time: number): IAutoMovieRigidTransform {
    if (time <= strokeStart) return first;
    if (time >= strokeEnd) return last;
    return displacement === 0 ? first : frameAtTravel(read(time));
  }
  function station(time: number): IStation {
    return { time, frame: sample(time), posture };
  }
  function heldKey({ time, frame }: IStation): IHumanLimbKey {
    return {
      type: time === held || time === end ? "stop" : "pass",
      time,
      pose: context.entry.pose,
      frame,
      goal: {
        point: wrist.position,
        rotation: wrist.rotation,
        bend: AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(elbow),
        reach: "exact",
        contact: grasp.goal.contact!,
        freedom: { type: "fixed" },
      },
    };
  }
  function entryKey(time: number, frame?: IAutoMovieRigidTransform): IHumanLimbKey {
    const local: IAutoMovieRigidTransform = frame === undefined
      ? entered
      : AutoMovieEngineRigidTransform.prepareRelative(frame)(entered);
    return {
      type: "stop",
      time,
      pose: context.entry.pose,
      ...(frame === undefined ? {} : { frame }),
      goal: {
        point: local.position,
        rotation: local.rotation,
        bend: frame === undefined
          ? elbow
          : AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(elbow),
      },
    };
  }
  const trackProps: Pick<Parameters<typeof prepareHumanLimbTrack>[0], "body" | "limb" | "command" | "work"> = {
    body: context.body,
    limb: `${side}Arm`,
    command: "AutoMovieMotionHumanGrip.drive",
    ...(context.work === undefined ? {} : { work: context.work }),
  };
  const stations: readonly IStation[] = times.map(station);
  const track: IAutoMovieMotionHumanPreparedLimb = prepareHumanLimbTrack({
    ...trackProps,
    start,
    end: back === undefined ? duration : end,
    input: input.name,
    keys: [
      ...(start < held ? [entryKey(start, reader.prepareSite(target.site)(context.offset + start))] : []),
      ...stations.map(heldKey),
    ],
  });
  admitHumanDrivenGripKeys({
    body: context.body,
    track,
    hand: `${side}Hand`,
    keys: [
      ...stations,
      ...times.slice(1).map((to: number, i: number) => station((times[i]! + to) / 2)),
    ],
    point: AutoMovieEngineRigidTransform.prepareLocalPoint(first)(
      grasp.target.point,
    ),
    contact: grasp.goal.contact!,
    rotation: wrist.rotation,
  });
  const arm: IAutoMovieMotionHumanPreparedPart = prepareHumanPart({
    tracks: [track],
    inputs: [input],
  });
  const release: Instant | undefined = back === undefined
    ? undefined
    : props.holdEnd;
  const returning: IAutoMovieMotionHumanPreparedLimb[] = [];
  if (back !== undefined) {
    // Once the grip releases, another action may move the prop independently.
    const wristAtRelease: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(last)(
      wrist,
    );
    returning.push(
      prepareHumanLimbTrack({
        ...trackProps,
        start: end,
        end: back,
        keys: [
          {
            type: "stop",
            time: end,
            pose: context.entry.pose,
            goal: {
              point: wristAtRelease.position,
              rotation: wristAtRelease.rotation,
              bend: elbow,
            },
          },
          entryKey(back),
        ],
      }),
    );
  }
  return joinHumanParts([
    arm,
    AutoMovieMotionHumanHand.close(
      { ...gripContext, beneath: [arm] },
      {
        phases: props.phases,
        side,
        target,
        start: props.time,
        ...(release === undefined ? {} : { end: release }),
      },
    ),
    AutoMovieMotionHumanSlot.claim(context, {
      phases: props.phases,
      entity: subject,
      site: target.site,
      role: "grip",
      side,
      start: props.time,
      end: release ?? "after",
    }),
    prepareHumanPart({
      tracks: returning,
      events: [
        { name: "drive", time: held },
        { name: "driven", time: end },
      ],
      drives: [{ prop: subject, articulation, travel }],
    }),
  ]);
}

interface IWindow {
  profile: IAutoMovieMotionProfile;
  start: number;
  held: number;
  end: number;
  back: number | undefined;
  duration: number;
}

interface IStation {
  time: number;
  frame: IAutoMovieRigidTransform;
  posture: IAutoMovieMotionHumanPosture;
}

/** Read only a prop's placed capability. */
function readProp(context: IAutoMovieMotionHumanActionContext, subject: string): IAutoMovieMotionHumanPropReader {
  try {
    return context.prop(subject);
  } catch {
    throw hingeTarget(subject);
  }
}

/** Name the material constraint needed to stage a profiled handle. */
function hingeTarget(value: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "target",
    value,
    reason: "the profiled swing needs a posed handle that directly rides an independent, limited hinge on a fixed prop",
    fix: "stage the fixed prop, the hinge's stops and its moving handle",
  });
}
