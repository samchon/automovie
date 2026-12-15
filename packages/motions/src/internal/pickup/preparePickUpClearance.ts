import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { preparePickUpChecks } from "./preparePickUpChecks";
import { repairPickUpLimb } from "./repairPickUpLimb";
import { verifyPickUpRepair } from "./verifyPickUpRepair";

/** Use the same probe pairs and action instants before and after composition. */
export function preparePickUpClearance(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  closed: number,
  off: number,
  lifted: number,
  end: number,
) {
  const { body, subject, offset, entry: { posture } } = context;
  const tangle: ReturnType<typeof prepareArm> = prepareArm(
    body, side, undefined, AutoMovieCoreFilmTolerance.SELF,
  );
  const times: number[] = [...new Set([
    closed / 4, closed / 2, 3 * closed / 4, closed, off, lifted, end,
  ])].sort((a: number, b: number): number => a - b);
  function positive(degrees: number): boolean {
    return degrees > 0;
  }
  function collision(bones: IAutoMovieResolvedBones, time: number, film: number, phase: number): IHit | undefined {
    let hit: IHit | undefined;
    const degrees: number = tangle(bones, undefined, positive, (probe, solid, base, excess): void => {
      const stage: string = phase < closed ? "approach" : phase === closed ? "closure"
        : phase < off ? "load" : phase <= lifted ? "lift" : "carry";
      const mine: boolean = body.tangle.parts.some((part, i): boolean =>
        part.bone === probe && body.tangle.arms[side][i] === true);
      hit = {
        segment: mine ? probe : solid,
        obstacle: mine ? solid : probe,
        detail: `${stage} at ${time} s (film ${film} s), ${probe} into ${solid}, ${1000 * base} mm reference, ${1000 * excess} mm past skin allowance`,
        degrees: 0,
      };
    });
    if (hit !== undefined) hit.degrees = degrees;
    return hit;
  }
  function finding(hit: IHit, film: number): IAutoMovieMotionError {
    return toHumanMotionError({
      performer: subject,
      kind: "reach",
      axis: "arm",
      value: hit.degrees,
      reason: `the ${side} arm crosses the body during the pickup ${hit.detail}`,
      fix: "move the prop clear of the body or use the other hand",
    }, film);
  }
  function displayed(instants: readonly number[]): NonNullable<IAutoMovieMotionHumanPreparedPosture["verifyDisplayed"]> {
    return (prepareBones, interval): readonly IAutoMovieMotionError[] | undefined => {
      const read: ReturnType<typeof prepareBones> = prepareBones();
      for (const time of instants) {
        const film: number = offset + time;
        if (film < interval.start) continue;
        // A cut may end the reach between two checks. The exact cut belongs
        // to the next action, so read the last instant of this one only.
        const at: number = humanOutgoingTrackSecond(Math.min(film, interval.end), interval.end);
        if (at < interval.start) continue;
        const hit: IHit | undefined = collision(read(at), at - offset, at, film > interval.end ? at - offset : time);
        if (hit !== undefined) return [finding(hit, at)];
        if (film >= interval.end) break;
      }
      return undefined;
    };
  }
  function admit(
    base: IAutoMovieMotionHumanPreparedPart,
    original: IAutoMovieMotionHumanPreparedPart,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(body);
    const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
    function reader(part: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof prepareHumanBeneathObservation> {
      return prepareHumanBeneathObservation(
        AutoMovieMotionHumanAuthoring.over(context, [base, part]), end,
      );
    }
    let part: IAutoMovieMotionHumanPreparedPart = original;
    const baseline: ReturnType<typeof reader> = reader(original);
    let sample: ReturnType<typeof reader> = baseline;
    const checks: ReturnType<typeof preparePickUpChecks> = preparePickUpChecks(times);
    const effector: AutoMovieHumanoidBone = side === "left" ? "leftHand" : "rightHand";
    const hand: number = AutoMovieCoreBoneIndex[effector];
    let resolveHand: ReturnType<typeof preparePoseBones> | undefined;
    const inspected: Map<number, IAutoMovieResolvedBone> = new Map();
    const reference: Map<number, IAutoMovieResolvedBone> = new Map();
    for (let check = checks.next(); check !== undefined; check = checks.next()) {
      const { time, start, end: until, tried } = check;
      const at: number = humanOutgoingTrackSecond(time, end);
      const observed: ReturnType<typeof sample> = sample(at);
      if (!observed.success) return observed;
      const bones: IAutoMovieResolvedBones = resolve(assemble(observed.value).pose);
      inspected.set(time, bones[hand]!);
      if (time >= closed && sample === baseline) reference.set(time, bones[hand]!);
      const hit: IHit | undefined = collision(bones, at, offset + at, time);
      if (hit === undefined) continue;
      const track: IAutoMovieMotionHumanPreparedLimb | undefined = part.tracks.find(
        (item: IAutoMovieMotionHumanPreparedTrack): item is IAutoMovieMotionHumanPreparedLimb =>
          item.type === "limb" && item.limb === `${side}Arm` && item.start <= at && at < item.end,
      );
      const changed: IAutoMovieMotionHumanPreparedLimb | undefined =
        track === undefined || tried ? undefined : repairPickUpLimb(
          context, side, track, observed.value, bones, hit.obstacle, hit.segment,
          start, time, until, closed,
          tangle,
        );
      if (changed === undefined)
        return { success: false, value: null, errors: [finding(hit, offset + at)] };
      checks.changed(start, time, until, changed);
      part = { ...part, tracks: part.tracks.map((item) => item === track ? changed : item) };
      // The re-keyed curve must pass the ordinary reader with the original
      // finger closure, torso, supports, other hand and custody claims.
      sample = reader(part);
    }
    const errors: readonly IAutoMovieMotionError[] | undefined = verifyPickUpRepair(
      checks.probes, closed, end, subject, side, offset,
      (time, at, prior) => {
        const existing: IAutoMovieResolvedBone | undefined =
          (prior ? reference : inspected).get(time);
        if (existing !== undefined) return { success: true, value: existing };
        const observed: ReturnType<typeof sample> = (prior ? baseline : sample)(at);
        if (!observed.success) return observed;
        const frames: ReturnType<typeof preparePoseBones> = prior
          ? (resolveHand ??= preparePoseBones(body, [effector])) : resolve;
        const bones: IAutoMovieResolvedBones = frames(assemble(observed.value).pose);
        const hit: IHit | undefined = prior ? undefined : collision(bones, at, offset + at, time);
        if (hit !== undefined)
          return { success: false, value: null, errors: [finding(hit, offset + at)] };
        return { success: true, value: bones[hand]! };
      },
    );
    if (errors !== undefined) return { success: false, value: null, errors };
    const verified: number[] = checks.probes.size === 0 ? checks.times
      : [...new Set([...checks.times, ...checks.probes])].sort((a: number, b: number): number => a - b);
    return {
      success: true,
      value: {
        ...part,
        tracks: [...part.tracks, {
          type: "posture", name: `pickup.${side}.clearance`, slot: 0, over: true,
          channels: [], driven: [], start: closed, end: closed,
          read: () => posture,
          verifyDisplayed: displayed(verified),
        }],
      },
    };
  }
  return { admit, verifyDisplayed: displayed(times) };
}

interface IHit {
  segment: AutoMovieHumanoidBone;
  obstacle: AutoMovieHumanoidBone;
  detail: string;
  degrees: number;
}
