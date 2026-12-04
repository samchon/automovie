import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanTrace,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanStrokeSideOf } from "../../internal/repeat-placement/humanStrokeSideOf";
import { humanTracePathLayout } from "../../internal/trace-timing/humanTracePathLayout";
import { humanTraceRatioTimes } from "../../internal/trace-timing/humanTraceRatioTimes";
import { admitHumanTraceKeySeconds } from "../../internal/trace-timing/admitHumanTraceKeySeconds";
import type { IHumanLimbKey } from "../../internal/prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../../internal/prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import {
  prepareAssembleHumanPosture,
} from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareLiveHumanFrame } from "../../authoring/internal/prepareLiveHumanFrame";

/** Bind a held material point, its distance clock and the arm's keys. */
export function prepareHumanToolTrace(
  context: IAutoMovieMotionHumanActionContext,
  props: IToolTrace,
): IAutoMovieMotionHumanPreparedPart {
  const { effector, frame, start } = props;
  if (
    (frame.type === "held" && frame.prop === effector.prop) ||
    ((frame.type === "root" || frame.type === "site") &&
      frame.entity === effector.prop)
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "frame",
      value: frame,
      reason: "the course depends on the prop that follows it",
      fix: "express the course in the frame of a separate object or in the world",
    });
  if (effector.axis !== undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "effector.axis",
      value: effector.axis,
      reason: "a tool trace fixes the opening turn relative to the course frame",
      fix: "align the tool before the stroke and name just its material point",
    });
  if (props.path.type !== "polyline")
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "path",
      value: props.path.type,
      reason: "a held-tool course uses straight segments",
      fix: "give the course as a polyline",
    });
  const points: readonly IAutoMovieVector3[] = humanTracePathLayout(
    context,
    props.path,
    frame,
  );
  const times: readonly number[] = prepareToolTraceTimes(
    points,
    start,
    props.clock,
  );
  const end: number = times[times.length - 1]!;

  const side: AutoMovieHumanSide = humanStrokeSideOf(context, effector);
  const limb: AutoMovieHumanLimb = side === "left" ? "leftArm" : "rightArm";
  if (context.body.chains[limb] === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "participant",
      axis: "effector",
      value: effector.prop,
      reason: `the holding hand has no ${limb} chain to trace with`,
      fix: "use the hand of a body with a prepared arm chain",
    });
  const hand = side === "left" ? "leftHand" : "rightHand";
  const forearm = side === "left" ? "leftLowerArm" : "rightLowerArm";
  const posed: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    props.elbow === undefined ? [hand, forearm] : [hand],
  );
  const beneath: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> | undefined =
    context.beneath?.length
      ? prepareAssembleHumanPosture(context.body)
      : undefined;
  const readFrame: ReturnType<typeof prepareLiveHumanFrame> =
    prepareLiveHumanFrame(context, frame);
  const bindElbow: ReturnType<typeof prepareToolTraceElbow> =
    prepareToolTraceElbow(context, side, props.elbow);
  const entryBones: IAutoMovieResolvedBones = posed(context.entry.pose);
  const entryHand: IAutoMovieRigidTransform = boneFrame(
    entryBones[AutoMovieEngineBoneIndex[hand]]!,
  );
  const localTip: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.prepareLocalPoint(entryHand)(
      heldTip(context, effector),
    );
  const posture: IAutoMovieMotionHumanPosture = beneath(start);
  const openingPose: IAutoMoviePose = assemble?.(posture).pose ?? context.entry.pose;
  const openingBones: IAutoMovieResolvedBones =
    assemble === undefined ? entryBones : posed(openingPose);
  const opening: IAutoMovieRigidTransform = readFrame.at(() => posture, start);
  const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(opening.rotation),
    openingBones[AutoMovieEngineBoneIndex[hand]]!.worldRotation,
  );
  const lever: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    localTip,
  );
  const openingBend: IAutoMovieVector3 | undefined =
    props.elbow === undefined
      ? AutoMovieEngineRigidTransform.prepareLocalPoint(opening)(
          openingBones[AutoMovieEngineBoneIndex[forearm]]!.worldPosition,
        )
      : undefined;
  const input: string = `trace.${side}`;
  const keys: readonly IHumanLimbKey[] = points.map(
    (tip: IAutoMovieVector3, i: number): IHumanLimbKey => {
      const time: number = times[i]!;
      const under: IAutoMovieMotionHumanPosture =
        i === 0 ? posture : beneath(time);
      const target: IAutoMovieRigidTransform =
        i === 0 ? opening : readFrame.at(() => under, time);
      const goal: IToolTraceGoal = {
        point: AutoMovieEngineVector3.subtract(tip, lever),
        rotation,
      };
      return {
        type: "pass",
        time,
        pose: i === 0 ? openingPose : (assemble?.(under).pose ?? openingPose),
        frame: target,
        goal: {
          ...goal,
          ...bindElbow(under, time, target, goal, openingBend),
          reach: "exact",
          freedom: { type: "fixed" },
        },
      };
    },
  );
  return prepareHumanPart({
    tracks: [
      prepareHumanLimbTrack({
        start,
        end,
        body: context.body,
        limb,
        input,
        keys,
        position: prepareToolTracePosition,
        command: props.command,
        ...(context.work === undefined ? {} : { work: context.work }),
      }),
    ],
    inputs: [{ name: input, target: frame }],
  });
}

interface IToolTrace {
  effector: IAutoMovieMotionHumanEffectorHeld;
  path: IAutoMovieMotionHumanTrace.IPath;
  frame: IAutoMovieMotionFrameTarget;
  start: number;
  clock: IToolTraceClock;
  elbow?: IAutoMovieMotionHumanReach.IElbow;
  command: string;
}

type IToolTraceClock =
  | { type: "pace"; speed: number; limit: number }
  | { type: "window"; end: number; ratios?: readonly number[] };

/**
 * Distance selects the segment and its progress. Cumulative length follows
 * three.js 55ac1a2b1c21705e768cac2d0542f48d7e69bd32,
 * src/extras/core/CurvePath.js. A straight segment has an exact affine read.
 */
function prepareToolTraceTimes(
  points: readonly IAutoMovieVector3[],
  start: number,
  clock: IToolTraceClock,
): readonly number[] {
  if (clock.type === "window" && clock.ratios !== undefined)
    return humanTraceRatioTimes(clock.ratios, points.length, start, clock.end, "a held stroke");
  let end: number;
  let times: number[];
  const distances: number[] = [0];
  for (let i: number = 1; i < points.length; ++i)
      distances.push(
        distances[i - 1]! +
          AutoMovieEngineVector3.distance(points[i - 1]!, points[i]!),
      );
  const length: number = distances[distances.length - 1]!;
  if (clock.type === "pace") {
    if (!(clock.speed > 0))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "speed",
          value: clock.speed,
          reason: "the stroke needs a positive speed",
          fix: "give the course speed in metres per second",
        });
    end = start + length / clock.speed;
    if (end > clock.limit)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "end",
          value: end,
          reason: "the stroke ends after the action at the requested speed",
          fix: "allow enough action time for the course length divided by its speed",
        });
    times = distances.map(
        (distance: number): number => start + distance / clock.speed,
      );
  } else {
    end = clock.end;
    times = distances.map(
        (distance: number): number => start + (end - start) * (distance / length),
      );
  }
  return admitHumanTraceKeySeconds(times, end);
}

/** Store the wrist's exact straight segments as coefficients in action seconds. */
function prepareToolTracePosition(
  keys: readonly IHumanLimbKey[],
): IAutoMovieMotionHumanPreparedCurve {
  const coefficients: number[] = [];
  for (let i: number = 1; i < keys.length; ++i) {
    const from: IHumanLimbKey = keys[i - 1]!;
    const to: IHumanLimbKey = keys[i]!;
    const a: IAutoMovieVector3 = from.goal.point;
    const b: IAutoMovieVector3 = to.goal.point;
    const seconds: number = to.time - from.time;
    coefficients.push(
      a.x,
      (b.x - a.x) / seconds,
      a.y,
      (b.y - a.y) / seconds,
      a.z,
      (b.z - a.z) / seconds,
    );
  }
  return {
    times: keys.map((key: IHumanLimbKey): number => key.time),
    width: 3,
    degree: 1,
    coefficients,
  };
}

/** Read the prop's material point on the displayed entry, including a posed site. */
function heldTip(
  context: IAutoMovieMotionHumanActionContext,
  effector: IAutoMovieMotionHumanEffectorHeld,
): IAutoMovieVector3 {
  const reader: IAutoMovieMotionHumanPropReader = context.prop(effector.prop);
  const time: number = context.entry.time;
  if (effector.site === undefined) return reader.frame(time).position;
  const site: string = effector.site;
  const prop: IAutoMovieMotionHumanProp = reader.prop;
  const point: IAutoMovieMotionHumanProp.IPointsEntry | undefined =
    prop.points[site];
  const affordance: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === site,
  );
  if (point === undefined && affordance === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "effector.site",
      value: site,
      reason: `${effector.prop} has no material point named ${site}`,
      fix: "name a point declared by the prop",
    });
  const posed: ((t: number) => IAutoMovieRigidTransform) | undefined =
    reader.prepareSite?.(site);
  return posed !== undefined
    ? posed(time).position
    : AutoMovieEngineRigidTransform.preparePoint(reader.frame(time))(
        affordance?.frame.translation ?? point!.point,
      );
}

function boneFrame(bone: IAutoMovieResolvedBone): IAutoMovieRigidTransform {
  return { position: bone.worldPosition, rotation: bone.worldRotation };
}

type IToolTraceGoal = Pick<IAutoMovieHumanLimbGoal, "point"> & {
  rotation: IAutoMovieQuaternion;
};

/** Bind the chosen elbow rule to its fixed body, side and optional pole frame. */
function prepareToolTraceElbow(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  elbow: IAutoMovieMotionHumanReach.IElbow | undefined,
): (
  posture: IAutoMovieMotionHumanPosture,
  time: number,
  frame: IAutoMovieRigidTransform,
  goal: IToolTraceGoal,
  opening: IAutoMovieVector3 | undefined,
) => Pick<IAutoMovieHumanLimbGoal, "bend" | "elbow"> {
  if (elbow === undefined)
    return (_posture, _time, _frame, _goal, opening) => ({ bend: opening! });
  if (elbow.type === "preset" || elbow.type === "pole") {
    const preset = elbow.type === "preset"
      ? AutoMovieMotionHumanBend.prepareArm(context.body, side, elbow.preset)
      : undefined;
    const pole = elbow.type === "pole"
      ? prepareLiveHumanFrame(context, elbow.target)
      : undefined;
    return (posture, time, frame) => ({
      bend: AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(
        preset !== undefined
          ? preset(posture)
          : pole!.at(() => posture, time).position,
      ),
    });
  }
  const arm = { body: context.body, side };
  let solve: ReturnType<typeof AutoMovieMotionHumanBend.prepareSolve>;
  if (elbow.type === "strain" && !context.beneath?.length) {
    // Without an underlay, each key uses the same entry posture even when
    // its wrist is placed in a different frame. Share the placed sweep.
    const prepare = AutoMovieMotionHumanBend.prepareSolveAt(arm);
    let placed: ReturnType<typeof prepare> | undefined;
    solve = (moment) => (placed ??= prepare(moment))(moment);
  } else {
    solve = (
      elbow.type === "level"
        ? AutoMovieMotionHumanBend.prepareLevel
        : elbow.type === "forearmLevel"
          ? AutoMovieMotionHumanBend.prepareForearmLevel
          : AutoMovieMotionHumanBend.prepareSolve
    )(arm);
  }
  return (posture, _time, frame, goal) => {
    const world: IAutoMovieRigidTransform =
      AutoMovieEngineRigidTransform.prepareCompose(frame)({
        position: goal.point,
        rotation: goal.rotation,
      });
    return {
      bend: AutoMovieEngineRigidTransform.prepareLocalPoint(frame)(
        solve({ posture, point: world.position, rotation: world.rotation }),
      ),
      elbow: "placed",
    };
  };
}
