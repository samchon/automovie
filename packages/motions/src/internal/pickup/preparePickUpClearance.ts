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
import type { IPickUpLoadHit } from "./IPickUpLoadHit";
import type { IPickUpSweepRun } from "./IPickUpSweepRun";
import type { IPickUpSweepUnread } from "./IPickUpSweepUnread";
import { preparePickUpChecks } from "./preparePickUpChecks";
import { preparePickUpLeftover } from "./preparePickUpLeftover";
import type { preparePickUpLoad } from "./preparePickUpLoad";
import { preparePickUpRates } from "./preparePickUpRates";
import { preparePickUpSweep } from "./preparePickUpSweep";
import { preparePickUpTrials } from "./preparePickUpTrials";
import { repairPickUpLimb } from "./repairPickUpLimb";
import { verifyPickUpRepair } from "./verifyPickUpRepair";

/**
 * Keep one arm clear of the body through a pickup, with the same probe pairs
 * and action instants before and after composition.
 *
 * The action instants pace the repairs. Between and around them the arm is
 * read from the start of the action to its end at 240 a second, and at 1920
 * a second beside a reading within one film refinement of the skin allowance
 * (`preparePickUpSweep`), on one grid: before composition on the composed
 * part, after composition on the displayed bones within the displayed
 * interval, and on each correction within the span it changes. Every reader
 * reads the same instants, so a check after composition refuses only what
 * composition changed. The reading is sampled: a crossing shorter than the
 * spacing of the reads can pass. A correction may leave a crossing no deeper
 * than the motion had there or than the obstruction it removes
 * (`preparePickUpLeftover`), for the next reading to repair.
 */
export function preparePickUpClearance(
  context: IAutoMovieMotionHumanActionContext,
  side: AutoMovieHumanSide,
  closed: number,
  off: number,
  lifted: number,
  end: number,
  load?: ReturnType<typeof preparePickUpLoad>,
) {
  const { body, subject, offset, entry: { posture } } = context;
  const tangle: ReturnType<typeof prepareArm> = prepareArm(
    body,
    side,
    undefined,
    AutoMovieCoreFilmTolerance.SELF,
  );
  const place: ReturnType<typeof prepareHumanColliderPlacement> = prepareHumanColliderPlacement(
    body,
  );
  const times: number[] = [...new Set([
    closed / 4, closed / 2, 3 * closed / 4, closed, off, lifted, end,
  ])].sort((a: number, b: number): number => a - b);
  // The instants every reading of the arm divides into its grid.
  const instants: number[] = [0, ...times];
  // A reading within one film refinement of the skin allowance is near.
  const sweep: ReturnType<typeof preparePickUpSweep> = preparePickUpSweep(
    tangle,
    prepareArm(
      body,
      side,
      undefined,
      AutoMovieCoreFilmTolerance.SELF - AutoMovieCoreFilmTolerance.REFINEMENT,
    ),
    place,
  );
  function positive(degrees: number): boolean {
    return degrees > 0;
  }
  function collision(
    bones: IAutoMovieResolvedBones,
    time: number,
    film: number,
    phase: number,
  ): IHit | undefined {
    let hit: IHit | undefined;
    // The audit only reports the pair that stopped the scan. Locate the
    // first maximizer with the same poses and threshold as the fit.
    const placed: ReturnType<typeof place> = place(bones);
    const degrees: number = tangle(bones, placed);
    if (degrees === 0) return undefined;
    tangle(bones, placed, (value: number): boolean => value >= degrees, (
      probe,
      solid,
      base,
      excess,
    ): void => {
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
  function finding(
    hit: IHit,
    film: number,
    cause?: string,
  ): IAutoMovieMotionError {
    return toHumanMotionError({
      performer: subject,
      kind: "reach",
      axis: "arm",
      value: hit.degrees,
      reason: `the ${side} arm crosses the body during the pickup ${hit.detail}${cause === undefined ? "" : " (" + cause + ")"}`,
      fix: "move the prop clear of the body or use the other hand",
    }, film);
  }
  function material(hit: IPickUpLoadHit): IAutoMovieMotionError {
    return toHumanMotionError({
      performer: subject, kind: "reach", axis: "material",
      value: -hit.gap,
      reason: `the held ${hit.name} enters ${hit.bone} by ${-1000 * hit.gap} mm during pickup`,
      fix: "leave space beside the leg for the held object",
    }, offset + hit.time);
  }
  type Displayed = NonNullable<IAutoMovieMotionHumanPreparedPosture["verifyDisplayed"]>;
  const prepareDisplayed = (
    carried?: ReturnType<NonNullable<typeof load>["bind"]>,
  ): Displayed => (
    prepareBones,
    interval,
  ): readonly IAutoMovieMotionError[] | undefined => {
    // A cut may end the reach between two reads. The exact cut belongs to
    // the next action, so read the last instant of this one only.
    const from: number = Math.max(interval.start, offset);
    const to: number = Math.min(interval.end, offset + end);
    if (!(from < to)) return undefined;
    const read: ReturnType<typeof prepareBones> = prepareBones();
    // The grid's own seconds of the action, with the interval's ends exact.
    const first: number = from - offset;
    const last: number = to - offset;
    function film(time: number): number {
      return time === first
        ? from
        : time === last
          ? to
          : Math.min(to, Math.max(from, offset + time));
    }
    const check = carried?.();
    const run: IPickUpSweepRun | IPickUpSweepUnread | undefined = sweep(
      instants,
      (time: number): IAutoMovieResolvedBones =>
        read(humanOutgoingTrackSecond(film(time), interval.end)),
      undefined,
      first,
      last,
      check?.nearby,
    );
    if (check?.hit !== undefined) return [material(check.hit)];
    if (run?.type !== "run") return undefined;
    const at: number = humanOutgoingTrackSecond(film(run.time), interval.end);
    // Name the stage by the action instant itself where the run peaks on one.
    const phase: number = times.includes(run.time) ? run.time : at - offset;
    return [
      finding(
        collision(run.bones, at - offset, at, phase)!,
        at,
        "after composition",
      ),
    ];
  };
  function admit(
    base: IAutoMovieMotionHumanPreparedPart,
    original: IAutoMovieMotionHumanPreparedPart,
    replan?: "paced" | ((duration: number) => void),
    blockedCarry?: (
      wrist: IAutoMovieResolvedBone,
      obstacle: AutoMovieHumanoidBone,
      bones: IAutoMovieResolvedBones,
    ) => void,
  ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
    const assemble: ReturnType<typeof prepareAssembleHumanPosture> = prepareAssembleHumanPosture(
      body,
    );
    const resolve: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
    // Only the internally generated base and grip can be read out of order.
    // Inspect the joined inputs at binding so a live source is never read twice.
    // A custom clamp can observe each sample. Use the same standard rig
    // check as preparePlantPreparedPosture before changing the visit order.
    let independent: boolean = body.projection.joints.values ===
      body.projection.values;
    function local(track: IAutoMovieMotionHumanPreparedTrack): boolean {
      return track.source === undefined && (track.type === "joint" ||
        (track.type === "root" && track.input === undefined) ||
        (track.type === "limb" && track.on === undefined &&
          track.input === undefined && track.inputFollow === undefined));
    }
    function identity(
      value: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture {
      return value;
    }
    function reader(
      part: IAutoMovieMotionHumanPreparedPart,
    ): ReturnType<typeof prepareHumanBeneathProjection<IAutoMovieMotionHumanPosture>> {
      const view: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(
        context,
        [base, part],
      );
      return prepareHumanBeneathProjection(view, (
        inputs: readonly IAutoMovieMotionHumanPreparedInput[],
      ): typeof identity => {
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
    const checks: ReturnType<typeof preparePickUpChecks> = preparePickUpChecks(
      times,
    );
    const effector: AutoMovieHumanoidBone = side === "left"
      ? "leftHand"
      : "rightHand";
    const hand: number = AutoMovieCoreBoneIndex[effector];
    let resolveHand: ReturnType<typeof preparePoseBones> | undefined;
    const inspected: Map<number, IAutoMovieResolvedBone> = new Map();
    const reference: Map<number, IAutoMovieResolvedBone> = new Map();
    let encode: ReturnType<typeof prepareEncodeHumanArm> | undefined;
    const failures: IAutoMovieMotionError[] = [];
    function coordinates(
      read: (
        time: number,
        armOnly?: boolean,
      ) => ReturnType<ReturnType<typeof reader>>,
    ): (second: number) => number[] | undefined {
      const arm: ReturnType<typeof prepareEncodeHumanArm> =
        encode ??= prepareEncodeHumanArm(prepareHumanArmSetup(body, side));
      return (second: number): number[] | undefined => {
        const result: ReturnType<typeof read> = read(
          humanOutgoingTrackSecond(second, end),
          true,
        );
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
    function inspect(
      time: number,
    ): IAutoMovieResult<IProbe, IAutoMovieMotionError, null> {
      const at: number = humanOutgoingTrackSecond(time, end);
      const observed: ReturnType<typeof sample> = sample(at);
      if (!observed.success) return observed;
      const bones: IAutoMovieResolvedBones = resolve(
        assemble(observed.value).pose,
      );
      if (time >= closed && sample === baseline)
        reference.set(time, bones[hand]!);
      const hit: IHit | undefined = collision(bones, at, offset + at, time);
      if (hit === undefined) inspected.set(time, bones[hand]!);
      return {
        success: true,
        value: { time, at, posture: observed.value, bones, hit },
      };
    }
    let bound: IAutoMovieMotionHumanPreparedLimb | undefined;
    let trials: ReturnType<typeof preparePickUpTrials>;
    function bonesOf(
      read: ReturnType<typeof reader>,
    ): (
      time: number,
    ) => IAutoMovieResolvedBones | undefined {
      return (time: number): IAutoMovieResolvedBones | undefined => {
        const observed: ReturnType<typeof read> = read(
          humanOutgoingTrackSecond(time, end),
        );
        return observed.success
          ? resolve(assemble(observed.value).pose)
          : undefined;
      };
    }
    function obstruct(
      first: IProbe,
      found: IHit,
      check: ICheck,
      pinned: boolean = false,
    ): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> | undefined {
      let peak: IProbe = first;
      let hit: IHit = found;
      let alternate: { probe: IProbe; hit: IHit; span: ICheck } | undefined;
      let start: number = check.start;
      let until: number = check.end;
      const track: IAutoMovieMotionHumanPreparedLimb | undefined = part.tracks.find(
        (
          item: IAutoMovieMotionHumanPreparedTrack,
        ): item is IAutoMovieMotionHumanPreparedLimb =>
          item.type === "limb" && item.limb === `${side}Arm` && item.start <= first.at && first.at < item.end,
      );
      if (track === undefined || check.tried || track.weight || track.mask ||
          track.source !== undefined || track.on !== undefined || track.input !== undefined)
        return { success: false, value: null, errors: [finding(hit, offset + peak.at,
          check.tried ? "still blocked after repair" : "no independent world-space arm track")] };
      if (first.time < closed && !pinned) {
        const span: ReturnType<typeof checks.approach> = checks.approach(
          track,
          closed,
          first.time,
        );
        start = span.start;
        until = span.end;
        // Find the deepest sample of this connected obstruction. A clear
        // neighbour bounds the search for a peak, not the time to move.
        // The sweep's obstruction may lie between two sites.
        let index: number = 0;
        while (index < span.sites.length && span.sites[index]! < first.time)
          ++index;
        for (const step of [-1, 1]) {
          const from: number = step < 0
            ? index - 1
            : span.sites[index] === first.time
              ? index + 1
              : index;
          for (let i: number = from; i >= 0 && i < span.sites.length; i += step) {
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
        // A coarse key can precede the deepest crossing by a few milliseconds.
        // Pinning it first leaves too little time to correct the residual at
        // the next key. Fit the peak of this connected run on the same grid
        // that will verify playback. Only local tracks admit reordered reads.
        if (independent) {
          const run: IPickUpSweepRun | IPickUpSweepUnread | undefined =
            sweep(instants, bonesOf(sample), undefined, start, until);
          if (run?.type === "run" && run.first <= peak.time && peak.time <= run.last &&
              run.degrees > hit.degrees) {
            const next: ReturnType<typeof inspect> = inspect(run.time);
            if (!next.success) return next;
            if (next.value.hit !== undefined) {
              // The deepest read need not be a feasible control key. A
              // neighbouring planner key can leave more braking room.
              // Retain it on the same unmodified span until a fit commits.
              alternate =
                { probe: peak, hit, span: { start, end: until, tried: false } };
              peak = next.value;
              hit = next.value.hit;
            }
          }
        }
      }
      const { time, at, posture: shown, bones } = peak;
      const rejected = {
        bounds: 0,
        reach: 0,
        collision: 0,
        speed: 0,
        prior: 0,
        playback: 0,
        interval: 0,
      };
      const unrepaired: (second: number) => IAutoMovieResolvedBones | undefined = bonesOf(
        sample,
      );
      const leftover: ReturnType<typeof preparePickUpLeftover> = preparePickUpLeftover(
        (second: number): number => {
          const already: IAutoMovieResolvedBones | undefined = unrepaired(
            second,
          );
          return already === undefined ? 0 : tangle(already);
        },
        hit.degrees,
      );
      function tolerated(second: number, degrees: number): boolean {
        return leftover(second, degrees) <= 0;
      }
      // The last intervening crossing a trial left, read first on the next.
      let hint: number | undefined;
      const originalArm: ReturnType<typeof coordinates> = coordinates(baseline);
      const rates: Map<string, ReturnType<typeof preparePickUpRates>> = new Map();
      let recheck: number[] = [];
      failures.length = 0;
      function replace(
        trial: IAutoMovieMotionHumanPreparedLimb,
      ): IAutoMovieMotionHumanPreparedPart {
        return {
          ...part,
          tracks: part.tracks.map((item) => item === track ? trial : item),
        };
      }
      function trialReader(
        trial: IAutoMovieMotionHumanPreparedLimb,
      ): ReturnType<typeof reader> {
        return trials === undefined
          ? reader(replace(trial))
          : trials.probe(trial);
      }
      function admitTrial(
        trial: IAutoMovieMotionHumanPreparedLimb,
        summit: number,
        observe?: (
          excess: (probe: IAutoMovieMotionHumanPreparedLimb) => number,
        ) => void,
      ): boolean {
        // A different arm interval changes which surrounding tracks are fixed.
        if (bound !== track) {
          bound = track;
          trials = independent && !("work" in context) &&
            Object.getOwnPropertyDescriptor(context, "beneath")?.get === undefined
            ? preparePickUpTrials(context, base, part, track!, end)
            : undefined;
        }
        const next: IAutoMovieMotionHumanPreparedPart | undefined = trials === undefined
          ? replace(trial)
          : undefined;
        const read: ReturnType<typeof reader> = next === undefined
          ? trials!.bind(trial)
          : reader(next);
        // A correction across a previous peak must keep every such peak
        // clear. Reject it here so the fit can try another direction.
        const anchors: number[] = summit === time
          ? recheck
          : [...recheck, summit];
        // Fit both flanks against the approaching fingers as well as
        // the peak. The final check still covers the whole changed grid.
        const left: number = start + (time - start) / 2;
        const right: number = time + (until - time) / 2;
        const probes: number[] = observe === undefined
          ? anchors
          : [...anchors, left, right];
        for (const key of probes) {
          const prior: ReturnType<typeof read> = read(key);
          if (
            !prior.success ||
            tangle(resolve(assemble(prior.value).pose), undefined, positive) > 0
          ) {
            if (prior.success)
              observe?.((probe): number => {
                const result: ReturnType<typeof read> = trialReader(probe)(key);
                return result.success ? tangle(resolve(assemble(result.value).pose)) : Infinity;
              });
            ++rejected.prior;
            return false;
          }
        }
        // Every read of the changed span, not only the keys, must read clear
        // or leave no more than the correction may.
        const shownTrial: (
          second: number,
        ) => IAutoMovieResolvedBones | undefined = bonesOf(read);
        function intervene(second: number): false {
          hint = second;
          observe?.((probe): number => {
            const result: IAutoMovieResolvedBones | undefined = bonesOf(trialReader(probe))(
              second,
            );
            return result === undefined
              ? Infinity
              : leftover(second, tangle(result));
          });
          ++rejected.interval;
          return false;
        }
        if (hint !== undefined && start < hint && hint < until) {
          const again: IAutoMovieResolvedBones | undefined = shownTrial(hint);
          if (again === undefined) return intervene(hint);
          const degrees: number = tangle(again);
          if (degrees > 0 && !tolerated(hint, degrees)) return intervene(hint);
        }
        // Each nonzero flank excursion introduces a new polynomial join.
        // Reuse the original windows for trials without either excursion.
        const keys: readonly number[] = trial.swivel.times;
        const grid: string = [summit, keys.includes(left), keys.includes(right)].join(
          "/",
        );
        let withinRates: ReturnType<typeof preparePickUpRates> | undefined = rates.get(
          grid,
        );
        if (withinRates === undefined) {
          withinRates =
            preparePickUpRates(start, time, until, originalArm, trial, summit);
          rates.set(grid, withinRates);
        }
        if (!withinRates(
          coordinates(read),
          observe === undefined
            ? undefined
            : (excess): void => {
                observe((probe): number =>
                  excess(coordinates(trialReader(probe))),
                );
              },
          independent,
        )) {
          ++rejected.playback;
          return false;
        }
        const crossing: IPickUpSweepRun | IPickUpSweepUnread | undefined =
          sweep(instants, shownTrial, tolerated, start, until);
        if (crossing !== undefined) return intervene(crossing.time);
        // Keep this reader for the ordinary contact and collision checks.
        part = next ?? replace(trial);
        bound = trial;
        sample = read;
        return true;
      }
      const repair = (): IAutoMovieMotionHumanPreparedLimb | undefined =>
        repairPickUpLimb(
          context,
          side,
          track,
          shown,
          bones,
          hit.obstacle,
          hit.segment,
          start,
          time,
          until,
          closed,
          tangle,
          admitTrial,
          rejected,
          independent,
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
        if (alternate !== undefined && independent && failures.length === 0)
          return obstruct(alternate.probe, alternate.hit, alternate.span, true);
        if (
          time > lifted &&
          failures.length === 0 &&
          blockedCarry !== undefined
        ) {
          const wrist = inspected.get(closed);
          if (wrist !== undefined) blockedCarry(wrist, hit.obstacle, bones);
        }
        if (typeof replan === "function" && independent && failures.length === 0 && rejected.playback > 0 &&
            time < closed && start === 0 && until === closed && part === original) {
          const duration: number | undefined =
            preparePickUpRates(0, time, closed, originalArm, track).minimumDuration();
          if (duration !== undefined && duration > closed) replan(duration);
        }
        const reason: string = rejected.playback > 0
          ? "no candidate passed playback and joint rate checks"
          : "clearance candidates exhausted";
        const counts: string = Object.entries(rejected).map(([key, count]) => key + "=" + count).join(
          ", ",
        );
        return {
          success: false,
          value: null,
          errors: [
            finding(
              hit,
              offset + at,
              `${reason}, rejected trials over [${start}, ${until}] s including local attempts, ${counts}`,
            ),
            ...failures,
          ],
        };
      }
      for (const key of inspected.keys())
        if ((start < key && key < until) || key === time) inspected.delete(key);
      checks.changed(start, time, until, changed);
      return undefined;
    }
    // The sweep's obstructions already repaired, by their deepest instant.
    const swept: Set<number> = new Set();
    let carried: ReturnType<NonNullable<typeof load>["bind"]> | undefined;
    for (;;) {
      for (let check: ReturnType<typeof checks.nextWithRepairs> = checks.nextWithRepairs(
        closed,
      );
        check !== undefined; check = checks.nextWithRepairs(closed)) {
        if (inspected.has(check.time)) continue;
        const first: ReturnType<typeof inspect> = inspect(check.time);
        if (!first.success) return first;
        if (first.value.hit === undefined) continue;
        const refused: ReturnType<typeof obstruct> = obstruct(
          first.value,
          first.value.hit,
          check,
        );
        if (refused !== undefined) return refused;
      }
      // The checks pace the repairs. Read every instant between them too.
      const unread: IAutoMovieResult.IFailure<null, IAutoMovieMotionError>[] = [];
      const postures: Map<number, IAutoMovieMotionHumanPosture> = new Map();
      const wrist = inspected.get(closed);
      if (wrist !== undefined) carried = load?.bind(wrist);
      const check = carried?.();
      const run: IPickUpSweepRun | IPickUpSweepUnread | undefined = sweep(
        instants,
        (time: number): IAutoMovieResolvedBones | undefined => {
          const observed: ReturnType<typeof sample> = sample(
            humanOutgoingTrackSecond(time, end),
          );
          if (!observed.success) {
            unread.push(observed);
            return undefined;
          }
          postures.set(time, observed.value);
          return resolve(assemble(observed.value).pose);
        },
        undefined,
        0,
        end,
        check?.nearby,
      );
      if (check?.hit !== undefined) {
        const hit = check.hit;
        if (hit.time > lifted && wrist !== undefined)
          blockedCarry?.(wrist, hit.bone, hit.bones);
        return { success: false, value: null, errors: [material(hit)] };
      }
      if (run === undefined) break;
      if (run.type === "unread") return unread[0]!;
      const at: number = humanOutgoingTrackSecond(run.time, end);
      const hit: IHit = collision(run.bones, at, offset + at, run.time)!;
      // Bound a correction after closure by the checks on either side.
      let below: number = 0;
      let above: number = run.time;
      for (const time of checks.times)
        if (time < run.time) below = time;
        else if (time > run.time) {
          above = time;
          break;
        }
      const refused: ReturnType<typeof obstruct> = obstruct(
        {
          time: run.time,
          at,
          posture: postures.get(run.time)!,
          bones: run.bones,
          hit,
        },
        hit,
        { start: below, end: above, tried: swept.has(run.time) },
      );
      if (refused !== undefined) return refused;
      swept.add(run.time);
    }
    // Replanning may change the wrist path. The new plan cannot inherit
    // an over-speed interval from a different unconstrained solution.
    if (replan === "paced") {
      const arm = part.tracks.find(
        (item): item is IAutoMovieMotionHumanPreparedLimb =>
          item.type === "limb" && item.limb === `${side}Arm` && item.start <= 0 && item.end >= closed,
      );
      const required: number | undefined = arm === undefined ? undefined :
        preparePickUpRates(0, closed, closed, coordinates(sample), arm).minimumDuration();
      if (failures.length > 0)
        return { success: false, value: null, errors: failures };
      if (required === undefined || required > closed)
        return { success: false, value: null, errors: [toHumanMotionError({
          performer: subject,
          kind: "reach",
          axis: "arm",
          value: closed,
          reason: required === undefined
            ? "the replanned approach lacks a verifiable arm track"
            : `the replanned approach still needs ${required} s at the joint speed limits`,
          fix: "choose a path the arm can traverse at the available pace",
        }, offset + closed)] };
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
    return {
      success: true,
      value: {
        ...part,
        tracks: [
          ...part.tracks,
          {
            type: "posture",
            name: `pickup.${side}.clearance`,
            slot: 0,
            over: true,
            channels: [],
            driven: [],
            start: closed,
            end: closed,
            read: () => posture,
            verifyDisplayed: prepareDisplayed(carried),
          },
        ],
      },
    };
  }
  /** Return a free transport key for the same obstruction playback will see. */
  function approach(read: (time: number) => IAutoMovieResolvedBones) {
    const run: IPickUpSweepRun | IPickUpSweepUnread | undefined =
      sweep(instants, read, undefined, 0, closed);
    if (run?.type !== "run") return undefined;
    const { time, bones } = run;
    return {
      time,
      error: (): IAutoMovieMotionError =>
        finding(collision(bones, time, offset + time, time)!, offset + time),
    };
  }
  return { admit, approach, verifyDisplayed: prepareDisplayed() };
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

interface ICheck {
  start: number;
  end: number;
  tried: boolean;
}
