import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { prepareEncodeHumanArm } from "../arm-placement/prepareEncodeHumanArm";
import { prepareHumanArmSetup } from "../arm-trajectory/kinematics/prepareHumanArmSetup";
import { prepareAssembleHumanPosture } from "../body-kinematics/prepareAssembleHumanPosture";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { humanOutgoingTrackSecond } from "../prepared-track-sampling/humanOutgoingTrackSecond";
import { prepareHumanBeneathProjection } from "../reference-frames/prepareHumanBeneathProjection";
import { preparePickUpChecks } from "./preparePickUpChecks";
import { preparePickUpRates } from "./preparePickUpRates";
import { preparePickUpTrials } from "./preparePickUpTrials";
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
  const place: ReturnType<typeof prepareHumanColliderPlacement> = prepareHumanColliderPlacement(body);
  const times: number[] = [...new Set([
    closed / 4, closed / 2, 3 * closed / 4, closed, off, lifted, end,
  ])].sort((a: number, b: number): number => a - b);
  function positive(degrees: number): boolean {
    return degrees > 0;
  }
  function collision(bones: IAutoMovieResolvedBones, time: number, film: number, phase: number): IHit | undefined {
    let hit: IHit | undefined;
    // The audit only reports the pair that stopped the scan. Locate the
    // first maximizer with the same poses and threshold as the fit.
    const placed: ReturnType<typeof place> = place(bones);
    const degrees: number = tangle(bones, placed);
    if (degrees === 0) return undefined;
    tangle(bones, placed, (value: number): boolean => value >= degrees, (probe, solid, base, excess): void => {
      const stage: string = phase < closed ? "approach" : phase === closed ? "closure"
        : phase < off ? "load" : phase <= lifted ? "lift" : "carry";
      const mine: boolean = body.tangle.parts.some((part, i): boolean =>
        part.bone === probe && body.tangle.arms[side][i] === true);
      hit = {
        segment: mine ? probe : solid,
        obstacle: mine ? solid : probe,
        detail: `${stage} at ${time} s (film ${film} s), ${probe} into ${solid}, ${1000 * base} mm reference, ${1000 * excess} mm past skin allowance`,
        degrees,
      };
    });
    return hit;
  }
  function finding(hit: IHit, film: number, cause?: string): IAutoMovieMotionError {
    return toHumanMotionError({
      performer: subject,
      kind: "reach",
      axis: "arm",
      value: hit.degrees,
      reason: `the ${side} arm crosses the body during the pickup ${hit.detail}${cause === undefined ? "" : " (" + cause + ")"}`,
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
        if (hit !== undefined) return [finding(hit, at, "after composition")];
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
    // Only the internally generated base and grip can be read out of order.
    // Inspect the joined inputs at binding so a live source is never read twice.
    // A custom clamp can observe each sample. Use the same standard rig
    // check as preparePlantPreparedPosture before changing the visit order.
    let independent: boolean = body.projection.joints.values === body.projection.values;
    function local(track: IAutoMovieMotionHumanPreparedTrack): boolean {
      return track.source === undefined && (track.type === "joint" ||
        (track.type === "root" && track.input === undefined) ||
        (track.type === "limb" && track.on === undefined &&
          track.input === undefined && track.inputFollow === undefined));
    }
    function identity(value: IAutoMovieMotionHumanPosture): IAutoMovieMotionHumanPosture {
      return value;
    }
    function reader(part: IAutoMovieMotionHumanPreparedPart): ReturnType<typeof prepareHumanBeneathProjection<IAutoMovieMotionHumanPosture>> {
      const view: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(context, [base, part]);
      return prepareHumanBeneathProjection(view, (inputs: readonly IAutoMovieMotionHumanPreparedInput[]): typeof identity => {
        // Subsequent trials only replace the world-space limb's curves.
        if (inputs.length || view.beneath?.length !== 2 ||
            (part === original && (!base.tracks.every(local) || !part.tracks.every(local))))
          independent = false;
        return identity;
      }, end);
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
    let encode: ReturnType<typeof prepareEncodeHumanArm> | undefined;
    const failures: IAutoMovieMotionError[] = [];
    function coordinates(
      read: (time: number, armOnly?: boolean) => ReturnType<ReturnType<typeof reader>>,
    ): (second: number) => number[] | undefined {
      const arm: ReturnType<typeof prepareEncodeHumanArm> =
        encode ??= prepareEncodeHumanArm(prepareHumanArmSetup(body, side));
      return (second: number): number[] | undefined => {
        const result: ReturnType<typeof read> = read(humanOutgoingTrackSecond(second, end), true);
        if (!result.success) {
          if (failures.length === 0) failures.push(...result.errors);
          return undefined;
        }
        const { joints } = result.value;
        return arm({
          upper: joints[`${side}UpperArm`] ?? [0, 0, 0],
          lower: joints[`${side}LowerArm`] ?? [0, 0, 0],
          hand: joints[`${side}Hand`] ?? [0, 0, 0],
        });
      };
    }
    function inspect(time: number): IAutoMovieResult<IProbe, IAutoMovieMotionError, null> {
      const at: number = humanOutgoingTrackSecond(time, end);
      const observed: ReturnType<typeof sample> = sample(at);
      if (!observed.success) return observed;
      const bones: IAutoMovieResolvedBones = resolve(assemble(observed.value).pose);
      if (time >= closed && sample === baseline) reference.set(time, bones[hand]!);
      const hit: IHit | undefined = collision(bones, at, offset + at, time);
      if (hit === undefined) inspected.set(time, bones[hand]!);
      return { success: true, value: { time, at, posture: observed.value, bones, hit } };
    }
    let bound: IAutoMovieMotionHumanPreparedLimb | undefined;
    let trials: ReturnType<typeof preparePickUpTrials>;
    for (let check: ReturnType<typeof checks.nextWithRepairs> = checks.nextWithRepairs(closed);
      check !== undefined; check = checks.nextWithRepairs(closed)) {
      if (inspected.has(check.time)) continue;
      const first: ReturnType<typeof inspect> = inspect(check.time);
      if (!first.success) return first;
      if (first.value.hit === undefined) continue;
      let peak: IProbe = first.value;
      let hit: IHit = first.value.hit;
      let start: number = check.start;
      let until: number = check.end;
      const track: IAutoMovieMotionHumanPreparedLimb | undefined = part.tracks.find(
        (item: IAutoMovieMotionHumanPreparedTrack): item is IAutoMovieMotionHumanPreparedLimb =>
          item.type === "limb" && item.limb === `${side}Arm` && item.start <= first.value.at && first.value.at < item.end,
      );
      if (track === undefined || check.tried || track.weight || track.mask ||
          track.source !== undefined || track.on !== undefined || track.input !== undefined)
        return { success: false, value: null, errors: [finding(hit, offset + peak.at,
          check.tried ? "still blocked after repair" : "no independent world-space arm track")] };
      if (check.time < closed) {
        const span: ReturnType<typeof checks.approach> = checks.approach(track, closed, check.time);
        start = span.start;
        until = span.end;
        // Find the deepest sample of this connected obstruction. A clear
        // neighbour bounds the search for a peak, not the time to move.
        const index: number = span.sites.indexOf(check.time);
        for (const step of [-1, 1]) {
          for (let i: number = index + step; i >= 0 && i < span.sites.length; i += step) {
            const site: number = span.sites[i]!;
            if (site <= start || site >= until || inspected.has(site)) break;
            const next: ReturnType<typeof inspect> = inspect(site);
            if (!next.success) return next;
            if (next.value.hit === undefined) break;
            if (next.value.hit.degrees > hit.degrees) {
              hit = next.value.hit;
              peak = next.value;
            }
          }
        }
      }
      const { time, at, posture: shown, bones } = peak;
      const rejected = { bounds: 0, reach: 0, collision: 0, speed: 0, prior: 0, playback: 0 };
      const originalArm: ReturnType<typeof coordinates> = coordinates(baseline);
      const rates: Map<string, ReturnType<typeof preparePickUpRates>> = new Map();
      let recheck: number[] = [];
      failures.length = 0;
      function replace(trial: IAutoMovieMotionHumanPreparedLimb): IAutoMovieMotionHumanPreparedPart {
        return {
          ...part,
          tracks: part.tracks.map((item) => item === track ? trial : item),
        };
      }
      function trialReader(trial: IAutoMovieMotionHumanPreparedLimb): ReturnType<typeof reader> {
        return trials === undefined ? reader(replace(trial)) : trials.probe(trial);
      }
      function admitTrial(
        trial: IAutoMovieMotionHumanPreparedLimb,
        summit: number,
        observe?: (excess: (probe: IAutoMovieMotionHumanPreparedLimb) => number) => void,
      ): boolean {
        // A different arm interval changes which surrounding tracks are fixed.
        if (bound !== track) {
          bound = track;
          trials = independent && !("work" in context) &&
            Object.getOwnPropertyDescriptor(context, "beneath")?.get === undefined
            ? preparePickUpTrials(context, base, part, track!, end)
            : undefined;
        }
        const next: IAutoMovieMotionHumanPreparedPart | undefined = trials === undefined ? replace(trial) : undefined;
        const read: ReturnType<typeof reader> = next === undefined ? trials!.bind(trial) : reader(next);
        // A correction across a previous peak must keep every such peak
        // clear. Reject it here so the fit can try another direction.
        const anchors: number[] = summit === time ? recheck : [...recheck, summit];
        // Fit both flanks against the approaching fingers as well as
        // the peak. The final check still covers the whole changed grid.
        const left: number = start + (time - start) / 2;
        const right: number = time + (until - time) / 2;
        const probes: number[] = observe === undefined ? anchors : [...anchors, left, right];
        for (const key of probes) {
          const prior: ReturnType<typeof read> = read(key);
          if (!prior.success || tangle(resolve(assemble(prior.value).pose), undefined, positive) > 0) {
            if (prior.success)
              observe?.((probe): number => {
                const result: ReturnType<typeof read> = trialReader(probe)(key);
                return result.success ? tangle(resolve(assemble(result.value).pose)) : Infinity;
              });
            ++rejected.prior;
            return false;
          }
        }
        // Each nonzero flank excursion introduces a new polynomial join.
        // Reuse the original windows for trials without either excursion.
        const keys: readonly number[] = trial.swivel.times;
        const grid: string = [summit, keys.includes(left), keys.includes(right)].join("/");
        let withinRates: ReturnType<typeof preparePickUpRates> | undefined = rates.get(grid);
        if (withinRates === undefined) {
          withinRates = preparePickUpRates(start, time, until, originalArm, trial, summit);
          rates.set(grid, withinRates);
        }
        if (!withinRates(coordinates(read), observe === undefined ? undefined : (excess): void => {
          observe((probe): number => excess(coordinates(trialReader(probe))));
        }, independent)) {
          ++rejected.playback;
          return false;
        }
        // Keep this reader for the ordinary contact and collision checks.
        part = next ?? replace(trial);
        bound = trial;
        sample = read;
        return true;
      }
      const repair = (): IAutoMovieMotionHumanPreparedLimb | undefined =>
        repairPickUpLimb(
          context, side, track, shown, bones, hit.obstacle, hit.segment,
          start, time, until, closed, tangle, admitTrial, rejected, independent,
        );
      let changed: IAutoMovieMotionHumanPreparedLimb | undefined = repair();
      if (changed === undefined && time < closed) {
        // Earlier repairs are via points, not grip events. Make one
        // wider attempt between entry and closure on the same track.
        const from: number = Math.max(0, track.start);
        const to: number = Math.min(closed, track.end);
        if (from < start || until < to) {
          start = from;
          until = to;
          recheck = checks.interior(from, to);
          rates.clear();
          changed = repair();
        }
      }
      if (changed === undefined) {
        const reason: string = rejected.playback > 0
          ? "no candidate passed playback and joint rate checks" : "clearance candidates exhausted";
        const counts: string = Object.entries(rejected).map(([key, count]) => key + "=" + count).join(", ");
        return { success: false, value: null, errors: [finding(hit, offset + at,
          `${reason}, rejected trials over [${start}, ${until}] s including local attempts, ${counts}`), ...failures] };
      }
      for (const key of inspected.keys())
        if ((start < key && key < until) || key === time) inspected.delete(key);
      checks.changed(start, time, until, changed);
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

interface IProbe {
  time: number;
  at: number;
  posture: IAutoMovieMotionHumanPosture;
  bones: IAutoMovieResolvedBones;
  hit: IHit | undefined;
}
