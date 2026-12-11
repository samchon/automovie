import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanReach,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import type { IHumanLimbKey } from "../prepared-tracks/IHumanLimbKey";
import type { IHumanLimbTrackKeys } from "../prepared-tracks/IHumanLimbTrackKeys";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { prepareHumanPathKeys } from "../prepared-tracks/prepareHumanPathKeys";
import { prepareCheckHumanReach } from "../reach-placement/prepareCheckHumanReach";
import { prepareHumanReachTrajectoryBlend } from "../reach-placement/prepareHumanReachTrajectoryBlend";
import { prepareHumanBeneath } from "../reference-frames/prepareHumanBeneath";
import type { IKeyedLimb } from "./IKeyedLimb";
import type { IObservedReachFit } from "./IObservedReachFit";
import type { IReachObservation } from "./IReachObservation";
import type { ITrajectory } from "./ITrajectory";
import type { ITrajectoryKey } from "./ITrajectoryKey";
import { goalAtEntry } from "./goalAtEntry";
import { prepareRidden } from "./prepareRidden";

/**
 * A limb keyed along its trajectory: at rest on its entry goal at the
 * trajectory's start, on the trajectory's goal at each of its keys, read on the
 * body beneath at the key's second, and back on its entry goal at its end, each key
 * fitted once (`prepareHumanLimbTrack`). A goal that leaves the hand's turn
 * free keeps the entry's. A goal on a limb's own bone or on one independently
 * moving prop site is held in that frame and carried by the live input.
 */
export function keyedLimb(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    limb: IAutoMovieMotionHumanReach.Limb;
    side: AutoMovieHumanSide;
    trajectory: ITrajectory;
    end: number;
    command: string;
    position?: IHumanLimbTrackKeys["position"];
    entry?: IHumanLimbKey["goal"];
    on?: AutoMovieHumanoidBone;
    movingSite?: IAutoMovieMotionFrameTargetSite;
    observation?: IReachObservation;
    wristAngles?: true;
  },
): IAutoMovieResult<IKeyedLimb, IAutoMovieMotionError, null> {
  const entry: IHumanLimbKey["goal"] =
    props.entry ?? goalAtEntry(context, props.limb, props.side);
  const trajectory: ITrajectory = props.trajectory;
  const keys: ITrajectoryKey[] = [
    { time: trajectory.start, type: "stop" as const },
    ...trajectory.keys,
    ...(trajectory.end === undefined
      ? []
      : [{ time: trajectory.end, type: "stop" as const }]),
  ].filter(
    (key: ITrajectoryKey, i: number, all: ITrajectoryKey[]): boolean =>
      i === 0 || key.time > all[i - 1]!.time,
  );
  const target: IAutoMovieMotionFrameTarget | undefined =
    props.on === undefined
      ? props.movingSite
      : { type: "link", link: props.on };
  const input: IAutoMovieMotionHumanPreparedInput | undefined =
    target === undefined
      ? undefined
      : {
          name: props.side === "left" ? "reach.left.on" : "reach.right.on",
          target,
        };
  const ridden: ReturnType<typeof prepareRidden> | undefined =
    input === undefined ? undefined : prepareRidden(context, input);
  const observedFit: IObservedReachFit | undefined = props.observation?.fit;
  const check: ReturnType<typeof prepareCheckHumanReach> | undefined =
    observedFit === undefined
      ? undefined
      : prepareCheckHumanReach(context.body, props.limb);
  const under: (t: number) => IAutoMovieMotionHumanPosture =
    prepareHumanBeneath(context);
  const assemble: ReturnType<typeof prepareAssembleHumanPosture> =
    prepareAssembleHumanPosture(context.body);
  const { share }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const blend: ReturnType<typeof prepareHumanReachTrajectoryBlend> =
    prepareHumanReachTrajectoryBlend();
  const rise: (ratio: number) => number = trajectory.rise ?? share;
  function goalAt(
    posture: IAutoMovieMotionHumanPosture,
    time: number,
  ): IHumanLimbKey["goal"] {
    if (time === trajectory.start || time === trajectory.end) return entry;
    let goal: IAutoMovieHumanLimbGoal;
    if (time < trajectory.ready)
      goal = blend(
        entry,
        trajectory.read(posture, trajectory.ready),
        rise((time - trajectory.start) / (trajectory.ready - trajectory.start)),
      );
    else if (trajectory.end !== undefined && time > trajectory.relax)
      goal = blend(
        trajectory.read(posture, trajectory.relax),
        entry,
        share((time - trajectory.relax) / (trajectory.end - trajectory.relax)),
      );
    else goal = trajectory.read(posture, time);
    return { ...goal, rotation: goal.rotation ?? entry.rotation };
  }
  function keyAt(key: ITrajectoryKey): IHumanLimbKey {
    const posture: IAutoMovieMotionHumanPosture = under(
      humanOutgoingTrackSecond(key.time, props.end),
    );
    const goal: IHumanLimbKey["goal"] = goalAt(posture, key.time);
    const placed: IHumanLimbKey = {
      ...key,
      goal,
      pose: context.beneath?.length ? assemble(posture).pose : context.entry.pose,
      ...(trajectory.fixedWristKeys?.has(key.time) === true
        ? { fixedWrist: true }
        : {}),
      ...(props.observation === undefined &&
      goal.contact !== undefined &&
      trajectory.contactKeys?.has(key.time) === true
        ? { retainFittedWrist: true }
        : {}),
    };
    if (ridden !== undefined) {
      const frame: IAutoMovieRigidTransform = ridden.frame(posture, key.time);
      return { ...placed, goal: ridden.local(placed.goal, frame), frame };
    }
    // The track keeps its nominal wrist curve for live input following.
    // Fit the swivel and twist of a played stroke key on its displaced goal.
    if (
      observedFit === undefined ||
      check === undefined ||
      key.time <= trajectory.ready ||
      key.time > trajectory.relax ||
      key.time > observedFit.last
    )
      return placed;
    const frame: IAutoMovieRigidTransform | undefined = observedFit.delta(
      posture,
      key.time,
    );
    if (frame === undefined) return placed;
    const point: IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.preparePoint(frame)(placed.goal.point);
    // Leave a site past the arm's reach for settled contact verification.
    return check(posture, point).shortfall > 0 ? placed : { ...placed, frame };
  }
  const timed: IAutoMovieResult<readonly ITrajectoryKey[], IAutoMovieMotionError, readonly ITrajectoryKey[] | null> =
    trajectory.followsPath !== true
      ? { success: true, value: keys }
      : prepareHumanPathKeys(
          (time: number): IAutoMovieRigidTransform => {
            const posture: IAutoMovieMotionHumanPosture = under(time);
            const goal: IHumanLimbKey["goal"] = goalAt(posture, time);
            const local: IHumanLimbKey["goal"] =
              ridden === undefined
                ? goal
                : ridden.local(goal, ridden.frame(posture, time));
            return { position: local.point, rotation: local.rotation };
          },
          // Only a stop key rests; a pass key keeps its speed, and every
          // key's second is placed.
          keys
            .filter((key: ITrajectoryKey): boolean => key.type === "stop")
            .map((key: ITrajectoryKey): number => key.time),
          keys.map((key: ITrajectoryKey): number => key.time),
        );
  if (!timed.success) return { ...timed, value: null };
  const times: readonly ITrajectoryKey[] = timed.value;
  const preparedKeys: IHumanLimbKey[] = [];
  const warnings: IAutoMovieMotionError[] = [...(timed.warnings ?? [])];
  for (const time of times) {
    const prepared: IAutoMovieResult<IHumanLimbKey, IAutoMovieMotionError, null> = readHumanValidation(
      context, (): IHumanLimbKey => keyAt(time), time.time,
    );
    warnings.push(...(prepared.warnings ?? []));
    if (!prepared.success)
      return { ...prepared, ...(warnings.length === 0 ? {} : { warnings }) };
    preparedKeys.push(prepared.value);
  }
  const fitted: ReturnType<typeof prepareHumanLimbTrackResult> = prepareHumanLimbTrackResult({
    start: trajectory.start,
    end: trajectory.end ?? props.end,
    body: context.body,
    limb: props.limb,
    ...(input === undefined ? {} : { input: input.name }),
    keys: preparedKeys,
    ...(props.position === undefined ? {} : { position: props.position }),
    ...(props.wristAngles === undefined ? {} : { wristAngles: props.wristAngles }),
    command: props.command,
    ...(context.work === undefined ? {} : { work: context.work }),
  });
  warnings.push(...(fitted.warnings ?? []));
  const metadata: Pick<IAutoMovieResult<IKeyedLimb, IAutoMovieMotionError, null>, "warnings"> = warnings.length === 0 ? {} : { warnings };
  if (!fitted.success) return { ...fitted, ...metadata };
  const track: IAutoMovieMotionHumanPreparedLimb = fitted.value;
  const observation: IReachObservation | undefined = props.observation;
  if (observation === undefined)
    return { success: true, ...metadata, value: { track, inputs: input === undefined ? [] : [input] } };
  const observed: IAutoMovieMotionHumanPreparedInput = {
    name: props.side === "left" ? "reach.left.observed" : "reach.right.observed",
    target: observation.target,
  };
  return {
    success: true,
    ...metadata,
    value: {
      track: {
        ...track,
        input: observed.name,
        inputFollow: {
        reference: observation.reference,
        weight: prepareHumanCurve({
          type: "scalar",
          keys: [
            { type: "stop", time: trajectory.start, value: 0 },
            { type: "stop", time: trajectory.ready, value: 1 },
            ...(trajectory.relax > trajectory.ready
              ? [{ type: "stop" as const, time: trajectory.relax, value: 1 }]
              : []),
            ...(trajectory.end === undefined
              ? []
              : [{ type: "stop" as const, time: trajectory.end, value: 0 }]),
          ],
        }),
        },
      },
      inputs: [observed],
    },
  };
}
