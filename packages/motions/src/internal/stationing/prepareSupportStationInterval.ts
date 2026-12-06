import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import type { ISupportContactPlaced } from "../support-contacts/ISupportContactPlaced";
import type { ISupportInterval } from "../locomotion/ISupportInterval";
import type { SupportContactPlace } from "../support-contacts/SupportContactPlace";
import { prepareSupportContactForm } from "../support-contacts/prepareSupportContactForm";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_SAMPLED_GAP } from "../posture-curves/sampling/HUMAN_SAMPLED_GAP";
import { joinHumanSampledKnots } from "../posture-curves/joinHumanSampledKnots";
import { prepareDisplayHumanPosture } from "../body-kinematics/prepareDisplayHumanPosture";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IHumanPostureCorrection } from "./IHumanPostureCorrection";
import type { ISupportStationKey } from "./ISupportStationKey";
import { SUPPORT_STATION_STEP } from "./SUPPORT_STATION_STEP";
import { SUPPORT_STATION_TOLERANCE } from "./SUPPORT_STATION_TOLERANCE";
import { packSupportStationPose } from "./packSupportStationPose";
import { seedHumanPostureCorrection } from "./seedHumanPostureCorrection";

/**
 * Project a stationary support interval onto the points it keeps. Independent
 * limb fits can leave the shared feasible pelvis and shoulder placements.
 * Solve every retained station together and lay the solved poses on the
 * film clock. An interval that already holds its stations keeps its ordinary
 * playback, and an adjusted interval reads its prepared joint trajectory.
 *
 * One interval binds one set of contacts to one set of material points, so a
 * missed knot first carries the previous knot's accepted correction onto its
 * own nominal pose and keeps that seed when it already holds every station;
 * the soft and required-target fits remain the fallback. A knot that holds its
 * stations unadjusted clears the carried correction.
 */
export function prepareSupportStationInterval(
  body: IAutoMovieMotionHumanBody,
  { offset, fixed }: {
    offset: number;
    fixed: (contact: ISupportContactPlaced) => boolean;
  },
): (
  a: ISupportStationKey,
  b: ISupportStationKey,
  contacts: readonly ISupportContactPlaced[],
  place: SupportContactPlace,
  write: ISupportInterval["write"],
) => ISupportInterval["write"] {
  const form = prepareSupportContactForm(body, false);
  const fit = prepareHumanBodyFitFit({ body });
  const display = prepareDisplayHumanPosture(body);
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const bones: AutoMovieHumanoidBone[] = body.skeleton.bones.map(
    ({ bone }) => bone,
  );
  return (a, b, contacts, place, write) => {
    if (b.time <= a.time || !contacts.some(fixed)) return write;
    const forms = contacts.map((contact) => ({
      ...form(contact)(place(contact)),
      fixed: fixed(contact),
    }));
    const stations: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = forms.flatMap(({ target, fixed }) =>
      fixed ? [target] : [],
    );
    const heldBones = preparePoseBones(
      body,
      stations.map(({ bone }) => bone),
    );
    const bearing: RegExp[] = forms.flatMap(({ bearing }) =>
      bearing === undefined ? [] : [bearing],
    );
    const holds: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = forms.map(({ target, fixed }) => {
      if (!fixed) return target;
      const { normal: _normal, rotation: _rotation, ...point } = target;
      return point;
    });
    const locked: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = holds.map((target, i) =>
      forms[i]!.fixed ? { ...target, required: true } : target,
    );
    const span: number = b.time - a.time;
    function nominal(t: number): IAutoMovieMotionHumanPosture {
      if (t === a.time) return a.posture;
      if (t === b.time) return b.posture;
      return write(share((t - a.time) / span), t);
    }
    function miss(pose: IAutoMoviePose): number {
      const frames = heldBones(pose);
      return Math.max(...stations.map(({ bone, point, goal }) => {
        const frame = frames[AutoMovieEngineBoneIndex[bone]]!;
        return AutoMovieEngineVector3.distance(goal, point === undefined
          ? frame.worldPosition
          : AutoMovieEngineVector3.add(
              frame.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(frame.worldRotation, point),
            ),
        );
      }));
    }
    const first: number = Math.ceil((offset + a.time) / SUPPORT_STATION_STEP);
    const last: number = Math.floor((offset + b.time) / SUPPORT_STATION_STEP);
    const grid: number[] = Array.from({ length: Math.max(0, last - first + 1) },
      (_, i) => (first + i) * SUPPORT_STATION_STEP - offset,
    ).filter((time) => time - a.time > HUMAN_SAMPLED_GAP &&
      b.time - time > HUMAN_SAMPLED_GAP,
    );
    const times: number[] = [
      a.time,
      ...(grid.length === 0 ? [(a.time + b.time) / 2] : grid),
      b.time,
    ];
    const observed = times.map((time) => {
      const posture = nominal(time);
      const pose = display(posture);
      return { time, posture, pose, miss: miss(pose) };
    });
    if (observed.every(({ miss }) => miss <= SUPPORT_STATION_TOLERANCE))
      return write;
    let carried: IHumanPostureCorrection | undefined;
    const read = joinHumanSampledKnots(observed.map((sample) => {
      const { time, posture, pose } = sample;
      if (time === a.time || time === b.time || sample.miss <= SUPPORT_STATION_TOLERANCE) {
        carried = undefined;
        return { time, position: packSupportStationPose(bones, posture, pose) };
      }
      const preferred = { ...posture, limbs: {} };
      const start: IAutoMovieMotionHumanPosture = {
        ...preferred,
        joints: Object.fromEntries(pose.joints.map(
          ({ bone, flexion, abduction, twist }) =>
            [bone, [flexion ?? 0, abduction ?? 0, twist ?? 0] as const],
        )),
      };
      if (carried !== undefined) {
        const seeded: IAutoMovieMotionHumanPosture =
          seedHumanPostureCorrection(start, carried);
        const held: IAutoMoviePose = display(seeded);
        if (miss(held) <= SUPPORT_STATION_TOLERANCE) {
          carried = { from: start, to: seeded };
          return { time, position: packSupportStationPose(bones, seeded, held) };
        }
      }
      const soft = fit({ posture: preferred, start, targets: holds, bearing });
      const result = soft.residuals.every(({ point }, i) =>
        !forms[i]!.fixed || point <= 1000 * SUPPORT_STATION_TOLERANCE,
      ) ? soft : fit({ posture: preferred, start: soft.posture, targets: locked, bearing });
      const placed = display(result.posture);
      const error: number = miss(placed);
      if (error > SUPPORT_STATION_TOLERANCE)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "stances",
          value: 1000 * error,
          reason: `the retained material points miss by ${(1000 * error).toFixed(1)} mm at ${time.toFixed(3)} s`,
          fix: "bring the stations closer or change the stances between the holds",
        });
      carried = { from: start, to: result.posture };
      return { time, position: packSupportStationPose(bones, result.posture, placed) };
    }));
    return (_w, t) => {
      if (t === a.time || t === b.time) return nominal(t);
      const values = read(t);
      const joints: IAutoMovieMotionHumanPosture["joints"] = {};
      for (const [index, bone] of bones.entries()) {
        const at: number = 6 + 3 * index;
        joints[bone] = [values[at]!, values[at + 1]!, values[at + 2]!];
      }
      return {
        root: { x: values[0]!, y: values[1]!, z: values[2]! },
        yaw: values[3]!,
        pitch: values[4]!,
        roll: values[5]!,
        joints,
        limbs: {},
      };
    };
  };
}

