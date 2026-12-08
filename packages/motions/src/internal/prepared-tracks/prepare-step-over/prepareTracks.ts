import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanPosture } from "../../../posture/AutoMovieMotionHumanPosture";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import type { IPrepared as IStepOverPrepared } from "../../body-kinematics/step-over/IPrepared";
import type { ITrackSource as IStepOverTrackSource } from "../../body-kinematics/step-over/ITrackSource";
import { SIDES as PREPARE_STEP_OVER_SIDES } from "../../reference-frames/SIDES";
import type { IHumanLimbKey } from "../IHumanLimbKey";
import { placeHumanKeys } from "../placeHumanKeys";
import { prepareHumanJointTrack } from "../prepareHumanJointTrack";
import { prepareHumanLimbTrack } from "../prepareHumanLimbTrack";
import { prepareHumanRootTrack } from "../prepareHumanRootTrack";
import type { ICachedPosture as IPrepareStepOverCachedPosture } from "./ICachedPosture";
import type { IFitError as IPrepareStepOverFitError } from "./IFitError";
import type { IKey as IPrepareStepOverKey } from "./IKey";
import type { ITrackFit as IPrepareStepOverTrackFit } from "./ITrackFit";
import { JOINTS as PREPARE_STEP_OVER_JOINTS } from "./JOINTS";
import { angles as prepareStepOverAngles } from "./angles";
import { goal as prepareStepOverGoal } from "./goal";
import { keyPostures as prepareStepOverKeyPostures } from "./keyPostures";
import { positionError as prepareStepOverPositionError } from "./positionError";
import { prepareFootRead } from "./prepareFootRead";
import { prepareVector as prepareStepOverPrepareVector } from "./prepareVector";
import { rotationKeys as prepareStepOverRotationKeys } from "./rotationKeys";
import { vectorKeys as prepareStepOverVectorKeys } from "./vectorKeys";

/**
 * Fit the legacy clearance corrections before playback. The fitted curves
 * are checked in world ankle position and attitude and in the rig origin and
 * toe angles, with event and contact knots fixed (AutoKnots, see placeHumanKeys).
 */
export function prepareTracks(
  context: IAutoMovieMotionHumanActionContext,
  plan: IStepOverPrepared,
  required: readonly number[],
): IAutoMovieMotionHumanPreparedTrack[] {
  // A clearance retry changes only part of the lead swing. Reuse every
  // pose at a second whose prepared height and toe curve have not changed.
  const source: IStepOverTrackSource = plan.prepareTrackSource();
  const postures: Map<number, IPrepareStepOverCachedPosture> = new Map();
  function read(time: number): IAutoMovieMotionHumanPosture {
    const revision: number = source.revision(time);
    const previous: IPrepareStepOverCachedPosture | undefined = postures.get(
      time,
    );
    if (previous !== undefined && previous.revision === revision)
      return previous.posture;
    const posture: IAutoMovieMotionHumanPosture = source.read(time);
    postures.set(time, { revision, posture });
    return posture;
  }
  let lastFit: IPrepareStepOverTrackFit | undefined;
  let latest: ((t: number, terms?: IPrepareStepOverFitError[]) => number) | undefined;
  let times: number[];
  let anchors: readonly number[] = [...new Set(required)];
  for (;;) {
    try {
      times = placeHumanKeys({
        times: anchors,
        error: (times: readonly number[]) => {
          anchors = times;
          const keys: readonly IPrepareStepOverKey[] = prepareStepOverKeyPostures(read, times);
          const previous: IPrepareStepOverTrackFit | undefined = lastFit;
          const reusable: IPrepareStepOverTrackFit | undefined =
            previous !== undefined &&
            previous.times.length === times.length &&
            times.every((time, i) => time === previous.times[i])
              ? previous
              : undefined;
          // On the same grid, a lead correction cannot change the pelvis or
          // the opposite foot. Their prepared readers already fit these keys.
          const root: (t: number) => IAutoMovieVector3 =
            reusable?.root ?? prepareStepOverPrepareVector(keys, (posture) => posture.root);
          const left: ReturnType<typeof prepareFootRead> =
            reusable !== undefined && source.lead !== "left"
              ? reusable.left
              : prepareFootRead(keys, "left");
          const right: ReturnType<typeof prepareFootRead> =
            reusable !== undefined && source.lead !== "right"
              ? reusable.right
              : prepareFootRead(keys, "right");
          lastFit = { times: [...times], root, left, right };
          latest = (t, terms): number => {
            const posture: IAutoMovieMotionHumanPosture = read(t);
            const pelvis: number = prepareStepOverPositionError(root(t), posture.root);
            terms?.push({ part: "pelvis position", ratio: pelvis });
            return Math.max(pelvis, left(t, posture, terms), right(t, posture, terms));
          };
          return latest;
        },
      });
      break;
    } catch (error) {
      if (source.refine(error)) continue;
      if (
        !(error instanceof AutoMovieMotionHumanRefusal) ||
        error.kind !== "parameter" ||
        error.axis !== "to" ||
        typeof error.value !== "number" ||
        latest === undefined
      )
        throw error;
      const terms: IPrepareStepOverFitError[] = [];
      latest(error.value, terms);
      const worst: IPrepareStepOverFitError = terms.reduce(
        (a, b) => (b.ratio > a.ratio ? b : a),
      );
      const toeTimes: readonly number[] | undefined = worst.toeSide === undefined
        ? undefined
        : source.stabilizeToes(worst.toeSide);
      if (toeTimes !== undefined) {
        anchors = [...new Set([...required, ...toeTimes])].sort((a, b) => a - b);
        continue;
      }
      throw new AutoMovieMotionHumanRefusal({
        ...error,
        reason: `${error.reason} (${worst.part} at ${error.value.toFixed(6)} s${worst.detail ?? ""})`,
      });
    }
  }
  const keys: readonly IPrepareStepOverKey[] = prepareStepOverKeyPostures(
    read,
    times,
  );
  const window: { start: number; end: number } = { start: 0, end: plan.end };
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(
      context.body,
      context.entry.pose,
    );
  const poses: readonly IAutoMoviePose[] = keys.map(
    ({ posture }): IAutoMoviePose => display({ ...posture, limbs: {} }),
  );
  return [
    prepareHumanRootTrack({
      ...window,
      position: prepareStepOverVectorKeys(keys, (posture) => posture.root),
      rotation: prepareStepOverRotationKeys(keys, humanPostureHeading),
    }),
    ...PREPARE_STEP_OVER_JOINTS.map((bone) => prepareHumanJointTrack({
      ...window, bone, blend: "replace",
      angles: prepareStepOverVectorKeys(keys, (posture) => prepareStepOverAngles(posture, bone)),
    })),
    ...PREPARE_STEP_OVER_SIDES.map((side) => prepareHumanLimbTrack({
      ...window,
      body: context.body,
      limb: `${side}Leg`,
      command: "AutoMovieMotionHumanStep.over",
      ...(context.work === undefined ? {} : { work: context.work }),
      keys: keys.map(({ type, time, posture }, index): IHumanLimbKey => ({
        type, time, goal: prepareStepOverGoal(posture, side), pose: poses[index]!,
      })),
    })),
  ];
}
