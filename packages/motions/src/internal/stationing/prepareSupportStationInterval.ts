import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { prepareHumanBodyFitFit } from "../body-fit/prepareHumanBodyFitFit";
import { prepareDisplayHumanPosture } from "../body-kinematics/prepareDisplayHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import type { IPrepareSupportHeldFramesHeld } from "../locomotion/IPrepareSupportHeldFramesHeld";
import type { ISupportInterval } from "../locomotion/ISupportInterval";
import { PREPARE_SUPPORT_HELD_FRAMES_LIMBS } from "../locomotion/PREPARE_SUPPORT_HELD_FRAMES_LIMBS";
import { SUPPORT_NO_SITES } from "../locomotion/SUPPORT_NO_SITES";
import type { IPrepareHumanSampledTrajectoryKnot } from "../posture-curves/IPrepareHumanSampledTrajectoryKnot";
import { joinHumanSampledKnots } from "../posture-curves/joinHumanSampledKnots";
import { HUMAN_SAMPLED_GAP } from "../posture-curves/sampling/HUMAN_SAMPLED_GAP";
import type { IHeldGoal } from "../support-contacts/IHeldGoal";
import type { ISupportContactPlaced } from "../support-contacts/ISupportContactPlaced";
import type { SupportContactPlace } from "../support-contacts/SupportContactPlace";
import { heldLimbs } from "../support-contacts/heldLimbs";
import { observedPoint } from "../support-contacts/observedPoint";
import { prepareCachedHeldFrames } from "../support-contacts/prepareCachedHeldFrames";
import { prepareHeldGoal } from "../support-contacts/prepareHeldGoal";
import { prepareSupportContactForm } from "../support-contacts/prepareSupportContactForm";
import type { ISupportStationIntersection } from "./ISupportStationIntersection";
import type { ISupportStationKey } from "./ISupportStationKey";
import type { ISupportStationMiss } from "./ISupportStationMiss";
import type { ISupportStationOptions } from "./ISupportStationOptions";
import type { ISupportStationSample } from "./ISupportStationSample";
import { SUPPORT_STATION_STEP } from "./SUPPORT_STATION_STEP";
import { SUPPORT_STATION_TOLERANCE } from "./SUPPORT_STATION_TOLERANCE";
import { packSupportStationPose } from "./packSupportStationPose";
import { prepareStationPath } from "./prepareStationPath";
import { prepareStationSweep } from "./prepareStationSweep";

/**
 * Project a stationary support interval onto the points it keeps. Independent
 * limb fits can leave the shared feasible pelvis and shoulder placements.
 * Solve every retained station together and lay the solved poses on the
 * film clock. Bound each fixed contact between keys even when there
 * are no other fixtures to avoid.
 *
 * With a clearance (`ISupportStationOptions.clearance`), an instant whose
 * displayed body passes into itself or a fixture past that clearance is
 * refitted the same way, clear of the fixtures and of the clearance's own
 * pairs too. In this case the held limbs guide a direct joint curve. Bound
 * the travel of its displayed stations and colliders on every segment,
 * refit at interior violations and refuse any remaining unresolved span.
 */
export function prepareSupportStationInterval(
  body: IAutoMovieMotionHumanBody,
  { offset, fixed, clearance }: ISupportStationOptions,
): (
  a: ISupportStationKey,
  b: ISupportStationKey,
  contacts: readonly ISupportContactPlaced[],
  place: SupportContactPlace,
  write: ISupportInterval["write"],
) => IAutoMovieResult<ISupportInterval["write"], IAutoMovieMotionError, null> {
  const form = prepareSupportContactForm(body, false);
  // With a clearance, a refitted instant keeps the fixtures the keys were
  // fitted clear of as well as the body's own pairs and the clearance's.
  const fit = prepareHumanBodyFitFit(
    clearance === undefined ? { body } : { body, pairs: clearance.pairs },
    clearance?.exterior,
  );
  const display = prepareDisplayHumanPosture(body);
  const sweep = prepareStationSweep(body, clearance);
  // Read only once a clearance's interval is refitted.
  let heldFrames: ReturnType<typeof prepareCachedHeldFrames> | undefined;
  const { share } = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const bones: AutoMovieHumanoidBone[] = body.skeleton.bones.map(
    ({ bone }) => bone,
  );
  return (
    a: ISupportStationKey,
    b: ISupportStationKey,
    contacts: readonly ISupportContactPlaced[],
    place: SupportContactPlace,
    write: ISupportInterval["write"],
  ): IAutoMovieResult<ISupportInterval["write"], IAutoMovieMotionError, null> => {
    if (b.time <= a.time || !contacts.some(fixed))
      return { success: true, value: write };
    const forms = contacts.map((contact) => ({
      ...form(contact)(place(contact)),
      fixed: fixed(contact),
    }));
    const stations: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = forms.flatMap(
      ({ target, fixed }) => fixed ? [target] : [],
    );
    const heldBones = preparePoseBones(
      body,
      stations.map(({ bone }) => bone),
    );
    const bearing: RegExp[] = forms.flatMap(({ bearing }) =>
      bearing === undefined ? [] : [bearing],
    );
    const holds: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = forms.map(
      ({ target, fixed }) => {
        if (!fixed) return target;
        const { normal: _normal, rotation: _rotation, ...point } = target;
        return point;
      },
    );
    const locked: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = holds.map(
      (target, i) => forms[i]!.fixed ? { ...target, required: true } : target,
    );
    const span: number = b.time - a.time;
    function nominal(t: number): IAutoMovieMotionHumanPosture {
      if (t === a.time) return a.posture;
      if (t === b.time) return b.posture;
      return write(share((t - a.time) / span), t);
    }
    function miss(pose: IAutoMoviePose): ISupportStationMiss {
      return distanceToStations(heldBones(pose));
    }
    function distanceToStations(
      frames: IAutoMovieResolvedBones,
    ): ISupportStationMiss {
      let worst: ISupportStationMiss | undefined;
      for (const { bone, point, goal } of stations) {
        const frame: IAutoMovieResolvedBone = frames[AutoMovieCoreBoneIndex[bone]]!;
        const actual: IAutoMovieVector3 = point === undefined
          ? frame.worldPosition
          : AutoMovieCoreVector3.add(
              frame.worldPosition,
              AutoMovieCoreQuaternion.rotateVector(frame.worldRotation, point),
            );
        const distance: number = AutoMovieCoreVector3.distance(goal, actual);
        if (worst === undefined || distance > worst.distance)
          worst = { distance, point: actual };
      }
      return worst!;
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
    const observed: ISupportStationSample[] = times.map(
      (time: number): ISupportStationSample => {
        const posture: IAutoMovieMotionHumanPosture = nominal(time);
        const pose: IAutoMoviePose = display(posture);
        const intersection: ISupportStationIntersection | undefined =
          clearance?.intersection(pose, time !== a.time && time !== b.time);
        return {
          time, posture, pose, miss: miss(pose).distance,
          ...(intersection === undefined ? {} : { intersection }),
        };
      },
    );
    // Even when every sample passes, the curve can roll the palm through
    // the fixture between samples. In that case project only the close
    // contacts from the displayed stance and interpolate the fitted joints.
    // Reapplying the original limb goals would undo that projection.
    const retained: boolean = observed.every((
      sample: ISupportStationSample,
    ): boolean =>
      sample.miss <= SUPPORT_STATION_TOLERANCE &&
      (sample.intersection === undefined || sample.intersection.near === true),
    );
    function kept(sample: ISupportStationSample): boolean {
      return sample.miss <= SUPPORT_STATION_TOLERANCE &&
        (sample.intersection === undefined ||
          (!retained &&
          sample.intersection.near === true));
    }
    const unchanged: boolean = observed.every(kept);
    const knots: IPrepareHumanSampledTrajectoryKnot[] = [];
    // The posture each knot was read from, the held limbs' frames at it.
    const postures: IAutoMovieMotionHumanPosture[] = [];
    for (const sample of observed) {
      const { time, posture, pose }: ISupportStationSample = sample;
      if (
        (time === a.time ||
        time === b.time) &&
        sample.intersection !== undefined
      )
        return refuseCrossing(sample.intersection, time)!;
      if (time === a.time || time === b.time || kept(sample)) {
        knots.push({
          time,
          position: packSupportStationPose(bones, posture, pose),
        });
        postures.push(posture);
        continue;
      }
      const preferred: IAutoMovieMotionHumanPosture = { ...posture, limbs: {} };
      const start: IAutoMovieMotionHumanPosture = {
        ...preferred,
        joints: Object.fromEntries(pose.joints.map(
          ({ bone, flexion, abduction, twist }) =>
            [bone, [flexion ?? 0, abduction ?? 0, twist ?? 0] as const],
        )),
      };
      const soft: ReturnType<typeof fit> = fit({
        posture: retained ? start : preferred,
        start,
        targets: holds,
        bearing,
      });
      const result: ReturnType<typeof fit> = soft.residuals.every((
        { point }: IAutoMovieMotionHumanBodyFitTypes.IResidual,
        i: number,
      ): boolean =>
        !forms[i]!.fixed || point <= 1000 * SUPPORT_STATION_TOLERANCE,
      ) ? soft : fit({ posture: retained ? start : preferred, start: soft.posture, targets: locked, bearing });
      const placed: IAutoMoviePose = display(result.posture);
      const { distance: error, point }: ISupportStationMiss = miss(placed);
      if (error > SUPPORT_STATION_TOLERANCE)
        return refuseHumanMotion({
          kind: "reach",
          axis: "stances",
          value: 1000 * error,
          reason: `the retained material points miss by ${(1000 * error).toFixed(1)} mm at ${time.toFixed(3)} s`,
          fix: "bring the stations closer or change the stances between the holds",
        }, offset + time, point);
      const left: ReturnType<typeof refuseCrossing> = refuseCrossing(
        clearance?.intersection(placed),
        time,
      );
      if (left !== undefined) return left;
      knots.push({
        time,
        position: packSupportStationPose(bones, result.posture, placed),
      });
      postures.push(result.posture);
    }
    const read: ReturnType<typeof joinHumanSampledKnots> = joinHumanSampledKnots(
      knots,
    );
    // With a clearance, each held hand and foot between two knots, from where
    // the first holds it to where the second does.
    const spans: readonly (readonly IHeldGoal[])[] = clearance === undefined || retained
      ? []
      : prepareHeldSpans();
    {
      // A hand reaching or leaving a station is not a hanging arm. Apply
      // the free shoulder correction before bounding the displayed motion,
      // keeping the two shared key poses identical across adjacent spans.
      const free = (["left", "right"] as const).filter((side) =>
        ![a, b].some((key) => (key.contacts ?? contacts).some(
          ({ part }) => part === `${side}Hand`,
        )),
      );
      const clear = free.length === 0
        ? undefined
        : prepareHumanArmSwing(body, free);
      const sourceAt = unchanged
        ? nominal
        : (time: number) => projected(0, time);
      function guide(time: number): IAutoMovieMotionHumanPosture {
        const posture = sourceAt(time);
        return clear && time > a.time && time < b.time
          ? clear(posture)
          : posture;
      }
      const points = spans.length === 0 && !clear
        ? knots
        : knots.map(({ time }, index) => {
            if (spans.length === 0) {
              const original = postures[index]!;
              if (time === a.time || time === b.time) return knots[index]!;
              const posture = clear!(original);
              if (posture === original) return knots[index]!;
              return {
                time,
                position: packSupportStationPose(
                  bones,
                  posture,
                  display(posture),
                ),
              };
            }
            const posture = guide(time);
            return {
              time,
              position: packSupportStationPose(bones, posture, display(posture)),
            };
          });
      const path = prepareStationPath(
        bones, points, stations, sweep, (frames) => distanceToStations(frames).distance,
        (posture) => {
          const pose = display(posture);
          return miss(pose).distance > SUPPORT_STATION_TOLERANCE ||
            clearance?.intersection(pose) !== undefined;
        },
        (time, current) => {
          const source = guide(time);
          const pose = display(source);
          if (
            miss(pose).distance <= SUPPORT_STATION_TOLERANCE && !clearance?.intersection(pose)
          )
            return { time, position: packSupportStationPose(bones, source, pose) };
          const result = fit({ posture: current, start: current, targets: locked, bearing });
          const placed = display(result.posture);
          if (
            miss(placed).distance > SUPPORT_STATION_TOLERANCE || clearance?.intersection(placed)
          )
            return undefined;
          return { time, position: packSupportStationPose(bones, result.posture, placed) };
        },
      );
      if (typeof path === "number")
        return refuseHumanMotion({
          kind: "reach", axis: "stances", value: path,
          reason: `the held stations or surfaces cannot be certified at ${path.toFixed(6)} s`,
          fix: "change the stances between the holds",
        }, offset + path);
      const writePath = (
        w: number,
        time: number,
      ): IAutoMovieMotionHumanPosture =>
        time === a.time || time === b.time ? nominal(time) : path(w, time);
      return {
        success: true,
        value: Object.assign(writePath, { swept: true as const }),
      };
    }

    function refuseCrossing(
      found: ISupportStationIntersection | undefined,
      time: number,
    ): ReturnType<typeof refuseHumanMotion> | undefined {
      return found === undefined
        ? undefined
        : refuseHumanMotion({
            kind: "reach",
            axis: "stances",
            value: 1000 * found.depth,
            reason: `${found.a} passes into ${found.b} by ${(1000 * found.depth).toFixed(1)} mm at ${time.toFixed(3)} s between the holds`,
            fix: "change the stances between the holds",
          }, offset + time);
    }

    function prepareHeldSpans(): IHeldGoal[][] {
      const framesOf: ReturnType<typeof prepareCachedHeldFrames> =
        heldFrames ??= prepareCachedHeldFrames(body);
      const held: IPrepareSupportHeldFramesHeld[] = heldLimbs(
        contacts.filter((contact: ISupportContactPlaced): boolean => fixed(contact)),
      ).map((contact: ISupportContactPlaced): IPrepareSupportHeldFramesHeld => ({
        limb: PREPARE_SUPPORT_HELD_FRAMES_LIMBS[contact.limb]!,
        contact,
        at: observedPoint(place, contact),
      }));
      return postures.slice(1).map(
        (after: IAutoMovieMotionHumanPosture, k: number): IHeldGoal[] =>
          framesOf(postures[k]!, after, held).map(
            (frame): IHeldGoal => ({
              written: frame.limb.written,
              goal: prepareHeldGoal(frame, undefined),
            }),
          ),
      );
    }

    function projected(_w: number, t: number): IAutoMovieMotionHumanPosture {
      if (t === a.time || t === b.time) return nominal(t);
      const values: number[] = read(t);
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
        limbs: spans.length === 0 ? {} : heldAt(t),
      };
    }

    function heldAt(t: number): IAutoMovieMotionHumanPosture["limbs"] {
      // The knot span holding t: the last knot at or before it.
      let lo: number = 0;
      let hi: number = spans.length - 1;
      while (lo < hi) {
        const mid: number = (lo + hi + 1) >> 1;
        if (knots[mid]!.time <= t) lo = mid;
        else hi = mid - 1;
      }
      const from: number = knots[lo]!.time;
      const ratio: number = Math.min(
        1,
        Math.max(0, (t - from) / (knots[lo + 1]!.time - from)),
      );
      return spans[lo]!.reduce(
        (
          all: IAutoMovieMotionHumanPosture["limbs"],
          { written, goal }: IHeldGoal,
        ): IAutoMovieMotionHumanPosture["limbs"] =>
          written(all, goal(ratio, SUPPORT_NO_SITES)),
        {},
      );
    }
  };
}
