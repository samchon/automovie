import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import { prepareLiveHumanFrame } from "../reference-frames/prepareLiveHumanFrame";
import { humanStrokeSideOf } from "../repeat-placement/humanStrokeSideOf";
import { humanTracePathLayout } from "../trace-timing/humanTracePathLayout";
import type { IToolTrace } from "./prepare-human-tool-trace/IToolTrace";
import type { IToolTraceGoal } from "./prepare-human-tool-trace/IToolTraceGoal";
import { heldTip } from "./prepare-human-tool-trace/heldTip";
import { prepareToolTraceElbow } from "./prepare-human-tool-trace/prepareToolTraceElbow";
import { prepareToolTracePosition } from "./prepare-human-tool-trace/prepareToolTracePosition";
import { prepareToolTraceTimes } from "./prepare-human-tool-trace/prepareToolTraceTimes";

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
  const entryHandBone: IAutoMovieResolvedBone =
    entryBones[AutoMovieEngineBoneIndex[hand]]!;
  const entryHand: IAutoMovieRigidTransform = {
    position: entryHandBone.worldPosition,
    rotation: entryHandBone.worldRotation,
  };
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
