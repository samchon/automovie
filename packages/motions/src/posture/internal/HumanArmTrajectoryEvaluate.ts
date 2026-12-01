import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_SURFACE_PROBE } from "./HUMAN_ARM_SURFACE_PROBE";
import { placeHumanArm } from "./placeHumanArm";
import { HumanArmSurfaceLift } from "./HumanArmSurfaceLift";
import type { HumanArmTrajectoryHalfStep } from "./HumanArmTrajectoryHalfStep";
import { HumanArmTrajectoryLimits } from "./HumanArmTrajectoryLimits";
import { HumanArmTrajectoryMaterialSweep } from "./HumanArmTrajectoryMaterialSweep";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import { HumanArmTrajectoryRangeExcess } from "./HumanArmTrajectoryRangeExcess";
import { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import { HUMAN_ARM_TRAJECTORY_ACCELERATION } from "./HUMAN_ARM_TRAJECTORY_ACCELERATION";
import { HUMAN_ARM_TRAJECTORY_CHECK } from "./HUMAN_ARM_TRAJECTORY_CHECK";
import { HUMAN_ARM_TRAJECTORY_LENGTH } from "./HUMAN_ARM_TRAJECTORY_LENGTH";
import { HUMAN_ARM_TRAJECTORY_LIFT } from "./HUMAN_ARM_TRAJECTORY_LIFT";
import { HUMAN_ARM_TRAJECTORY_PATH } from "./HUMAN_ARM_TRAJECTORY_PATH";
import { HUMAN_ARM_TRAJECTORY_ROTATION } from "./HUMAN_ARM_TRAJECTORY_ROTATION";
import { HUMAN_ARM_TRAJECTORY_SITE } from "./HUMAN_ARM_TRAJECTORY_SITE";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "./HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HUMAN_ARM_TRAJECTORY_TOUCH } from "./HUMAN_ARM_TRAJECTORY_TOUCH";
import { readHumanArmTravelStep } from "./readHumanArmTravelStep";
import { nameArmTrajectoryPair } from "./nameArmTrajectoryPair";
import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import { HumanArmTrajectoryOverlap } from "./HumanArmTrajectoryOverlap";
import { humanArmSwingRadius } from "./HumanArmTrajectoryInvalid";
import type { IHumanArmSurfaceLiftReading } from "./IHumanArmSurfaceLiftReading";

/*
 * The objective and the constraints' violations of an arms' trajectory at an
 * iterate (`HumanArmTrajectoryModel.evaluate`, which states the terms).
 *
 * The motion terms (the accelerations, the steps and their speeds, the sites
 * and the task points) are read at every waypoint. The clearance is read at the
 * read waypoints (`contact`, an optimiser's knots, or every waypoint), each
 * pair at the waypoint (`HumanArmTrajectoryPairs.deepest`), and over each
 * interval to the next read waypoint every collider probe's trajectory through every
 * frame between, each frame step its own sweep (`HumanArmTrajectorySweep.links`:
 * the collider probes under their parts' cast hulls, TrajOpt's hulls of
 * consecutive poses): a reading that admits the trajectory there admits it at
 * every instant between, so no finer reading follows (trajopt reads its
 * timesteps and the casts between them, each subdivided cast its own contact,
 * and nothing finer). The trajectory between waypoints is read with the waypoints'
 * own collision model, the arm's colliders, as TrajOpt's continuous term casts
 * the same active links' geometry its discrete term reads
 * (`CastCollisionEvaluator`, tesseract-robotics/trajopt
 * trajopt/src/collision_terms.cpp lines 976-1000 and 1050-1136 at commit
 * 23335de0a6828163cebdd165dd440403a96d2dd7, Apache-2.0).
 *
 * A reading of an iterate that differs from an earlier one's only at some
 * waypoints (`kept`: a laid trajectory's detour round, or an optimiser's trial that
 * leaves some knots as they were) takes the earlier reading's arm placement at
 * every waypoint it does not name, and its pairs and crossings at those read
 * waypoints. An arm without native material encounters also keeps a sweep
 * whose interval and adjoining waypoints did not change. A native encounter
 * depends on the full minimum-jerk curve and shares its sweep array with the
 * interval's chord readings. Rebuild both there to report every term in the
 * same order as a whole reading.
 * Parameter c: The context.
 * Parameter x: Each arm's coordinates at each waypoint.
 * Parameter kept: An earlier reading of the same context and the waypoints whose
 * coordinates changed since it (`laid[k]` true), every other waypoint's
 * coordinates being those that reading read; absent, every waypoint is read.
 * Parameter contact: The waypoints the clearance is read at, `contact[k]` true: an
 * optimiser's knots; absent, every waypoint.
 * Parameter fixed: The already placed immutable endpoints of a still solve.
 * Returns: The arms placed, the objective, the summed violation and the worst
 * one past its slack, with the pairs, sweeps and crossings the reading found
 * and the waypoints that take part in a violation past the tolerance.
 */
export function HumanArmTrajectoryEvaluate(
  c: HumanArmTrajectoryModel.IContext,
  x: readonly (readonly number[])[][],
  kept?: IHumanArmTrajectoryEvaluateKept,
  contact?: readonly boolean[],
  fixed?: FixedPlacements,
): HumanArmTrajectoryModel.IEvaluation {
  // Whether a waypoint's clearance is read.
  function reads(k: number): boolean {
    return contact === undefined || contact[k] === true;
  }
  // Whether a waypoint's reading is the earlier one's.
  function same(k: number): boolean {
    return kept !== undefined && kept.laid[k] !== true;
  }
  // Whether every waypoint of a window is the earlier reading's.
  function unchanged(from: number, to: number): boolean {
    if (kept === undefined) return false;
    for (let g: number = Math.max(0, from); g <= Math.min(c.n - 1, to); ++g)
      if (!same(g)) return false;
    return true;
  }
  // Each read waypoint's next read waypoint.
  const following: number[] = new Array<number>(c.n).fill(-1);
  {
    let last: number = -1;
    for (let k: number = 0; k < c.n; ++k) {
      if (!reads(k)) continue;
      if (last >= 0) following[last] = k;
      last = k;
    }
  }
  // Every waypoint places the arm with its collider probes: the pairs read
  // them at the read waypoints and the sweeps their trajectories through every
  // waypoint between, whose rows take the Jacobians there.
  const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[][] = x.map(
    (
      arm: readonly (readonly number[])[],
      a: number,
    ): IAutoMovieMotionHumanArmGeometry.IPlaced[] =>
      arm.map(
        (
          v: readonly number[],
          k: number,
        ): IAutoMovieMotionHumanArmGeometry.IPlaced =>
          // An earlier placement serves where it holds the collider probes.
          fixed?.[a]?.[k] ??
          (same(k) &&
          kept!.reading.placed[a]![k]!.probes.length > HUMAN_ARM_SURFACE_PROBE
            ? kept!.reading.placed[a]![k]!
            : placeHumanArm(c.setups[a]!, c.frames[a]![k]!, v, true)),
      ),
  );
  // A native material encounter can change when a remote knot changes the
  // curve's derivatives. Its rows join the chord rows later in this reading.
  function sameInterval(a: number, k: number): boolean {
    return (
      (c.material?.parts[a] ?? -1) < 0 && unchanged(k - 1, following[k]! + 1)
    );
  }
  // The arm on the way from read waypoint `k` to its neighbour `n`: every
  // frame between and the neighbour, the trajectory's swept readings read it by.
  function nearOf(
    a: number,
    k: number,
    n: number,
  ): HumanArmTrajectoryHalfStep.INear {
    const path: HumanArmTrajectoryHalfStep.IStep[] = [];
    const step: number = n > k ? 1 : -1;
    for (let g: number = k + step; ; g += step) {
      path.push({ at: g, placed: placed[a]![g]! });
      if (g === n) break;
    }
    return {
      at: n,
      placed: placed[a]![n]!,
      path,
    };
  }
  let objective: number = 0;
  let violation: number = 0;
  let worst: HumanArmTrajectoryModel.IWorst = {
    value: 0,
    what: "",
    axis: "region",
    at: 0,
    term: "",
  };
  // The worst of every term but the speed (`HumanArmTrajectoryModel.IEvaluation.placement`).
  let placement: HumanArmTrajectoryModel.IWorst = worst;
  // A clearance miss refuses past its allowance, which keeps a margin below
  // the audit's own skin (`HUMAN_ARM_TRAJECTORY_SKIN`).
  // The waypoint the loop below reads, where a violation noted is placed.
  let here: number = 0;
  const pairs: HumanArmTrajectoryModel.IEvaluation["pairs"] = x.map(
    (): HumanArmTrajectoryModel.IEvaluation["pairs"][number] => [],
  );
  const swept: HumanArmTrajectoryModel.IEvaluation["swept"] = x.map(
    (): HumanArmTrajectoryModel.IEvaluation["swept"][number] => [],
  );
  const lifts: HumanArmTrajectoryModel.IEvaluation["lifts"] = x.map(
    (): HumanArmTrajectoryModel.IEvaluation["lifts"][number] => [],
  );
  const crossing: HumanArmTrajectoryModel.IEvaluation["crossing"] = [];
  const failing: boolean[] = new Array<boolean>(c.n).fill(false);
  // The last waypoint of the interval `here` starts that the violation noted
  // is read over; -1 for a reading at `here` alone.
  let interval: number = -1;
  // A term's refusal axis: a speed asks for time, a task point names its
  // target, every other term the region.
  function note(
    v: number,
    term: HumanArmTrajectoryEvaluateNoteTerm,
    what: () => string,
    slack: number = 0,
  ): void {
    if (v <= 0) return;
    violation += v;
    // What else bears at this waypoint, read when a site is missed there:
    // the term that keeps the hand off its site.
    if (
      term !== "site" &&
      term !== "limit" &&
      v - slack > (bearing[here]?.value ?? -Infinity)
    )
      bearing[here] = { value: v - slack, what };
    if (v - slack > HUMAN_ARM_TRAJECTORY_TOLERANCE) {
      failing[here] = true;
      if (interval >= 0) failing[interval] = true;
    }
    const over: boolean = v - slack > worst.value;
    const placing: boolean = term !== "speed" && v - slack > placement.value;
    if (!over && !placing) return;
    const noted: HumanArmTrajectoryModel.IWorst = {
      value: v - slack,
      what: what(),
      at: here,
      term,
      axis:
        term === "speed" ? "duration" : term === "limit" ? "target" : "region",
    };
    if (over) worst = noted;
    if (placing) placement = noted;
  }
  const bearing: (IBearing | undefined)[] = [];
  const n: number = c.n;
  const times: readonly number[] = c.times;
  x.forEach((arm: readonly (readonly number[])[], a: number): void => {
    // A still configuration's waypoints are smoothed among themselves
    // only: its ends are not part of it.
    for (let k: number = c.still ? 2 : 0; k < (c.still ? n - 2 : n); ++k)
      for (const d of c.free[a]!) {
        // An end's neighbour beyond it: the trajectory beyond a stretch
        // (`HumanArmTrajectoryModel.IContext.beyond`), or the end itself.
        const after: readonly number[] | undefined =
          k === n - 1 ? c.beyond?.after?.[a] : undefined;
        const before: readonly number[] | undefined =
          k === 0 ? c.beyond?.before?.[a] : undefined;
        const acc: number =
          (after === undefined ? arm[Math.min(n - 1, k + 1)]! : after)[d]! -
          2 * arm[k]![d]! +
          (before === undefined ? arm[Math.max(0, k - 1)]! : before)[d]!;
        objective += HUMAN_ARM_TRAJECTORY_ACCELERATION * acc * acc;
      }
    // A still configuration drawn to its anchor.
    const anchor: readonly number[] | undefined = c.anchor?.[a];
    if (anchor !== undefined)
      for (let k: number = 1; k + 1 < n; ++k)
        for (const d of c.free[a]!) {
          const off: number = arm[k]![d]! - anchor[d]!;
          objective += HUMAN_ARM_TRAJECTORY_ACCELERATION * off * off;
        }
    for (let k: number = 0; k + 1 < n; ++k) {
      here = k;
      interval = k + 1;
      // A probe's travel is read against the arm's own base, so a carried
      // body's travel is never charged to the arm (`readHumanArmTravelStep`).
      function travel(p: number): number {
        return (
          1000 *
          AutoMovieEngineVector3.length(
            readHumanArmTravelStep(
              c.frames[a]![k]!,
              c.frames[a]![k + 1]!,
              placed[a]![k]!.probes[p]![0],
              placed[a]![k + 1]!.probes[p]![0],
            ),
          )
        );
      }
      const dt: number = times[k + 1]! - times[k]!;
      const limit: number = HumanArmTrajectoryModel.stepLimit(c, k);
      for (const p of c.still ? [] : HUMAN_ARM_TRAJECTORY_SPEED) {
        const step: number = travel(p);
        // The path objective uses the elbow and wrist, whose travel also
        // bounds speed. Read every contributing probe just once.
        if (HUMAN_ARM_TRAJECTORY_PATH.includes(p))
          objective += HUMAN_ARM_TRAJECTORY_LENGTH * step * step;
        note(
          step - limit,
          "speed",
          () =>
            `probe ${p} moves ${(step / dt / 1000).toFixed(2)} m/s at ${times[k]!.toFixed(3)} s`,
        );
      }
      // The collider probes swept from a read waypoint to the next.
      const next: number = following[k]!;
      const sweeps: HumanArmTrajectorySweep.ISwept[] =
        c.still || !reads(k) || next < 0
          ? []
          : sameInterval(a, k)
            ? kept!.reading.swept[a]![k]!
            : ((): HumanArmTrajectorySweep.ISwept[] => {
                const near: HumanArmTrajectoryHalfStep.INear = nearOf(
                  a,
                  k,
                  next,
                );
                return HumanArmTrajectorySweep.links(c, a, k, placed[a]!, near);
              })();
      swept[a]![k] = sweeps;
      for (const sweep of sweeps) {
        const short: number = 1000 * (sweep.lower - sweep.clear);
        // Placed over the trajectory's nearest step.
        here = sweep.from;
        interval = sweep.other;
        note(
          short,
          "swept",
          () =>
            `${nameArmTrajectoryPair(c, a, k, sweep.probe, sweep.shape)} swept ${short.toFixed(1)} mm deep after ${times[sweep.from]!.toFixed(3)} s`,
        );
      }
      here = k;
    }
    interval = -1;
    for (let k: number = 1; k < n; ++k) {
      if (!HumanArmTrajectoryModel.inner(c, k)) continue;
      here = k;
      // The ranges at every frame, the trajectory between knots included.
      note(
        HumanArmTrajectoryRangeExcess(c, a, arm[k]!, humanArmSwingRadius(c, a)),
        "range",
        () => `a coordinate out of its range at ${times[k]!.toFixed(3)} s`,
      );
      const site: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
      if (site !== undefined) {
        const at: HumanArmTrajectoryPairs.ILocated =
          HumanArmTrajectoryPairs.located(
            c,
            (arm: number): IAutoMovieMotionHumanArmGeometry.IPlaced =>
              placed[arm]![k]!,
            a,
            k,
            site,
          );
        const contact: IAutoMovieVector3 = HumanArmTrajectoryPairs.pad(
          placed[a]![k]!,
          site.contact,
        );
        const off: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.subtract(contact, at.point),
          1000,
        );
        const normal: IAutoMovieVector3 | undefined = at.normal;
        const across: number =
          normal === undefined ? 0 : AutoMovieEngineVector3.dot(off, normal);
        const slide: number = AutoMovieEngineVector3.length(
          normal === undefined
            ? off
            : AutoMovieEngineVector3.subtract(
                off,
                AutoMovieEngineVector3.scale(normal, across),
              ),
        );
        // Keep the site's height on its authored side of the touched solid.
        const surface: IHumanArmSurfaceLiftReading | undefined =
          HumanArmSurfaceLift(at, contact);
        lifts[a]![k] = surface;
        const lift: number = 1000 * (surface?.metres ?? 0);
        note(
          slide - 1000 * site.disc,
          "site",
          () =>
            `the hand ${slide.toFixed(1)} mm off its site along the surface at ${times[k]!.toFixed(3)} s, beyond the region's ${(1000 * site.disc).toFixed(0)} mm`,
        );
        objective += HUMAN_ARM_TRAJECTORY_SITE * slide * slide;
        // A touch is met exactly (`HUMAN_ARM_TRAJECTORY_TOUCH`): its whole miss, across the
        // surface and along it, past that fails the waypoint.
        if (site.touch === true) {
          const miss: number = AutoMovieEngineVector3.length(off);
          if (miss > HUMAN_ARM_TRAJECTORY_TOUCH)
            note(
              miss,
              "site",
              () =>
                `the hand ${miss.toFixed(3)} mm off its touch at ${times[k]!.toFixed(3)} s`,
              HUMAN_ARM_TRAJECTORY_TOUCH - HUMAN_ARM_TRAJECTORY_TOLERANCE,
            );
        }
        note(
          -lift,
          "lift",
          () =>
            `the hand ${(-lift).toFixed(1)} mm inside its site at ${times[k]!.toFixed(3)} s`,
        );
        objective += HUMAN_ARM_TRAJECTORY_LIFT * lift * lift;
        for (const limit of HumanArmTrajectoryLimits(
          site,
          at,
          placed[a]![k]!,
          c.frames[a]![k]!,
        ))
          note(
            limit.distance - limit.allowance,
            "limit",
            () =>
              `a task point ${limit.distance.toFixed(1)} mm off its asked place at ${times[k]!.toFixed(3)} s`,
          );
        if (site.rotation !== undefined) {
          // Read off the asked rotation turned by the hand's twist about the
          // site's free axis, where it has one (`HumanArmTrajectoryPairs.held`).
          const turned: number = HumanArmTrajectoryPairs.angle(
            HumanArmTrajectoryPairs.held(at, site, placed[a]![k]!.hand)!,
            placed[a]![k]!.hand,
          );
          objective += HUMAN_ARM_TRAJECTORY_ROTATION * turned * turned;
          // A site that declares its contact's freedom holds the hand's frame
          // in every other turn (`HumanArmTrajectoryTerms.TURN`): a turn past it fails the waypoint,
          // read where it moves the hand's far end, a hand's length out, so
          // its excess is in the model's millimetres and is refused exactly
          // past `HumanArmTrajectoryTerms.TURN`. A site with no declared freedom only weighs its
          // turn in the objective above, as the arm's comfort may trade it.
          // A site that rides another arm takes that arm's turn and is not
          // held here.
          if (
            site.freedom !== undefined &&
            site.on === undefined &&
            turned > AutoMovieEngineRomTolerance
          ) {
            const lever: number =
              (1000 * c.setups[a]!.body.measure.hand * Math.PI) / 180;
            note(
              lever * turned,
              "site",
              () =>
                `the hand turned ${turned.toFixed(2)}° off its site's attitude at ${times[k]!.toFixed(3)} s`,
              lever * AutoMovieEngineRomTolerance -
                HUMAN_ARM_TRAJECTORY_TOLERANCE,
            );
          }
        }
      }
      // Only the pairs the merit and the convex model can use are read
      // exactly (`HumanArmTrajectoryPairs.CUT`). A waypoint's pairs are a
      // function of its own placement, so they are the earlier reading's
      // wherever the waypoint is.
      const known:
        | HumanArmTrajectoryModel.IEvaluation["pairs"][number][number]
        | undefined = same(k) ? kept!.reading.pairs[a]![k] : undefined;
      const deepest: HumanArmTrajectoryPairs.IPair[] = !reads(k)
        ? []
        : (known?.deepest ??
          HumanArmTrajectoryPairs.deepest(
            c,
            a,
            k,
            placed[a]![k]!,
            HUMAN_ARM_TRAJECTORY_CHECK,
          ));
      const embedded: HumanArmTrajectoryOverlap.IEmbedded[] =
        known?.embedded ??
        (reads(k)
          ? HumanArmTrajectoryOverlap.embedded(
              c,
              a,
              k,
              placed[a]![k]!,
              HUMAN_ARM_TRAJECTORY_CHECK,
            )
          : []);
      pairs[a]![k] = { deepest, embedded };
      for (const pair of deepest) {
        note(
          pair.short,
          "probe",
          () =>
            `${nameArmTrajectoryPair(c, a, k, pair.probe, pair.shape)} ${pair.short.toFixed(1)} mm deep at ${times[k]!.toFixed(3)} s`,
          HUMAN_ARM_TRAJECTORY_SKIN,
        );
        // A declared rest is drawn to where its segments meet.
        if (pair.rested)
          objective += HUMAN_ARM_TRAJECTORY_LIFT * pair.short * pair.short;
      }
      for (const pair of embedded) {
        note(
          pair.short,
          "embedded",
          () =>
            `the body's ${pair.bone} ${pair.short.toFixed(1)} mm inside the arm's ${pair.shape.bone} at ${times[k]!.toFixed(3)} s`,
          HUMAN_ARM_TRAJECTORY_SKIN,
        );
        if (pair.rested)
          objective += HUMAN_ARM_TRAJECTORY_LIFT * pair.short * pair.short;
      }
    }
    if (!c.still && (c.material?.parts[a] ?? -1) >= 0) {
      for (let k: number = 0; k + 1 < n; ++k) {
        const next: number = following[k]!;
        if (!reads(k) || next < 0) continue;
        const material: HumanArmTrajectorySweep.ISwept[] =
          HumanArmTrajectoryMaterialSweep(
            c,
            a,
            k,
            next,
            placed[a]![k]!,
            placed[a]![next]!,
            pairs[a]!,
            x[a]!,
          );
        here = k;
        interval = next;
        for (const sweep of material) {
          swept[a]![k]!.push(sweep);
          const short: number = 1000 * (sweep.lower - sweep.clear);
          note(
            short,
            "swept",
            () =>
              `${nameArmTrajectoryPair(c, a, k, sweep.probe, sweep.shape)} swept ${short.toFixed(1)} mm deep after ${times[k]!.toFixed(3)} s`,
          );
        }
      }
      interval = -1;
    }
  });
  if (x.length === 2)
    for (let k: number = 1; k < n; ++k) {
      if (!HumanArmTrajectoryModel.inner(c, k)) continue;
      crossing[k] =
        (same(k) ? kept!.reading.crossing[k] : undefined) ??
        (reads(k)
          ? HumanArmTrajectoryOverlap.crossing(
              c,
              k,
              placed[0]![k]!,
              placed[1]![k]!,
              HUMAN_ARM_TRAJECTORY_CHECK,
            )
          : []);
      for (const pair of crossing[k]!) {
        here = k;
        note(
          pair.short,
          "crossing",
          () =>
            `probe ${pair.probe} of the ${pair.a === 0 ? "first" : "second"} arm ${pair.short.toFixed(1)} mm inside the other's ${pair.bone} at ${times[k]!.toFixed(3)} s`,
          HUMAN_ARM_TRAJECTORY_SKIN,
        );
        if (pair.rested)
          objective += HUMAN_ARM_TRAJECTORY_LIFT * pair.short * pair.short;
      }
    }
  // A missed site or task point names what kept the hand off it: an
  // obstacle, a speed or another arm, as read at the same waypoint.
  function held(
    w: HumanArmTrajectoryModel.IWorst,
  ): HumanArmTrajectoryModel.IWorst {
    const by: IBearing | undefined =
      w.term === "site" || w.term === "limit" ? bearing[w.at] : undefined;
    return by === undefined
      ? w
      : { ...w, what: `${w.what}, held off by ${by.what()}` };
  }
  return {
    placed,
    objective,
    violation,
    worst: held(worst),
    placement: held(placement),
    pairs,
    lifts,
    swept,
    crossing,
    failing,
  };
}

/*
 * The alternatives of `HumanArmTrajectoryEvaluateNoteTerm`'s site.
 */
type HumanArmTrajectoryEvaluateNoteTerm =
  | "speed"
  | "range"
  | "swept"
  | "site"
  | "lift"
  | "limit"
  | "probe"
  | "embedded"
  | "crossing";

/*
 * The record of `IHumanArmTrajectoryEvaluateKept`'s site.
 */
type IHumanArmTrajectoryEvaluateKept = {
  reading: HumanArmTrajectoryModel.IEvaluation;
  laid: readonly boolean[];
};

/*
 * Placements of immutable waypoints, indexed by arm and waypoint.
 */
type FixedPlacements = readonly (readonly (
  | IAutoMovieMotionHumanArmGeometry.IPlaced
  | undefined
)[])[];

/*
 * The strongest reading other than a site's at one waypoint: its excess,
 * millimetres or coordinate units, and its words.
 */
interface IBearing {
  /*
   * The excess past its slack.
   */
  value: number;

  /*
   * Its words, read only for a refusal.
   */
  what: () => string;
}
