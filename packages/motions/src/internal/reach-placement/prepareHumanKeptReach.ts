import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmPlanned,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPosture,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanArmPlayedWritten } from "../arm-contact-playback/prepareHumanArmPlayedWritten";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { humanArmPlannedPlanned } from "../arm-pose-planning/humanArmPlannedPlanned";
import { humanArmPlannedTogether } from "../arm-pose-planning/humanArmPlannedTogether";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../arm-trajectory/HUMAN_ARM_TRAJECTORY_STEP";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { humanClearanceSubjectsPerformerOf } from "../pose-clearance/humanClearanceSubjectsPerformerOf";
import { prepareHumanClearanceSubjectsEntityMissing } from "../pose-clearance/prepareHumanClearanceSubjectsEntityMissing";
import { prepareHumanClearanceSubjectsKeeper } from "../pose-clearance/prepareHumanClearanceSubjectsKeeper";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import { observeStrokeGoal } from "../repeat-placement/observeStrokeGoal";
import { canRepaceHumanReach } from "./canRepaceHumanReach";
import type { IPartnerOverlap } from "./prepare-human-kept-reach-admission/IPartnerOverlap";
import type { IKeptReach } from "./prepare-human-kept-reach/IKeptReach";
import { prepareKeptSiteMiss } from "./prepare-human-kept-reach/prepareKeptSiteMiss";
import { prepareHumanReachPartnerClearance } from "./prepareHumanReachPartnerClearance";

/** Plan clearance over the swept arm, then play the joints that were checked. */
export function prepareHumanKeptReach(
  context: IAutoMovieMotionHumanActionContext,
  props: IKeptReach,
  bindPartner: typeof prepareHumanReachPartnerClearance = prepareHumanReachPartnerClearance,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPosture, IAutoMovieMotionError, null> {
  const { side, span }: IKeptReach = props;
  const lower: ReturnType<typeof prepareHumanBeneathObservation> = prepareHumanBeneathObservation(
    context,
    props.end,
  );
  const { onPartner, subjects }: IKeptReach["keep"] = props.keep;
  // A hand passing one performer needs the same two-way swept check as
  // a resting hand. Bind their bones once and grant no resting region.
  const passing: string | undefined =
    onPartner === undefined && subjects.length === 1 && subjects[0]!.type === "performer"
      ? subjects[0]!.subject
      : undefined;
  const subject: string | undefined = onPartner?.subject ?? passing;
  const keep: ReturnType<typeof prepareHumanClearanceSubjectsKeeper> =
    prepareHumanClearanceSubjectsKeeper(
      context,
      passing === undefined ? props.keep : { ...props.keep, subjects: [] },
    );
  const performer: IAutoMovieMotionHumanPerformerReader | undefined =
    subject === undefined
      ? undefined
      : humanClearanceSubjectsPerformerOf(context, subject);
  if (
    subject !== undefined &&
    (performer === undefined ||
    performer.body.colliders.segments.length === 0)
  )
    return prepareHumanClearanceSubjectsEntityMissing(subject, context.subject, context.offset + span.start);
  const partner: ReturnType<typeof prepareHumanReachPartnerClearance> | undefined =
    performer === undefined
      ? undefined
      : bindPartner(context, performer, onPartner);
  const { share }: ReturnType<typeof AutoMovieCoreMotionSampling.prepareMinimumJerk> =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const rise: (ratio: number) => number = props.rise ?? share;
  type Observation = ReturnType<typeof lower>;
  type Goal = ReturnType<typeof observeStrokeGoal>;
  function checked(posture: IAutoMovieMotionHumanPosture, t: number): Goal {
    const measured: Goal = observeStrokeGoal(props.goal, posture, t);
    if (!measured.success) return measured;
    const goal: IAutoMovieHumanLimbGoal = measured.value;
    if (partner === undefined)
      return withContactWarnings(keep(goal, t), measured);
    const { clear, rests }: ReturnType<typeof partner.at> = partner.at(t);
    if (clear.length === 0 && rests.length === 0)
      return withContactWarnings(
        prepareHumanClearanceSubjectsEntityMissing(subject!, context.subject, context.offset + t),
        measured,
      );
    return withContactWarnings(
      keep(
        {
          ...goal,
          clear: goal.clear === undefined ? clear : [...goal.clear, ...clear],
          rests: goal.rests === undefined ? rests : [...goal.rests, ...rests],
        },
        t,
      ),
      measured,
    );
  }
  // The synchronous solver starts with the goal family at ready. Keep that
  // observation for its first read and abandon the whole candidate on loss
  // of any later input. No callback may publish a failed trial.
  const opening: Observation = lower(span.ready);
  if (!opening.success) return opening;
  const prefix: IAutoMovieMotionHumanPosture = opening.value;
  const target: Goal = withContactWarnings(
    checked(prefix, span.ready),
    opening,
  );
  if (!target.success) return target;
  const warnings: IAutoMovieMotionError[] = [...(target.warnings ?? [])];
  let refusal: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined;
  // The posture under this arm is fixed for this preparation. Share
  // stations with the admission and with any newly inserted waypoints.
  const stations: Map<number, Observation> = new Map([[span.ready, opening]]);
  const before: (t: number) => IAutoMovieMotionHumanPosture =
    (t: number): IAutoMovieMotionHumanPosture => {
      if (t === span.ready || refusal !== undefined) return opening.value;
      const measured: Observation = stations.get(t) ?? lower(t);
      if (partner !== undefined) stations.set(t, measured);
      if (measured.warnings !== undefined) warnings.push(...measured.warnings);
      if (measured.success) return measured.value;
      refusal = measured;
      return opening.value;
    };
  const steady: boolean = props.fixedGoal === true &&
    !context.beneath?.length && partner === undefined && props.keep.subjects.length === 0 &&
    target.value.family === undefined && warnings.length === 0;
  let constraints: Map<number, IPartnerOverlap[]> | undefined;
  const repeated: IPartnerOverlap[] = [];
  function samePair(a: IPartnerOverlap, b: IPartnerOverlap): boolean {
    return a.partnerPart === b.partnerPart &&
      (a.from === "performer" ? a.pair.a : a.pair.b) ===
      (b.from === "performer" ? b.pair.a : b.pair.b);
  }
  function constrained(
    goal: IAutoMovieHumanLimbGoal,
    t: number,
  ): IAutoMovieHumanLimbGoal {
    const pairs: IPartnerOverlap[] | undefined = constraints?.get(t);
    if (partner === undefined) return goal;
    if (repeated.length !== 0 && t >= span.ready && t <= span.relax) {
      const extra = pairs?.filter(
        (hit) => !repeated.some((prior) => samePair(prior, hit)),
      );
      return partner.refine(
        goal,
        extra?.length ? [...repeated, ...extra] : repeated,
        t,
      );
    }
    return pairs === undefined ? goal : partner.refine(goal, pairs);
  }
  const arm: IAutoMovieMotionHumanArmPlanned.IPlanned = {
    side,
    rest: prepareHumanArmAnglesAngles(side)(context.entry.pose),
    goal: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieHumanLimbGoal => {
      if (steady || refusal !== undefined) return target.value;
      if (t === span.ready) return constrained(target.value, t);
      const measured: Goal = checked(posture, t);
      if (measured.warnings !== undefined) warnings.push(...measured.warnings);
      if (measured.success) return constrained(measured.value, t);
      refusal = measured;
      return target.value;
    },
    weight: (t: number): number => {
      if (t < span.ready)
        return rise((t - span.start) / (span.ready - span.start));
      if (t <= span.relax) return 1;
      return 1 - share((t - span.relax) / (span.end - span.relax));
    },
    ...(props.on === undefined ? {} : { on: props.on }),
  };
  // Refining a clearance interval does not create another arm group.
  const group: ReturnType<typeof humanArmPlannedTogether> =
    humanArmPlannedTogether(
      context.handover,
      canRepaceHumanReach(context.handover),
      context.tempo,
    );
  function plan(
    span: IAutoMovieMotionHumanArmPlanned.ISpan,
  ): ReturnType<typeof humanArmPlannedPlanned> {
    const result: ReturnType<typeof humanArmPlannedPlanned> =
      humanArmPlannedPlanned(context.body, span, [arm], before, {
        ...group,
        ...(partner?.retry === undefined ? {} : { retry: partner.retry }),
        ...(steady ? { steady: true } : {}),
        // An empty lower part always reads its entry. The goal may still
        // follow a live frame, even on this stationary base.
        ...(context.beneath?.length ? {} : { prefix }),
      });
    if (refusal === undefined && result.warnings !== undefined)
      warnings.push(...result.warnings);
    const outcome: typeof result = refusal ?? result;
    return warnings.length === 0 ? outcome : { ...outcome, warnings };
  }
  const write: ReturnType<typeof prepareHumanArmPlayedWritten> =
    prepareHumanArmPlayedWritten(side);
  let refined: typeof span = span;
  let planned: ReturnType<typeof plan> = plan(refined);
  if (!planned.success) return planned;
  let played: IAutoMovieMotionHumanArmTrajectory.Played = planned.value[0]!;
  if (partner !== undefined) {
    const admit: ReturnType<typeof partner.admission> = partner.admission(side);
    const { held }: IKeptReach = props;
    const missAt: ReturnType<typeof prepareKeptSiteMiss> | undefined =
      onPartner === undefined || held === undefined
        ? undefined
        : prepareKeptSiteMiss(context.body, side);
    for (let attempt = 0;; ++attempt) {
      const misses: ISiteMiss[] = [];
      const admitted: ReturnType<typeof admit> = admit(
        refined,
        (t: number): Observation => {
          const measured: Observation = stations.get(t) ?? lower(t);
          if (!measured.success) return measured;
          const arm: IAutoMovieMotionHumanArmTrajectory.IPlayed = played(t);
          const displayed: IAutoMovieMotionHumanPosture = write(
            measured.value, arm, arm.digits,
          );
          if (missAt !== undefined && t >= held!.start && t <= held!.end) {
            const asked: Goal = observeStrokeGoal(props.goal, measured.value, t);
            if (!asked.success) return asked;
            const depth: number = missAt(displayed, asked.value);
            if (depth > AutoMovieCoreFilmTolerance.SITE)
              misses.push({ time: t, depth });
          }
          return { ...measured, value: displayed };
        },
        passing === undefined ? undefined : props.keep.clearance,
      );
      if (!admitted.success) return withContactWarnings(admitted, { warnings });
      if (admitted.warnings !== undefined) warnings.push(...admitted.warnings);
      const overlap: readonly IPartnerOverlap[] = admitted.value;
      if (overlap.length === 0 && misses.length === 0) break;
      const knots: Set<number> = new Set(refined.knots);
      let changed: boolean = false;
      const seen: IPartnerOverlap[] = [];
      function constrain(hit: IPartnerOverlap): void {
        // If the same two parts sink into each other on separate runs,
        // one cut at the crest of either run can just move the penetration.
        // Keep that pair clear over the contact, on each station's own body.
        if (
          onPartner !== undefined &&
          hit.time >= span.ready &&
          hit.time <= span.relax
        ) {
          if (!seen.some((prior) => samePair(prior, hit))) seen.push(hit);
          else if (!repeated.some((prior) => samePair(prior, hit))) {
            repeated.push(hit);
            changed = true;
          }
        }
        const pairs: IPartnerOverlap[] = constraints?.get(hit.time) ?? [];
        // A reverse probe of the same two parts asks for the same cut.
        if (pairs.some((known) => samePair(known, hit))) return;
        pairs.push(hit);
        (constraints ??= new Map()).set(hit.time, pairs);
        knots.add(hit.time);
        changed = true;
      }
      for (const peak of peaks(overlap)) constrain(peak);
      // The waypoints meet the site, but the curve through them also carries
      // the approach and the return and can leave a moving site between two.
      // MoveIt 2 5399d2990c, cartesian_interpolator.cpp,
      // `validateAndImproveInterval`: fit the arm inside the missed interval.
      // One curve joins every waypoint, so the next pass reads the whole hold
      // again. A miss at a waypoint gains nothing from another one there.
      misses.sort((a: ISiteMiss, b: ISiteMiss): number => a.time - b.time);
      for (const { time } of peaks(misses)) {
        if (knots.has(time)) continue;
        knots.add(time);
        changed = true;
      }
      // Even an existing waypoint can acquire a new displayed pair.
      if (attempt === 2 || !changed) {
        // A measured collision rules out the displayed candidate only.
        // Neither stopping condition proves the requested reach impossible.
        const stopped = !changed
          ? "the overlap supplied no new clearance constraint"
          : "the clearance refinement budget ran out";
        if (overlap.length === 0) {
          const miss: ISiteMiss = deepest(misses);
          const lost: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
            kind: "reach",
            axis: "region",
            value: miss.depth,
            feasible: {
              kind: "range",
              minimum: 0,
              maximum: AutoMovieCoreFilmTolerance.SITE,
              unit: "m",
            },
            reason: `the displayed hand leaves its site on the partner by ${(miss.depth * 1000).toFixed(1)} mm at ${miss.time.toFixed(3)} s`,
            fix: "stage the body nearer the touched side or slow the partner during the hold",
          }, context.offset + miss.time);
          return warnings.length === 0 ? lost : { ...lost, warnings };
        }
        const worst: IPartnerOverlap = deepest(overlap);
        const failed: ReturnType<typeof refuseHumanMotion> = refuseHumanMotion({
          kind: "reach",
          axis: "region",
          value: worst.depth,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: AutoMovieCoreFilmTolerance.SELF,
            unit: "m",
          },
          reason: `the displayed arm ${passing !== undefined && (props.keep.clearance ?? 0) > 0 ? "falls short of the kept gap" : "overlaps the partner"} by ${(worst.depth * 1000).toFixed(1)} mm at ${worst.time.toFixed(3)} s (${worst.from} ${worst.pair.a} into ${worst.from === "partner" ? "performer" : "partner"} ${worst.pair.b}). No clear path was certified because ${stopped}`,
          fix: "stage the body nearer the touched side or allow more room for the arm",
        }, context.offset + worst.time);
        return warnings.length === 0 ? failed : { ...failed, warnings };
      }
      refined = {
        ...refined,
        knots: [...knots],
      };
      planned = plan(refined);
      if (!planned.success) return planned;
      played = planned.value[0]!;
    }
  }
  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: {
      type: "posture",
      name: `reach.keep.${side}.${span.start}.${span.end}`,
      slot: 0,
      start: span.start,
      end: span.end,
      over: true,
      channels: [`${side}Arm`, `${side}Hand`],
      driven: [`${side}Arm`],
      read(t: number): IAutoMovieMotionHumanPosture {
        const arm: IAutoMovieMotionHumanArmTrajectory.IPlayed = played(t);
        return write(context.entry.posture, arm, arm.digits);
      },
    },
  };
}

/** How far the displayed hand lies from its site at one sample, metres. */
interface ISiteMiss {
  time: number;
  depth: number;
}

function deepest<T extends ISiteMiss>(samples: readonly T[]): T {
  return samples.reduce((a: T, b: T): T => a.depth >= b.depth ? a : b);
}

/**
 * The deepest sample per contiguous run (AutoKnots, Vitenti et al. 2024)
 * rather than every quarter-frame sample, preventing repeated 4x grid
 * subdivision from exploding the waypoint count.
 */
function peaks<T extends ISiteMiss>(samples: readonly T[]): T[] {
  const runGap: number = HUMAN_ARM_TRAJECTORY_STEP / 2;
  const out: T[] = [];
  let last: number = -Infinity;
  for (const current of samples) {
    if (current.time - last > runGap) out.push(current);
    else if (current.depth > out[out.length - 1]!.depth)
      out[out.length - 1] = current;
    last = current.time;
  }
  return out;
}
