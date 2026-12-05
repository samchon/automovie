import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import type { IHumanAuditLattice } from "../motion-audit-timing/IHumanAuditLattice";
import { prepareHumanAuditLattice } from "../motion-audit-timing/prepareHumanAuditLattice";
import { readHumanAuditContactWindows } from "../floor-contact-audit/readHumanAuditContactWindows";
import { prepareHumanAuditStanding } from "./prepareHumanAuditStanding";
import { prepareHumanAuditBalanceAt } from "./prepareHumanAuditBalanceAt";
import { intervals as humanPhysicsIntervals } from "../law/human-physics/intervals";
import { prepareJudged as humanPhysicsPrepareJudged } from "../law/human-physics/prepareJudged";

/** Measure the Hof margin where the declared support admits a balance reading. */
export function measureHumanAuditBalance(
  motion: IAutoMovieMotionHumanAuditMotion,
  subject: string,
  body: IAutoMovieMotionHumanBody,
  rate: number = 24,
): IAutoMovieMotionHumanAuditMeasure {
  let worst: IAutoMovieMotionHumanAuditMeasure = {
    value: 0,
    time: 0,
    where: "none",
  };
  // Select the plans that can ask for a balance judgement before reading
  // any support geometry or mass data.
  const spans: readonly IAutoMovieMotionHumanAuditMotion.ISpan[] =
    motion.segments(subject);
  const candidates: ISampledInterval[] = [];
  const times: IHumanAuditLattice =
    prepareHumanAuditLattice(0, motion.end, rate);
  const locate: (t: number, strict: boolean) => number =
    prepareLocate(times);
  for (const span of spans)
    for (const interval of humanPhysicsIntervals(span)) {
      // Preserve the exact action-clock comparison at an endpoint even
      // when reversing the offset rounds onto the adjacent grid tick.
      const from: number = Math.max(0, locate(interval.start, false) - 1);
      const to: number = Math.min(
        times.length - 1,
        locate(interval.end, true),
      );
      if (from <= to)
        candidates.push({
          span,
          judged: humanPhysicsPrepareJudged(span),
          from,
          to,
        });
    }
  if (candidates.length === 0) return worst;
  candidates.sort(
    (a: ISampledInterval, b: ISampledInterval): number => a.from - b.from,
  );
  const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] =
    readHumanAuditContactWindows(motion, subject);
  const standing: (t: number, until?: number) => boolean = prepareHumanAuditStanding(
    motion,
    windows,
  );
  const bonesAt: (t: number) => Bones = motion.bones(subject);
  const margin: (
    bones: Bones,
    t: number,
    before: number,
    after: number,
  ) => number = prepareHumanAuditBalanceAt(
    bonesAt,
    motion,
    body,
    body.massModel,
    windows,
  );
  const hold: number =
    1 /
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
        body.measure.hipHeight,
      ),
    );
  const active: ISampledInterval[] = [];
  let next: number = 0;
  for (let i: number = candidates[0]!.from; i < times.length; ++i) {
    for (let j: number = active.length - 1; j >= 0; --j)
      if (active[j]!.to < i) active.splice(j, 1);
    if (active.length === 0) {
      if (next === candidates.length) break;
      i = Math.max(i, candidates[next]!.from);
    }
    while (next < candidates.length && candidates[next]!.from <= i)
      active.push(candidates[next++]!);
    const t: number = times.at(i);
    if (
      !active.some(
        ({ span, judged }: ISampledInterval): boolean =>
          span.entryTime <= t &&
          (t < span.end || span.end >= motion.end) &&
          judged.at(t),
      )
    )
      continue;
    // A foot that lifts within the pendulum's own time is a step being
    // taken: the body is walking there, not standing.
    if (!standing(t, Math.min(motion.end, t + hold))) continue;
    const value: number = -margin(
      bonesAt(t),
      t,
      times.at(Math.max(0, i - 1)),
      times.at(Math.min(times.length - 1, i + 1)),
    );
    if (value > worst.value) worst = { value, time: t, where: "both feet" };
  }
  return worst;
}

/** Locate the first grid sample at or strictly after the second. */
function prepareLocate(
  times: IHumanAuditLattice,
): (t: number, strict: boolean) => number {
  return (t: number, strict: boolean): number => {
    let from: number = 0;
    let to: number = times.length;
    while (from < to) {
      const middle: number = from + Math.floor((to - from) / 2);
      const time: number = times.at(middle);
      if (time < t || (strict && time === t)) from = middle + 1;
      else to = middle;
    }
    return from;
  };
}

interface ISampledInterval {
  span: IAutoMovieMotionHumanAuditMotion.ISpan;
  judged: ReturnType<typeof humanPhysicsPrepareJudged>;
  from: number;
  to: number;
}

type Bones = IAutoMovieResolvedBones;
