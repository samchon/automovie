import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import type { ISupportContactPlaced } from "../../compose/locomotion/ISupportContactPlaced";
import type { ISupportInterval } from "../../compose/locomotion/ISupportInterval";
import type { SupportContactPlace } from "../../compose/locomotion/SupportContactPlace";
import { prepareSupportContactForm } from "../../compose/locomotion/prepareSupportContactForm";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_SAMPLED_GAP } from "../../posture/internal/HUMAN_SAMPLED_GAP";
import { joinHumanSampledKnots } from "../../posture/internal/joinHumanSampledKnots";
import { prepareDisplayHumanPosture } from "../../posture/internal/prepareDisplayHumanPosture";
import { prepareHumanBodyFitFit } from "../../posture/internal/prepareHumanBodyFitFit";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * Project a stationary support interval onto the points it keeps. Independent
 * limb fits can leave the shared feasible pelvis and shoulder placements.
 * Solve every retained station together and lay the solved poses on the
 * film clock. An interval that already holds its stations keeps its ordinary
 * playback, and an adjusted interval reads its prepared joint trajectory.
 */
export function prepareSupportStationInterval(
  body: IAutoMovieMotionHumanBody,
  { offset, fixed }: {
    offset: number;
    fixed: (contact: ISupportContactPlaced) => boolean;
  },
): (
  a: IKey,
  b: IKey,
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
    const stations: readonly Target[] = forms.flatMap(({ target, fixed }) =>
      fixed ? [target] : [],
    );
    const heldBones = preparePoseBones(
      body,
      stations.map(({ bone }) => bone),
    );
    const bearing: RegExp[] = forms.flatMap(({ bearing }) =>
      bearing === undefined ? [] : [bearing],
    );
    const holds: Target[] = forms.map(({ target, fixed }) => {
      if (!fixed) return target;
      const { normal: _normal, rotation: _rotation, ...point } = target;
      return point;
    });
    const locked: Target[] = holds.map((target, i) =>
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
    const first: number = Math.ceil((offset + a.time) / STEP);
    const last: number = Math.floor((offset + b.time) / STEP);
    const grid: number[] = Array.from({ length: Math.max(0, last - first + 1) },
      (_, i) => (first + i) * STEP - offset,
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
    if (observed.every(({ miss }) => miss <= STATION)) return write;
    const read = joinHumanSampledKnots(observed.map((sample) => {
      const { time, posture, pose } = sample;
      if (time === a.time || time === b.time || sample.miss <= STATION)
        return { time, position: packed(bones, posture, pose) };
      const preferred = { ...posture, limbs: {} };
      const start: IAutoMovieMotionHumanPosture = {
        ...preferred,
        joints: Object.fromEntries(pose.joints.map(
          ({ bone, flexion, abduction, twist }) =>
            [bone, [flexion ?? 0, abduction ?? 0, twist ?? 0] as const],
        )),
      };
      const soft = fit({ posture: preferred, start, targets: holds, bearing });
      const result = soft.residuals.every(({ point }, i) =>
        !forms[i]!.fixed || point <= 1000 * STATION,
      ) ? soft : fit({ posture: preferred, start: soft.posture, targets: locked, bearing });
      const placed = display(result.posture);
      const error: number = miss(placed);
      if (error > STATION)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "stances",
          value: 1000 * error,
          reason: `the retained material points miss by ${(1000 * error).toFixed(1)} mm at ${time.toFixed(3)} s`,
          fix: "bring the stations closer or change the stances between the holds",
        });
      return { time, position: packed(bones, result.posture, placed) };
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

/* A resolved limb can append its fitted joints in a different record order. */
function packed(
  bones: readonly AutoMovieHumanoidBone[],
  posture: IAutoMovieMotionHumanPosture,
  pose: IAutoMoviePose,
): number[] {
  const byBone: Map<AutoMovieHumanoidBone, IAutoMovieJointPose> =
    new Map(pose.joints.map((joint) => [joint.bone, joint]));
  return [
    posture.root.x, posture.root.y, posture.root.z,
    posture.yaw, posture.pitch, posture.roll,
    ...bones.flatMap((bone) => {
      const joint = byBone.get(bone);
      return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
    }),
  ];
}

interface IKey {
  time: number;
  posture: IAutoMovieMotionHumanPosture;
}

type Target = IAutoMovieMotionHumanBodyFitTypes.ITarget;

const STEP: number = HUMAN_ARM_TRAJECTORY_STEP / 2;
const STATION: number = AutoMovieEngineFilmTolerance.SITE / 2;
