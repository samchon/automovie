import {
  AutoMovieEngineAffordanceArticulation,
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { prepareFitHumanLimbKey } from "../../internal/prepared-tracks/prepareFitHumanLimbKey";
import { prepareHumanCurve } from "../../internal/prepared-tracks/prepareHumanCurve";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { radiansHumanCurve } from "../../internal/prepared-tracks/radiansHumanCurve";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanObject } from "../../perform/AutoMovieMotionHumanObject";
import { prepareLayPreparedLimb } from "../prepared-track-sampling/prepareLayPreparedLimb";
import { preparePlacePreparedBone } from "../prepared-track-sampling/preparePlacePreparedBone";
import { prepareReadPreparedScalar } from "../prepared-track-sampling/prepareReadPreparedScalar";
import { HUMAN_FOOT_ROTATION_PITCH } from "../foot-support/HUMAN_FOOT_ROTATION_PITCH";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareHumanFootPedalTiming } from "../instrument-performance/prepareHumanFootPedalTiming";
import { prepareHumanFootPedalTransfer } from "../instrument-performance/prepareHumanFootPedalTransfer";

/** Plan the pedal coordinate and the corresponding foot rocker on one clock. */
export function prepareHumanFootPedal<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFoot.IPedal<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const { side, staging, phases } = props;
  const end: number = phases.end;
  const timing: ReturnType<typeof prepareHumanFootPedalTiming> =
    prepareHumanFootPedalTiming(props.presses, end, staging);
  const plate: IPlate = preparePlate(context, props.target, props.articulation);
  const pivot: "heel" | "ankle" = props.pivot ?? "heel";
  const resting: IPlateFrame = plate.at(0);
  const toes: number = context.entry.pose.joints.find((joint) => joint.bone === `${side}Toes`)?.flexion ?? 0;
  const transfer: ReturnType<typeof prepareHumanFootPedalTransfer> | undefined = staging === undefined
    ? undefined
    : prepareHumanFootPedalTransfer(
        context,
        side,
        pivot,
        staging,
        { position: resting.point, rotation: resting.rotation },
        plate.halfDepth,
        toes,
      );
  const rocker: IRocker = prepareRocker(
    context,
    side,
    pivot,
    plate,
    resting,
    transfer?.rest ?? context.entry.feet[side],
    toes,
  );
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const times: ITimeTravel[] = [];
  const stops: IStop[] = [];
  const positions = new Map<number, IPlacement>([[0, rocker.rest]]);
  const strokes = new Map<number, readonly ITravelStation[]>();
  function position(travel: number): IPlacement {
    const previous: IPlacement | undefined = positions.get(travel);
    if (previous !== undefined) return previous;
    const solved: IPlacement = rocker.at(plate.at(travel));
    positions.set(travel, solved);
    return solved;
  }
  stop(timing.contactStart, 0);
  for (const press of timing.strokes) {
    const motion: number = plate.travel * press.share;
    const stations: readonly ITravelStation[] = prepareStroke(motion);
    stop(press.start, 0);
    for (const { ratio, travel } of stations)
      times.push({ type: "pass", time: press.start + (press.peak - press.start) * ratio, value: travel });
    stop(press.peak, motion);
    stop(press.release, motion);
    for (let j: number = stations.length - 1; j >= 0; --j) {
      const { ratio, travel }: ITravelStation = stations[j]!;
      times.push({
        type: "pass",
        time: press.end - (press.end - press.release) * ratio,
        value: travel,
      });
    }
    stop(press.end, 0);
  }
  stop(timing.contactEnd, 0);

  const keys: ITimePlacement[] = times.map(({ type, time, value }): ITimePlacement =>
    ({ type, time, placement: position(value) }),
  );
  if (staging !== undefined && transfer !== undefined) {
    keys.unshift(
      { type: "stop", time: staging.start, placement: transfer.entry },
      {
        type: "pass",
        time: midpoint(staging.start, timing.contactStart),
        placement: transfer.apex,
      },
    );
    keys.push(
      {
        type: "pass",
        time: midpoint(timing.contactEnd, staging.end),
        placement: transfer.apex,
      },
      { type: "stop", time: staging.end, placement: transfer.entry },
    );
  }
  const duplicate: number = keys.findIndex(
    ({ time }, index): boolean => index > 0 && time <= keys[index - 1]!.time,
  );
  if (duplicate !== -1)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "presses", value: keys[duplicate]!.time,
      reason: "the pedal's key seconds must strictly increase at the supplied time resolution",
      fix: "separate the ramp and transfer boundaries by more time",
    });
  const track: IAutoMovieMotionHumanPreparedLimb =
    preparePedalLeg(context, side, plate.site, keys);
  const travel = prepareHumanCurve({ type: "scalar", keys: stops });
  const lay: ReturnType<typeof prepareLayPreparedLimb> =
    prepareLayPreparedLimb(context.body, track);
  const foot: ReturnType<typeof preparePlacePreparedBone> =
    preparePlacePreparedBone(context.body, `${props.side}Foot`);
  const neutral: IAutoMovieMotionHumanPosture =
    prepareHumanBeneath({ ...context, beneath: [] })(0);
  const travelAt: (t: number) => number = prepareReadPreparedScalar(travel);
  // Check the displayed rocker after the evaluator clamps its joints.
  // Check between neighboring keys as well as at the keys.
  for (const { time, value } of times) admit(time, position(value).plate);
  for (let i: number = 1; i < times.length; ++i) {
    const from: ITimeTravel = times[i - 1]!;
    const to: ITimeTravel = times[i]!;
    if (from.value === to.value) continue;
    const middle: number = midpoint(from.time, to.time);
    admit(middle, plate.at(travelAt(middle)));
  }
  const contacts: IAutoMovieMotionHumanPreparedContact[] = [
    {
      part: `${side}Foot`,
      kind: "bear",
      socket: "ball",
      support: { kind: "prop", subject: plate.prop, point: plate.site },
      start: timing.contactStart / end,
      end: timing.contactEnd / end,
    },
  ];
  if (staging !== undefined && transfer !== undefined) {
    if (pivot === "heel") contacts.push({
      part: `${side}Foot`, kind: "pivot", socket: "heel", support: transfer.support,
      start: timing.contactStart / end, end: timing.contactEnd / end,
    });
    if (staging.start === 0) contacts.push({ ...transfer.plant, start: 0, end: 0 });
    if (staging.end === end) contacts.push({ ...transfer.plant, start: 1, end: 1 });
    for (const [start, finish] of [
      [staging.start, timing.contactStart],
      [timing.contactEnd, staging.end],
    ] as const) {
      const middle: number = midpoint(start, finish);
      transfer.admit(foot(lay(middle, [], neutral)), transfer.apex);
      transfer.admit(foot(lay(midpoint(start, middle), [], neutral)));
      transfer.admit(foot(lay(midpoint(middle, finish), [], neutral)));
    }
    transfer.admit(foot(lay(staging.start, [], neutral)), transfer.entry);
    transfer.admit(foot(lay(staging.end, [], neutral)), transfer.entry);
  }

  return prepareHumanPart({
    tracks: [track],
    events: timing.events,
    contacts,
    drives: [{ prop: plate.prop, articulation: props.articulation, travel }],
  });

  function admit(time: number, frame: IPlateFrame): void {
    const displayed: IAutoMovieRigidTransform = foot(lay(time, [], neutral));
    rocker.admit(displayed.position, displayed.rotation, frame);
  }

  function stop(time: number, value: number): void {
    if (stops.at(-1)?.time === time) return;
    const key: IStop = { type: "stop", time, value };
    stops.push(key);
    times.push(key);
  }

  function prepareStroke(motion: number): readonly ITravelStation[] {
    const previous: readonly ITravelStation[] | undefined = strokes.get(motion);
    if (previous !== undefined) return previous;
    const peak: IPlacement = position(motion);
    // A circular chord's sagitta is r * (1 - cos(angle / 2)).
    // The maximum slope of the minimum-jerk share is 15/8.
    const segments: number = motion === 0
      ? 1
      : Math.max(4, Math.ceil((15 / 8) * Math.abs(peak.pitch) / rocker.step));
    const stations: ITravelStation[] = [];
    for (let i: number = 1; i < segments; ++i) {
      const ratio: number = i / segments;
      stations.push({ ratio, travel: motion * share(ratio) });
    }
    strokes.set(motion, stations);
    return stations;
  }
}

/** Read the middle of one interval in action seconds. */
function midpoint(start: number, end: number): number {
  return start + (end - start) / 2;
}

/** Fit each distinct rocker placement once, then give its curves action seconds. */
function preparePedalLeg(
  context: IAutoMovieMotionHumanActionContext,
  side: IAutoMovieMotionHumanFoot.IPedal["side"],
  site: string,
  times: readonly ITimePlacement[],
): IAutoMovieMotionHumanPreparedLimb {
  const { body, entry } = context;
  const limb = `${side}Leg` as const;
  const bendBone = `${side}LowerLeg` as const;
  const bend: IAutoMovieVector3 =
    preparePoseBones(body, [bendBone])(entry.pose)[
      AutoMovieEngineBoneIndex[bendBone]
    ]!.worldPosition;
  const fit: ReturnType<typeof prepareFitHumanLimbKey> = prepareFitHumanLimbKey(
    {
      body,
      limb,
      command: "AutoMovieMotionHumanFoot.pedal",
      ...(context.work === undefined ? {} : { work: context.work }),
    },
  );
  const seeds: Map<IAutoMovieMotionHumanFoot.IPlacement, ReturnType<typeof fit>> = new Map();
  const keys: IFittedKey[] = times.map(({ type, time, placement }, index): IFittedKey => {
    const { ankle, rotation } = placement;
    let seed: ReturnType<typeof fit> | undefined = seeds.get(placement);
    if (seed === undefined) {
      const key: IHumanLimbKey = {
        type, time, pose: entry.pose,
        goal: { point: ankle, rotation, bend, reach: "exact" },
      };
      try {
        seed = fit(key, index);
      } catch (error: unknown) {
        if (!(error instanceof AutoMovieMotionHumanRefusal) || error.kind !== "reach")
          throw error;
        throw pedalReach(site, error.reason);
      }
      seeds.set(placement, seed);
    }
    return { type, time, ankle, rotation, swivel: seed.swivel, twist: seed.twist ?? 0 };
  });
  return {
    type: "limb",
    limb,
    start: times[0]!.time,
    end: times.at(-1)!.time,
    position: prepareHumanCurve({
      type: "vector",
      keys: keys.map(({ type, time, ankle }: IFittedKey) => ({
        type,
        time,
        value: ankle,
      })),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: keys.map(({ type, time, rotation }: IFittedKey) => ({
        type,
        time,
        value: rotation,
      })),
    }),
    swivel: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        angle: true,
        keys: keys.map(({ type, time, swivel }: IFittedKey) => ({
          type,
          time,
          value: swivel,
        })),
      }),
    ),
    twist: radiansHumanCurve(
      prepareHumanCurve({
        type: "scalar",
        keys: keys.map(({ type, time, twist }: IFittedKey) => ({
          type,
          time,
          value: twist,
        })),
      }),
    ),
  };
}

/** Bind the stock plate's own articulation projection and its fixed placement. */
function preparePlate(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionHumanFoot.IPedal["target"],
  articulation: string,
): IPlate {
  if (target.type !== "site" || target.entity === undefined)
    throw plateRefusal("target", target.type, "name a pedal affordance on a fixed prop");
  const subject: string = target.entity;
  const source: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const { prop } = source;
  const affordances: readonly IAutoMovieAffordance[] = prop.affordances ?? [];
  const site: string = target.site;
  const slot: number = affordances.findIndex(
    (a: IAutoMovieAffordance): boolean => a.id === site,
  );
  const plate: IAutoMovieAffordance | undefined = affordances[slot];
  const joint: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === articulation,
  );
  if (
    prop.fixed !== true || prop.motion !== undefined || prop.poseAt !== undefined ||
    plate?.kind !== "pedal" || plate.width === undefined || plate.depth === undefined ||
    !(plate.width > 0 && plate.depth > 0)
  )
    throw plateRefusal("target", site, "use a fixed prop with a sized pedal plate");
  if (
    joint === undefined || joint.travel === undefined || !(joint.travel > 0) ||
    joint.rides !== undefined || joint.follows !== undefined ||
    !(plate === joint || (plate.rides === joint.id && plate.travel === undefined &&
        plate.follows === undefined && (joint.kind === "hinge" || joint.kind === "slider"))) ||
    AutoMovieEngineAffordanceArticulation.travel(
      affordances,
      source.state?.(context.offset) ?? {},
      joint.id,
    ) !== 0
  )
    throw plateRefusal("articulation", articulation, "use a released pedal drive or the released hinge or slider carrying the plate");
  const project: IAutoMovieMotionHumanProp["articulateSite"] =
    AutoMovieMotionHumanObject.articulateSite(prop);
  const articulate: IAutoMovieMotionHumanProp["articulate"] = prop.articulate;
  if (project === undefined && articulate === undefined)
    throw plateRefusal("articulation", articulation, "provide the prop's articulation reader");
  const place = AutoMovieEngineRigidTransform.prepareCompose(
    source.frame(context.offset),
  );

  function at(travel: number): IPlateFrame {
    const state: Readonly<Record<string, number>> = { [articulation]: travel };
    const posed: IAutoMovieAffordance | undefined =
      project?.(site, state) ?? articulate?.(state).affordances[slot];
    if (posed === undefined)
      throw plateRefusal("articulation", articulation, "project the pedal plate at its declared travel");
    const frame: IAutoMovieRigidTransform = place({
      position: posed.frame.translation,
      rotation: posed.frame.rotation,
    });
    return {
      point: frame.position,
      rotation: frame.rotation,
      normal: AutoMovieEngineQuaternion.rotateVector(frame.rotation, {
        x: 0,
        y: 1,
        z: 0,
      }),
      local: AutoMovieEngineRigidTransform.prepareLocalPoint(frame),
    };
  }
  return {
    prop: subject,
    site,
    travel: joint.travel,
    halfWidth: plate.width / 2,
    halfDepth: plate.depth / 2,
    at,
  };
}

/**
 * Bind the ball's circle about the heel or ankle. The circle-plane equation is
 * the one used by the stock piano rocker (AutoMovie e94d14e35,
 * handling/internal/pianoPedal.ts). The realized leg uses the shared two-bone
 * fit (Godot 7c97c297, scene/3d/two_bone_ik_3d.cpp).
 */
function prepareRocker(
  context: IAutoMovieMotionHumanActionContext,
  side: IAutoMovieMotionHumanFoot.IPedal["side"],
  anchor: NonNullable<IAutoMovieMotionHumanFoot.IPedal["pivot"]>,
  plate: IPlate,
  resting: IPlateFrame,
  foot: IAutoMovieMotionHumanFoot.IPlacement,
  flexion: number,
): IRocker {
  const { body } = context;
  const heel: IAutoMovieVector3 = anchor === "heel"
    ? prepareHumanFootOffset(body, side, "heel")(flexion)
    : { x: 0, y: 0, z: 0 };
  const ball: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")(
    flexion,
  );
  function turn(vector: IAutoMovieVector3): IAutoMovieVector3 {
    return AutoMovieEngineQuaternion.rotateVector(foot.rotation, vector);
  }
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    foot.ankle,
    turn(heel),
  );
  const span: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(ball, heel);
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    pivot,
    turn({ x: 1, y: 0, z: 0 }),
    span.x,
  );
  const cosine: IAutoMovieVector3 = turn({ x: 0, y: span.y, z: span.z });
  const sine: IAutoMovieVector3 = turn({ x: 0, y: -span.z, z: span.y });
  const slope: number = AutoMovieEngineVector3.dot(resting.normal, sine);
  if (slope === 0)
    throw pedalReach(plate.site, "the entry ball's rocker arc is tangent to the plate");
  const radius: number = Math.max(
    Math.hypot(heel.y, heel.z),
    Math.hypot(span.y, span.z),
  );
  const step: number =
    4 * Math.asin(Math.sqrt(Math.min(1, AutoMovieEngineFilmTolerance.REFINEMENT / (2 * radius))));
  admit(foot.ankle, foot.rotation, resting);
  const rest: IPlacement = {
    ankle: foot.ankle,
    rotation: foot.rotation,
    pitch: 0,
    plate: resting,
  };

  function at(frame: IPlateFrame): IPlacement {
    const up: IAutoMovieVector3 = frame.normal;
    const y: number = AutoMovieEngineVector3.dot(up, cosine);
    const z: number = AutoMovieEngineVector3.dot(up, sine);
    const height: number = AutoMovieEngineVector3.dot(
      up,
      AutoMovieEngineVector3.subtract(frame.point, centre),
    );
    const radius: number = Math.hypot(y, z);
    if (!(Math.abs(height) < radius))
      throw pedalReach(plate.site, "the pedal plane lies outside the ball's rocker arc");
    const angle: number = Math.asin(height / radius);
    const raw: number = (slope > 0 ? angle : Math.PI - angle) - Math.atan2(y, z);
    const pitch: number = Math.atan2(Math.sin(raw), Math.cos(raw));
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      foot.rotation,
      HUMAN_FOOT_ROTATION_PITCH((pitch * 180) / Math.PI),
    );
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(rotation, heel),
    );
    admit(ankle, rotation, frame);
    return { ankle, rotation, pitch, plate: frame };
  }

  function admit(
    ankle: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    frame: IPlateFrame,
  ): void {
    const struck: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineQuaternion.rotateVector(rotation, ball),
    );
    const face: IAutoMovieVector3 = frame.local(struck);
    const held: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      ankle,
      AutoMovieEngineQuaternion.rotateVector(rotation, heel),
    );
    if (
      Math.abs(face.x) > plate.halfWidth || Math.abs(face.z) > plate.halfDepth ||
      Math.abs(face.y) > AutoMovieEngineFilmTolerance.RIGID ||
      AutoMovieEngineVector3.distance(held, pivot) > AutoMovieEngineFilmTolerance.RIGID
    )
      throw pedalReach(plate.site, "the ball or pivot cannot stay on its support through the pedal stroke");
  }

  return { rest, step, at, admit };
}

/** Diagnose a missing or incompatible drive. */
function plateRefusal(axis: string, value: string, fix: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason: "the pedal needs a fixed plate with one independently driven coordinate",
    fix,
  });
}

/** Diagnose a pedal placement the requested rocker cannot follow. */
function pedalReach(site: string, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "target",
    value: site,
    reason,
    fix: "stage the ball on the released plate and place the heel or ankle within reach of the stroke",
  });
}

interface ITimeTravel {
  type: "stop" | "pass";
  time: number;
  value: number;
}

interface IStop extends ITimeTravel {
  type: "stop";
}

interface ITravelStation {
  ratio: number;
  travel: number;
}

interface ITimePlacement extends Pick<ITimeTravel, "type" | "time"> {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
}

interface IFittedKey extends Pick<ITimeTravel, "type" | "time"> {
  ankle: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  swivel: number;
  twist: number;
}

interface IPlacement {
  ankle: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  pitch: number;
  plate: IPlateFrame;
}

interface IPlateFrame {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  normal: IAutoMovieVector3;
  local(point: IAutoMovieVector3): IAutoMovieVector3;
}

interface IPlate {
  prop: string;
  site: string;
  travel: number;
  halfWidth: number;
  halfDepth: number;
  at(travel: number): IPlateFrame;
}

interface IRocker {
  rest: IPlacement;
  step: number;
  at(frame: IPlateFrame): IPlacement;
  admit(ankle: IAutoMovieVector3, rotation: IAutoMovieQuaternion, frame: IPlateFrame): void;
}
