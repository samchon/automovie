import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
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
import { repairPickUpLimb } from "./repairPickUpLimb";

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
  const verifyDisplayed: NonNullable<IAutoMovieMotionHumanPreparedPosture["verifyDisplayed"]> =
    (prepareBones, interval): readonly IAutoMovieMotionError[] | undefined => {
      const read: ReturnType<typeof prepareBones> = prepareBones();
      for (const time of times) {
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
    let sample: ReturnType<typeof reader> = reader(part);
    const tried: Set<number> = new Set();
    for (let index: number = 0; index < times.length; ++index) {
      const time: number = times[index]!;
      const at: number = humanOutgoingTrackSecond(time, end);
      const observed: ReturnType<typeof sample> = sample(at);
      if (!observed.success) return observed;
      const bones: IAutoMovieResolvedBones = resolve(assemble(observed.value).pose);
      const hit: IHit | undefined = collision(bones, at, offset + at, time);
      if (hit === undefined) continue;
      const track: IAutoMovieMotionHumanPreparedLimb | undefined = part.tracks.find(
        (item: IAutoMovieMotionHumanPreparedTrack): item is IAutoMovieMotionHumanPreparedLimb =>
          item.type === "limb" && item.limb === `${side}Arm` && item.start <= at && at < item.end,
      );
      const changed: IAutoMovieMotionHumanPreparedLimb | undefined =
        track === undefined || tried.has(time) ? undefined : repairPickUpLimb(
          context, side, track, observed.value, bones, hit.obstacle, hit.segment,
          times[index - 1] ?? 0, time, times[index + 1] ?? end, closed,
          tangle,
        );
      if (changed === undefined)
        return { success: false, value: null, errors: [finding(hit, offset + at)] };
      if (tried.size === 0) {
        // Check the flanks of the new excursions as well as the old keys.
        // Subdivide once, keeping both the search and displayed audit finite.
        for (let i: number = times.length - 1; i >= 0; --i) {
          const a: number = times[i - 1] ?? 0;
          const b: number = times[i]!;
          const mid: number = a + (b - a) / 2;
          if (a < mid && mid < b) times.splice(i, 0, mid);
        }
      }
      tried.add(time);
      part = { ...part, tracks: part.tracks.map((item) => item === track ? changed : item) };
      sample = reader(part);
      // The re-keyed curve must pass the ordinary reader with the original
      // finger closure, torso, supports, other hand and custody claims.
      index = -1;
    }
    return {
      success: true,
      value: {
        ...part,
        tracks: [...part.tracks, {
          type: "posture", name: `pickup.${side}.clearance`, slot: 0, over: true,
          channels: [], driven: [], start: closed, end: closed,
          read: () => posture,
          verifyDisplayed,
        }],
      },
    };
  }
  return { admit, verifyDisplayed };
}

interface IHit {
  segment: AutoMovieHumanoidBone;
  obstacle: AutoMovieHumanoidBone;
  detail: string;
  degrees: number;
}
