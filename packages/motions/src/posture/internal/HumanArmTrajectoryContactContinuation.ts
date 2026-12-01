import { AutoMovieEngineMath, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmContactConfigurations } from "./HumanArmContactConfigurations";
import { solveHumanArmDifferentialStep } from "./solveHumanArmDifferentialStep";
import { decodeHumanArm } from "./decodeHumanArm";
import { placeHumanArm } from "./placeHumanArm";
import { resolveHumanArmChain } from "./resolveHumanArmChain";
import { HumanArmOptimiser } from "./HumanArmOptimiser";
import type { HumanArmTrajectory } from "./HumanArmTrajectory";
import { HumanArmTrajectoryContactCircle } from "./HumanArmTrajectoryContactCircle";
import { HumanArmTrajectoryLaid } from "./HumanArmTrajectoryLaid";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { readHumanArmTravelStep } from "./readHumanArmTravelStep";
import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import { pinnedHumanArmContact } from "./HumanArmTrajectoryContactCircle";
import { windowHumanArmTrajectoryContext } from "./HumanArmTrajectoryContext";
import { HumanArmTrajectoryEvaluate } from "./HumanArmTrajectoryEvaluate";

/*
 * Trace each feasible endpoint swivel component towards an admitted hold in
 * both time directions. Uses the original trajectory's physical limits, including
 * its time-dependent pace, for the final whole-trajectory admission. Every frame
 * it replaces keeps the hand's frame its site asks, a preferred rotation no
 * worse than the trajectory it repairs (`keeps`); where none can, the trajectory is
 * left to the solve, which weighs the preference.
 * Parameter held: The waypoint indices of the original hold.
 * Parameter trajectory: The original trajectory and its prepared canonical problem.
 * Parameter tempo: The explicit replan's duration multiplier.
 * Returns: The new admitted trajectory when continuation finds one.
 */
export function HumanArmTrajectoryContactContinuation(
  held: readonly number[],
  trajectory: HumanArmTrajectoryLaid.IAdmitted,
  tempo?: number,
): HumanArmTrajectoryLaid.IAdmitted {
  const evaluated: HumanArmTrajectoryModel.IEvaluation | undefined = trajectory.read.evaluation;
  if (trajectory.admitted || evaluated === undefined) return trajectory;
  // Bound after narrowing: the hoisted helpers below read it.
  const previous: HumanArmTrajectoryModel.IEvaluation = evaluated;
  // Interior-only failures already have two fixed boundaries for the
  // trajectory owner's local splice. Reconstruct an endpoint branch only
  // when one of the held endpoints actually belongs to a failed interval.
  if (!previous.failing[held[0]!] && !previous.failing[held[held.length - 1]!])
    return trajectory;
  const c: HumanArmTrajectoryModel.IContext = trajectory.read.context;
  let first: number = 0;
  let length: number = 0;
  let run: number = 0;
  for (const k of held) {
    run = previous.failing[k] ? 0 : run + 1;
    if (run > length) {
      first = k - run + 1;
      length = run;
    }
  }
  if (length === 0 || length === held.length) return trajectory;
  const x: number[][][] = trajectory.read.x.map((arm: number[][]): number[][] => [
    ...arm,
  ]);

  // A frame this continuation replaces keeps the hand's frame its site asks.
  // A declared freedom holds it to `T.TURN` past the free turns
  // (`HumanArmTrajectoryContactCircle.pinned`). A rotation asked without one
  // is the objective's preference (`HUMAN_ARM_TRAJECTORY_ROTATION`), which
  // the readmission does not weigh, so a replaced frame turns the hand no
  // farther off it than the trajectory it repairs did there: a path change is
  // kept only where it is valid and no costlier than what it replaces (OMPL
  // `PathSimplifier::perturbPath` and `shortcutPath`, github.com/ompl/ompl
  // src/ompl/geometric/src/PathSimplifier.cpp lines 573-603 and 402-425 at
  // commit 8aac764d8497befd46c85908a9708999807b2926, BSD-3-Clause), read
  // frame by frame as the objective reads the turn.
  const repaired: readonly (readonly number[][])[] = trajectory.read.x;
  function keeps(a: number, k: number, q: readonly number[]): boolean {
    const site: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
    if (
      site === undefined ||
      site.on !== undefined ||
      site.rotation === undefined
    )
      return true;
    if (site.freedom !== undefined)
      return pinnedHumanArmContact(c, a, k, q);
    const before: readonly number[] | undefined = repaired[a]![k];
    return (
      turned(c, a, k, site, q) <=
      (before === undefined || before.length === 0
        ? 0
        : turned(c, a, k, site, before)) +
        AutoMovieEngineRomTolerance
    );
  }
  const canonical: HumanArmTrajectory.IProblem = trajectory.read.problem;

  // Retain the original geometry and allowances at each physical instant.
  function subcontext(frames: readonly number[], still: boolean): HumanArmTrajectoryModel.IContext {
    return (
      windowHumanArmTrajectoryContext(c, frames, still) ??
      trajectory.read.of(
        {
          ...canonical,
          still,
          times: frames.map((i: number): number => c.times[i]!),
          bases: frames.map((i: number) => canonical.bases[i]!),
          arms: canonical.arms.map(
            (arm: HumanArmTrajectory.IArm): HumanArmTrajectory.IArm => ({
              ...arm,
              sites: frames.map((i: number) => arm.sites[i]),
            }),
          ),
        },
        c,
      )
    );
  }
  function follow(
    boundary: number,
    terminal: number,
    other: number,
  ): number | undefined {
    if (boundary === terminal) return boundary;
    const direction: number = Math.sign(boundary - terminal);
    const point: HumanArmTrajectoryModel.IContext = subcontext(
      [Math.max(0, terminal - 1), terminal, Math.min(c.n - 1, terminal + 1)],
      true,
    );
    const members: number[][][] = [];
    for (let a: number = 0; a < x.length; ++a) {
      // An end the earlier reading admits keeps its own pose first: the
      // transport beyond it is the one the action's pace was measured on
      // (`HumanArmTrajectoryLaid.readmit` keeps that pace). Another member
      // of its component lays another transport over the same seconds, and
      // one longer than the original moves faster than that pace, which the
      // readmission refuses (Hollerbach and Flash 1982: a longer path at
      // the same pace takes longer).
      const choices: number[][] =
        previous.failing[terminal] || !keeps(a, terminal, x[a]![terminal]!)
          ? []
          : [[...x[a]![terminal]!]];
      for (const reference of [
        x[a]![boundary]!,
        x[a]![terminal]!,
        c.rest[a]!,
      ]) {
        for (const q of HumanArmTrajectoryContactCircle(
          c,
          a,
          terminal,
          reference,
        ))
          if (
            !choices.some((known: number[]): boolean =>
              known.every((v: number, d: number): boolean => v === q[d]),
            )
          )
            choices.push(q);
      }
      if (choices.length === 0) return undefined;
      members.push(choices);
    }
    const frames: number[] = Array.from(
      { length: Math.abs(boundary - terminal) + 1 },
      (_: unknown, i: number): number => terminal + i * direction,
    );
    const curveContext: HumanArmTrajectoryModel.IContext = subcontext(frames, false);
    curveContext.times = frames.map(
      (k: number): number => direction * (c.times[k]! - c.times[terminal]!),
    );
    curveContext.speed = (seconds: number): number =>
      c.speed(c.times[terminal]! + direction * seconds);
    const intervals: HumanArmTrajectoryModel.IContext[] = Array.from(
      { length: (other - terminal) * direction },
      (_: unknown, i: number): HumanArmTrajectoryModel.IContext => {
        const from: number = terminal + i * direction;
        const k: number = from + direction;
        const local: HumanArmTrajectoryModel.IContext = subcontext([from, k], false);
        local.times = [0, Math.abs(c.times[k]! - c.times[from]!)];
        local.speed = (): number => c.speed((c.times[k]! + c.times[from]!) / 2);
        return local;
      },
    );
    // Each disconnected component gets an independent continuation.
    for (const end of HumanArmContactConfigurations(members)) {
      const at: number[][][] = end.map((q: number[], a: number): number[][] => [
        point.rest[a]!,
        q,
        point.back[a]!,
      ]);
      if (HumanArmTrajectoryEvaluate(point, at).worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) continue;
      // Try a Hermite span with the original adjoining physical rates.
      // Exact frame sites and swept intervals decide how much can be taken
      // directly; only the remainder needs scored swivels or a local solve.
      const curve: number[][][] = endpointCurve(c, x, end, frames);
      const inspected: HumanArmTrajectoryModel.IEvaluation = HumanArmTrajectoryEvaluate(curveContext, curve);
      // A frame of a held contact keeps the hand's frame its site asks
      // (`keeps`), or the span fails there.
      const firstFailure: number = frames.findIndex(
        (_: number, i: number): boolean =>
          inspected.failing[i]! ||
          curve.some((arm: number[][], a: number): boolean => {
            const q: number[] = arm[i]!;
            return (
              HumanArmTrajectoryModel.ranged(c, a, q).some(
                (angle: number, d: number): boolean => angle !== q[d],
              ) || !keeps(a, frames[i]!, q)
            );
          }),
      );
      const prefix: number =
        firstFailure < 0 ? frames.length : Math.max(1, firstFailure);
      for (const count of prefix === 1 ? [1] : [prefix, 1]) {
        const path: number[][][] = curve.map((arm: number[][]): number[][] =>
          arm.slice(0, count),
        );
        if (count === frames.length) {
          path.forEach((arm: number[][], a: number): void => {
            for (let i: number = 0; i + 1 < count; ++i)
              x[a]![frames[i]!] = arm[i]!;
          });
          return boundary;
        }
        let join: number | undefined;
        let best: number = Infinity;
        let approach: number = 0;
        for (
          let k: number = terminal + count * direction;
          direction * (k - other) <= 0;
          k += direction
        ) {
          const from: number = k - direction;
          const local: HumanArmTrajectoryModel.IContext = intervals[(from - terminal) * direction]!;
          const last: number[][] = path.map(
            (arm: number[][]): number[] => arm[arm.length - 1]!,
          );
          const joined: number[][][] = last.map(
            (q: number[], a: number): number[][] => [q, x[a]![k]!],
          );
          if (direction * (k - boundary) >= 0) {
            const meeting: HumanArmTrajectoryModel.IEvaluation = HumanArmTrajectoryEvaluate(local, joined);
            if (meeting.worst.value <= HUMAN_ARM_TRAJECTORY_TOLERANCE) {
              const speed: number = fastest(c, from, k, meeting.placed);
              if (speed < best) {
                best = speed;
                join = k;
              }
              // A join no faster than either adjacent natural step introduces
              // no new speed peak. Otherwise keep searching the admitted span
              // for the lowest-speed admissible seam.
              const next: number = k + direction;
              const departure: number =
                next >= 0 && next < c.n
                  ? fastest(
                      c,
                      k,
                      next,
                      previous.placed.map(
                        (
                          arm: IAutoMovieMotionHumanArmGeometry.IPlaced[],
                        ): IAutoMovieMotionHumanArmGeometry.IPlaced[] => [
                          arm[k]!,
                          arm[next]!,
                        ],
                      ),
                    )
                  : 0;
              if (speed <= Math.max(approach, departure)) break;
            }
          }
          // A held contact whose frame no clear swivel keeps ends the
          // continuation there: no other step may turn the hand off it.
          let unpinned: boolean = false;
          const seed: number[][][] = last.map(
            (q: number[], a: number): number[][] => {
              const circle: number[] | undefined =
                HumanArmTrajectoryContactCircle(c, a, k, q, from)[0];
              if (circle !== undefined) return [q, circle];
              const site: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
              if (site === undefined || site.on !== undefined)
                return [q, x[a]![k]!];
              if (site.rotation !== undefined) unpinned = true;
              const placed: ReturnType<typeof placeHumanArm> =
                placeHumanArm(
                  c.setups[a]!,
                  c.frames[a]![k]!,
                  q,
                  false,
                );
              const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
                site.point,
                HumanArmTrajectoryPairs.pad(placed, site.contact),
              );
              const step: number[] = solveHumanArmDifferentialStep(
                c.setups[a]!,
                c.frames[a]![k]!,
                q,
                site.contact,
                error,
              );
              return [
                q,
                HumanArmTrajectoryModel.ranged(
                  c,
                  a,
                  q.map((v: number, d: number): number => v + step[d]!),
                ),
              ];
            },
          );
          if (unpinned) break;
          let tracked: number[][][] = seed;
          let measured: HumanArmTrajectoryModel.IEvaluation = HumanArmTrajectoryEvaluate(local, seed);
          if (measured.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
            const fit: ReturnType<typeof HumanArmOptimiser.optimise> =
              HumanArmOptimiser.optimise(local, seed);
            if (fit.evaluation.worst.value > HUMAN_ARM_TRAJECTORY_TOLERANCE) break;
            tracked = fit.x;
            measured = fit.evaluation;
          }
          // A swivel or a local solve may trade the hand's frame; a held
          // contact's frame it turns off (`keeps`) ends the span.
          if (
            tracked.some(
              (arm: number[][], a: number): boolean => !keeps(a, k, arm[1]!),
            )
          )
            break;
          approach = fastest(c, from, k, measured.placed);
          tracked.forEach((arm: number[][], a: number): void => {
            path[a]!.push(arm[1]!);
          });
        }
        if (join !== undefined) {
          const count: number = Math.abs(join - terminal);
          path.forEach((arm: number[][], a: number): void => {
            for (let j: number = 0; j < count; ++j)
              x[a]![terminal + j * direction] = arm[j]!;
          });
          return join;
        }
      }
    }
    return undefined;
  }
  const last: number = first + length - 1;
  const joined: number | undefined = follow(first, held[0]!, last);
  if (
    joined === undefined ||
    follow(last, held[held.length - 1]!, joined) === undefined
  )
    return trajectory;
  const candidate: HumanArmTrajectoryLaid.IAdmitted =
    HumanArmTrajectoryLaid.readmit(
      trajectory,
      x.map((arm: number[][], a: number) =>
        arm.map(
          (
            q: number[],
            k: number,
          ): IAutoMovieMotionHumanArmClearance.IArm | undefined =>
            k >= held[0]! && k <= held[held.length - 1]!
              ? decodeHumanArm(c.setups[a]!, q)
              : undefined,
        ),
      ),
      tempo,
    );
  return candidate.admitted ? candidate : trajectory;
}

/*
 * How far, degrees, an arm's hand at a frame turns off the rotation its site
 * asks.
 */
function turned(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  site: HumanArmTrajectoryModel.ISite,
  q: readonly number[],
): number {
  return HumanArmTrajectoryPairs.angle(
    resolveHumanArmChain(c.setups[a]!, c.frames[a]![k]!, q).hand,
    site.rotation!,
  );
}

/*
 * Sample one Hermite segment, matching the source's adjacent coordinate rates
 * in seconds.
 */
function endpointCurve(
  c: HumanArmTrajectoryModel.IContext,
  x: readonly number[][][],
  endpoint: readonly number[][],
  frames: readonly number[],
): number[][][] {
  const left: number = frames[0]!;
  const right: number = frames[frames.length - 1]!;
  const direction: number = Math.sign(right - left);
  const prior: number = Math.max(0, Math.min(c.n - 1, left - direction));
  const before: number = Math.max(0, right - 1);
  const after: number = Math.min(c.n - 1, right + 1);
  const span: number = c.times[right]! - c.times[left]!;
  return x.map((arm: number[][], a: number): number[][] => {
    const q: number[] = endpoint[a]!;
    const r: number[] = arm[right]!;
    const startRate: number[] = q.map((_: number, d: number): number =>
      left === prior
        ? 0
        : (arm[left]![d]! - arm[prior]![d]!) /
          (c.times[left]! - c.times[prior]!),
    );
    const endRate: number[] = r.map(
      (_: number, d: number): number =>
        (arm[after]![d]! - arm[before]![d]!) /
        (c.times[after]! - c.times[before]!),
    );
    return frames.map((k: number): number[] => {
      if (k === left) return q;
      if (k === right) return r;
      const share: number = (c.times[k]! - c.times[left]!) / span;
      return q.map((angle: number, d: number): number =>
        AutoMovieEngineMath.cubicHermiteValue(
          angle,
          startRate[d]!,
          r[d]!,
          endRate[d]!,
          span,
          share,
        ),
      );
    });
  });
}

/*
 * Peak native probe speed across one tested transition in either direction.
 */
function fastest(
  c: HumanArmTrajectoryModel.IContext,
  from: number,
  to: number,
  placed: readonly (readonly IAutoMovieMotionHumanArmGeometry.IPlaced[])[],
): number {
  let distance: number = 0;
  placed.forEach(
    (
      arm: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
      a: number,
    ): void => {
      for (const probe of HUMAN_ARM_TRAJECTORY_SPEED) {
        const delta: IAutoMovieVector3 = readHumanArmTravelStep(
          c.frames[a]![from]!,
          c.frames[a]![to]!,
          arm[0]!.probes[probe]![0],
          arm[1]!.probes[probe]![0],
        );
        distance = Math.max(distance, AutoMovieEngineVector3.length(delta));
      }
    },
  );
  return distance / Math.abs(c.times[to]! - c.times[from]!);
}
