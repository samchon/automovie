import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanDefaults } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanDefaults";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../../reference-frames/prepareHumanBeneathObservation";
import type { IShareReachKey } from "./IShareReachKey";
import type { IShareRecourse } from "./IShareRecourse";
import { nearestShareWrist } from "./nearestShareWrist";
import { prepareShareLean } from "./prepareShareLean";
import { prepareShareReach } from "./prepareShareReach";
import { prepareSharedShaft } from "./prepareSharedShaft";

/** Adjust one common base, then admit every grip against the adjusted body. */
export function prepareShareRecourse({
  context, props, setup, bindings, hands, prepareKeys, initial,
}: IShareRecourse): IAutoMovieResult<readonly IAutoMovieMotionHumanPreparedPart[], IAutoMovieMotionError, null> {
  const defaults: IAutoMovieMotionHumanDefault.IValued | undefined =
    props.recourse === undefined
      ? AutoMovieMotionHumanDefaults.value(context, { key: "reach.recourse" })
      : undefined;
  const ladder: readonly IAutoMovieMotionHumanDefault.Recourse[] =
    props.recourse ?? (Array.isArray(defaults?.value)
      ? defaults.value as readonly IAutoMovieMotionHumanDefault.Recourse[] : []);
  if (ladder.length === 0) return initial;
  const shoulders: ReturnType<typeof preparePoseBones> = preparePoseBones(
    context.body,
    ["leftUpperArm", "rightUpperArm"],
  );
  const keys: readonly IShareReachKey[] = setup.local.flatMap(
    (holder: typeof setup.local[number], index: number): IShareReachKey[] => {
      const times: readonly number[] = holder.times;
      const { site, side } = holder;
      const axis: IAutoMovieVector3 | undefined =
        props.approach === "together" && !holder.startsHeld &&
        holder.freedom === undefined && site.symmetry === "round" &&
        (site.grip ?? "power") === "power"
          ? AutoMovieCoreQuaternion.rotateVector(site.frame.rotation, { x: 1, y: 0, z: 0 })
          : undefined;
      function target(time: number): IAutoMovieRigidTransform {
        const { frame, pose } = setup.at(time);
        const { wrist, contact } = bindings[index]!;
        const placed: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose(frame)(wrist);
        return axis === undefined ? placed : nearestShareWrist(
          placed, contact, AutoMovieCoreQuaternion.rotateVector(frame.rotation, axis),
          shoulders(pose)[AutoMovieCoreBoneIndex[`${side}UpperArm`]]!.worldPosition,
        );
      }
      return times.map((time: number, i: number): IShareReachKey => ({
        side: holder.side,
        time,
        before: times[i - 1] ?? 0,
        after: times[i + 1] ?? props.phases.end,
        goal: {
          effector: { type: "hand", side: holder.side, surface: "wrist" },
          target: {
            type: "world",
            transform: target(time),
          },
          align: "frame",
          track: "frozen",
        },
      }));
    },
  );
  // Which hand reports first depends on inspection order. A lower grip
  // can determine the squat even when the upper one reports first.
  const needs = new Map<AutoMovieHumanSide, IShareReachKey[]>();
  for (const key of keys) {
    if (!needs.has(key.side)) needs.set(key.side, []);
    needs.get(key.side)!.push(key);
  }
  for (const rung of ladder) {
    if (rung === "lean") {
      const result: ReturnType<typeof admit> = admit(
        prepareShareLean(context, keys),
      );
      if (result !== undefined) return result;
      continue;
    }
    for (const [side, goals] of needs) {
      const prepared: ReturnType<typeof prepareShareReach> = prepareShareReach(
        context,
        props.phases.end,
        goals,
        side,
        rung,
      );
      const result: ReturnType<typeof admit> = admit(prepared);
      if (result !== undefined) return result;
      if (needs.size < 2 || !ladder.includes("lean") || !prepared.success ||
          prepared.value.tracks.length === 0) continue;
      const leaned: ReturnType<typeof prepareShareLean> = prepareShareLean(
        AutoMovieMotionHumanAuthoring.over(context, [prepared.value]),
        keys,
      );
      const combined: ReturnType<typeof admit> = admit(
        withContactWarnings(leaned, prepared),
        [prepared.value],
      );
      if (combined !== undefined) return combined;
    }
  }
  if (
    props.approach === "together" &&
    ladder.includes("lower") &&
    ladder.includes("lean")
  ) {
    const shared: ReturnType<typeof hands> | undefined = prepareSharedShaft({
      context,
      props,
      setup,
      bindings,
      hands,
      prepareKeys,
      initial,
    });
    if (shared !== undefined)
      return defaults === undefined || !shared.success ? shared : {
        ...shared,
        value: [...shared.value, prepareHumanPart({ defaults: [defaults.use] })],
      };
  }
  return initial;

  function admit(
    prepared: ReturnType<typeof prepareShareReach>,
    beneath: readonly IAutoMovieMotionHumanPreparedPart[] = [],
  ): ReturnType<typeof hands> | undefined {
    if (!prepared.success)
      return prepared.errors.every(({ kind }) => kind === "reach") ? undefined : prepared;
    if (prepared.value.tracks.length === 0) return undefined;
    const parts: IAutoMovieMotionHumanPreparedPart[] = [
      ...beneath,
      prepared.value,
    ];
    const adjusted: ReturnType<typeof prepareHumanBeneathObservation> =
      prepareHumanBeneathObservation(
        AutoMovieMotionHumanAuthoring.over(context, parts),
        props.phases.end,
      );
    const poses: ReturnType<typeof prepareKeys> = prepareKeys(adjusted);
    if (!poses.success) return withContactWarnings(poses, prepared);
    const alternative: ReturnType<typeof hands> = hands(poses.value, bindings);
    const warnings: readonly IAutoMovieMotionError[] = [
      ...(prepared.warnings ?? []),
      ...(poses.warnings ?? []),
      ...(alternative.warnings ?? []),
    ];
    const metadata: Pick<typeof alternative, "warnings"> = warnings.length === 0
      ? {}
      : { warnings };
    if (!alternative.success) {
      if (alternative.errors.every(({ kind }) => kind === "reach"))
        return undefined;
      return { ...alternative, ...metadata };
    }
    const value: readonly IAutoMovieMotionHumanPreparedPart[] = [
      ...parts,
      ...alternative.value,
      ...(defaults === undefined ? [] : [prepareHumanPart({ defaults: [defaults.use] })]),
    ];
    return { ...alternative, value, ...metadata };
  }
}
