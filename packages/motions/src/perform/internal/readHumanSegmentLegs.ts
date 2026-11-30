import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanArmCourse } from "../../compose/internal/AutoMovieMotionHumanArmCourse";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanSegmentOverlay } from "./HumanSegmentOverlay";

/*
 * The legs' continuation seeds of a displayed second, under every name the
 * read's leaf fits a leg by: the plain leaf's (`leaf::<leg>`) and each leaf
 * under the running overlays, named by their ordinals in placement order
 * (`HumanSegmentOverlay.overlaid`), every subset of them since a fading overlay
 * keeps both the leaf with it and the one without. The seeds are the plan's leg
 * chain at the second (`IAutoMovieMotionHumanSegment.IPrepared.legs`, made by
 * `readHumanSegmentLegs.chain` once the performance is prepared; none
 * before), for every leg the read gives a goal, free, planted or in contact
 * alike. A leg is only continued from them, never placed at them: its fit
 * refines the seed within one swivel step to the seed's tolerance and takes
 * the closed-form root nearest it where the goal turns the foot (on another
 * branch where the seed's has no legal one), so a foot whose goal asks no turn
 * still takes the swivel its own score chooses, now in the basin the chain
 * keeps. The swivel sweep runs at the chain's knots in preparation, never in a
 * sample: the per-frame two-bone solve of ozz-animation's `IKTwoBoneJob`
 * (744eb9d, `src/animation/runtime/ik_two_bone_job.cc`), which takes the knee's
 * pole from the prepared animation instead of searching for it.
 * Parameter person: The person.
 * Parameter segment: The action.
 * Parameter t: Film seconds.
 * Parameter local: The action's plan second of `t`.
 * Parameter limbs: The read's limb goals, which tell which legs are fitted.
 * Returns: The legs' seeds by fit name.
 */
export function readHumanSegmentLegs(
  person: IAutoMovieMotionHumanSegment.IPerson,
  segment: IAutoMovieMotionHumanSegment,
  t: number,
  local: number,
  limbs: IAutoMovieMotionHumanPosture["limbs"],
): Map<string, IAutoMovieSwivelSeed> {
  // Only a goaled leg takes a seed (below): with none at this second the
  // plan's chain is not read, so none of its frames is fitted for nothing.
  const out: Map<string, IAutoMovieSwivelSeed> = new Map();
  if (
    segment.prepared === undefined ||
    (limbs.leftLeg === undefined && limbs.rightLeg === undefined)
  )
    return out;
  const chain: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
    segment.prepared.legs(local);
  if (chain.size === 0) return out;
  const ordinals: number[] =
    person.overlays.length === 0
      ? []
      : HumanSegmentOverlay.running(person, t).map(
          (overlay: IAutoMovieMotionHumanSegment.IOverlay): number =>
            person.overlays.indexOf(overlay),
        );
  for (let mask: number = 0; mask < 1 << ordinals.length; ++mask) {
    const tag: string = ordinals
      .filter((_: number, i: number): boolean => (mask & (1 << i)) !== 0)
      .join(",");
    for (const [limb, seed] of chain)
      if (limbs[limb] !== undefined) out.set(`leaf:${tag}:${limb}`, seed);
  }
  return out;
}

/*
 * The plan-level leg chain the display's legs continue.
 */
export namespace readHumanSegmentLegs {
  /*
   * A plan's leg chain: the legs' seeds at knots on the plan's frame grid
   * (`AutoMovieMotionHumanArmCourse.STEP`), the first knot fitted cold and each
   * later one continuing the knot before it, so each knot takes the closed-form
   * root on the branch the knot before chose and refines only where that root
   * is illegal (Tolani, Goswami and Badler 2000, section 3.2.4, the feasible
   * swivel nearest the desired one): the branch is chosen once per knot, the
   * temporal coherence a display keeps a knee's side by. Between two knots on
   * the same branch the continuous swivel angle (Tolani, Goswami and Badler
   * 2000, section 3) is joined by a quintic carrying each knot's swivel,
   * velocity and acceleration, the minimum-jerk form of Flash and Hogan 1985,
   * so the swivel is C² across the knots; across a branch change, or where a
   * leg has no seed at one of the two knots, a second takes the knot at or
   * before it. The chain reads the plan's own leg goals alone. It is prepared
   * once, every knot fitted in order from the plan's start, when the
   * performance is prepared (`IAutoMovieMotionHumanSegment.IPrepared.legs`),
   * and a second is a closed-form evaluation of the prepared knots.
   *
   * A knot stands at every grid frame only where the swivel needs it. The
   * chain is a predictor-corrector continuation with step-length control
   * (Allgower and Georg 1990, "Numerical Continuation Methods", sections 6.1
   * and 9.2): from the last knot it strides over up to `STRIDE` frames, predicts
   * each leg's swivel there by the line through the last two knots, and fits
   * the knot continuing that prediction; the knot stands where the fit lands
   * on the prediction's branch within `ACCEPT` of it, the stride is halved and
   * tried again otherwise, and the next stride follows the error just made,
   * as the controller's `h·(tol/err)^(1/2)` for a second-order predictor. A
   * one-frame stride continues the knot before as the dense chain did. Knots
   * also stand on the frames on either side of each of the plan's events and
   * contact boundaries (`IAutoMovieMotionHumanActionPlan.events`,
   * `contacts`), the instants where a leg's goal may change: AutoKnots'
   * knots at the path's event times, others added only where the bound needs
   * them (Vitenti et al. 2024).
   * Parameter plan: The segment's plan.
   * Parameter body: The performer's body.
   * Returns: Each leg's seed at a plan second.
   */
  export function chain(
    plan: IAutoMovieMotionHumanActionPlan,
    body: IAutoMovieMotionHumanBody,
  ): (
    seconds: number,
  ) => ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> {
    const step: number = AutoMovieMotionHumanArmCourse.STEP;
    const count: number = Math.floor(plan.duration / step + 1e-9) + 1;
    function time(k: number): number {
      return Math.min(plan.duration, k * step);
    }
    function fitted(
      k: number,
      from: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> | undefined,
    ): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> {
      return frame(body, plan.posture(time(k), LEGGED), from);
    }
    const stops: number[] = boundaries(plan, step, count);
    const frames: number[] = [0];
    const knots: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>[] = [
      fitted(0, undefined),
    ];
    let stride: number = 1;
    let stop: number = 0;
    while (frames.at(-1)! < count - 1) {
      const i: number = frames.at(-1)!;
      while (stop < stops.length && stops[stop]! <= i) ++stop;
      const limit: number =
        stop < stops.length ? Math.min(count - 1, stops[stop]!) : count - 1;
      let m: number = Math.max(1, Math.min(stride, limit - i));
      for (;;) {
        const j: number = i + m;
        const predicted: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
          predict(frames, knots, j, step);
        // A one-frame stride continues the knot before, as the dense chain
        // did; a longer one continues the prediction and stands only where
        // the fit confirms it.
        const knot: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
          fitted(j, m === 1 ? knots.at(-1) : predicted);
        const error: number = miss(predicted, knot);
        if (m === 1 || error <= ACCEPT) {
          frames.push(j);
          knots.push(knot);
          stride =
            error === 0
              ? Math.min(STRIDE, 2 * m)
              : Math.max(
                  1,
                  Math.min(
                    STRIDE,
                    Math.floor(
                      m * Math.min(2, 0.9 * Math.sqrt(ACCEPT / error)),
                    ),
                  ),
                );
          break;
        }
        m = Math.max(1, Math.floor(m / 2));
      }
    }
    const seconds: number[] = frames.map(time);
    const rates: ReadonlyMap<AutoMovieHumanLimb, IRates>[] = knots.map(
      (
        _: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
        k: number,
      ): ReadonlyMap<AutoMovieHumanLimb, IRates> =>
        knotRates(knots, seconds, k),
    );
    return (
      at: number,
    ): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> => {
      const clamped: number = Math.min(plan.duration, Math.max(0, at));
      let k: number = 0;
      let high: number = seconds.length - 1;
      while (high - k > 1) {
        const middle: number = (k + high) >> 1;
        if (seconds[middle]! <= clamped + 1e-12) k = middle;
        else high = middle;
      }
      if (seconds[high]! <= clamped + 1e-12) k = high;
      const here: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
        knots[k]!;
      const next:
        | ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>
        | undefined = knots[k + 1];
      if (next === undefined) return here;
      const h: number = seconds[k + 1]! - seconds[k]!;
      const u: number = (clamped - seconds[k]!) / h;
      if (u <= 0) return here;
      const out: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map();
      for (const [limb, seed] of here) {
        const after: IAutoMovieSwivelSeed | undefined = next.get(limb);
        if (after === undefined || after.branch !== seed.branch) {
          out.set(limb, seed);
          continue;
        }
        const a: IRates = rates[k]!.get(limb)!;
        const b: IRates = rates[k + 1]!.get(limb)!;
        out.set(limb, {
          ...seed,
          swivel: quintic(
            seed.swivel,
            a,
            seed.swivel + turn(after.swivel - seed.swivel),
            b,
            h,
            u,
          ),
          // The contact re-aim's start (`IAutoMovieSwivelSeed.aim`), linear
          // between the knots: it only starts the re-aim, whose tolerance
          // decides the result.
          ...(seed.aim === undefined || after.aim === undefined
            ? {}
            : { aim: lerp(seed.aim, after.aim, u) }),
        });
      }
      return out;
    };
  }

  /*
   * The largest stride of the chain, frames (0.27 s on the 1/30 s grid): a
   * bound on how far a linear prediction is trusted (provisional).
   */
  const STRIDE: number = 8;

  /*
   * The largest miss of a confirmed prediction, degrees: a quarter of the step
   * a continued fit refines within (`AutoMovieEngineHingedArmSwivel.STEP`), so
   * a seed read between two knots keeps the fit's optimum well inside the
   * bracket the display's continued fit searches (provisional).
   */
  const ACCEPT: number = AutoMovieEngineHingedArmSwivel.STEP / 4;

  /*
   * The grid frames a knot must stand at: the first frame on or after, and
   * the last on or before, each of the plan's events and contact window
   * boundaries inside the plan, ascending, without the first frame.
   */
  function boundaries(
    plan: IAutoMovieMotionHumanActionPlan,
    step: number,
    count: number,
  ): number[] {
    const shares: number[] = [
      ...plan.events.map((event: IAutoMovieMotionEvent): number => event.share),
      ...plan.contacts.flatMap(
        (window: IAutoMovieMotionHumanContactWindow): number[] => [
          window.from,
          window.to,
        ],
      ),
    ];
    const out: Set<number> = new Set();
    for (const share of shares) {
      if (!(share > 0 && share < 1)) continue;
      const at: number = (share * plan.duration) / step;
      out.add(Math.min(count - 1, Math.max(1, Math.floor(at + 1e-9))));
      out.add(Math.min(count - 1, Math.max(1, Math.ceil(at - 1e-9))));
    }
    return [...out].sort((a: number, b: number): number => a - b);
  }

  /*
   * Each leg's swivel at frame `j` on the line through the last two knots on
   * its branch; the last knot's seed as it is where only one holds the leg.
   */
  function predict(
    frames: readonly number[],
    knots: readonly ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>[],
    j: number,
    step: number,
  ): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> {
    const last: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
      knots.at(-1)!;
    const before:
      | ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>
      | undefined = knots.at(-2);
    const i: number = frames.at(-1)!;
    const p: number | undefined = frames.at(-2);
    const out: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map();
    for (const [limb, seed] of last) {
      const prior: IAutoMovieSwivelSeed | undefined = before?.get(limb);
      out.set(
        limb,
        prior === undefined || p === undefined || prior.branch !== seed.branch
          ? seed
          : {
              ...seed,
              swivel:
                seed.swivel +
                (turn(seed.swivel - prior.swivel) * ((j - i) * step)) /
                  ((i - p) * step),
            },
      );
    }
    return out;
  }

  /*
   * How far a knot's swivels lie from their prediction, degrees: the largest
   * of its legs'; infinite where a leg appears, vanishes or changes branch, or
   * lands at the edge of the step its continued fit refines within, where the
   * optimum may lie further off.
   */
  function miss(
    predicted: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
    knot: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
  ): number {
    if (predicted.size !== knot.size) return Infinity;
    let worst: number = 0;
    for (const [limb, seed] of knot) {
      const expected: IAutoMovieSwivelSeed | undefined = predicted.get(limb);
      if (expected === undefined || expected.branch !== seed.branch)
        return Infinity;
      const off: number = Math.abs(turn(seed.swivel - expected.swivel));
      if (
        off >=
        AutoMovieEngineHingedArmSwivel.STEP -
          2 * AutoMovieEngineHingedArmSwivel.RESOLUTION
      )
        return Infinity;
      worst = Math.max(worst, off);
    }
    return worst;
  }

  /*
   * A knot's swivel rates on its own branch, from its neighbours on the same
   * branch at their own seconds: velocity by the three-point difference on
   * unequal intervals (one-sided where a neighbour is missing) and
   * acceleration by the second divided difference where both are on it, none
   * otherwise; differences are taken the short way round. On equal intervals
   * these are the central differences.
   */
  function knotRates(
    knots: readonly ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>[],
    seconds: readonly number[],
    k: number,
  ): ReadonlyMap<AutoMovieHumanLimb, IRates> {
    const out: Map<AutoMovieHumanLimb, IRates> = new Map();
    const h0: number | undefined =
      k === 0 ? undefined : seconds[k]! - seconds[k - 1]!;
    const h1: number | undefined =
      k === knots.length - 1 ? undefined : seconds[k + 1]! - seconds[k]!;
    for (const [limb, seed] of knots[k]!) {
      const before: IAutoMovieSwivelSeed | undefined = knots[k - 1]?.get(limb);
      const after: IAutoMovieSwivelSeed | undefined = knots[k + 1]?.get(limb);
      const back: number | undefined =
        before === undefined || before.branch !== seed.branch || !(h0! > 0)
          ? undefined
          : turn(seed.swivel - before.swivel) / h0!;
      const ahead: number | undefined =
        after === undefined || after.branch !== seed.branch || !(h1! > 0)
          ? undefined
          : turn(after.swivel - seed.swivel) / h1!;
      out.set(limb, {
        velocity:
          back !== undefined && ahead !== undefined
            ? (h1! * back + h0! * ahead) / (h0! + h1!)
            : (back ?? ahead ?? 0),
        acceleration:
          back !== undefined && ahead !== undefined
            ? (2 * (ahead - back)) / (h0! + h1!)
            : 0,
      });
    }
    return out;
  }

  /*
   * The quintic Hermite between two knots of position, velocity and
   * acceleration (the minimum-jerk boundary form of Flash and Hogan 1985).
   */
  function quintic(
    p0: number,
    a: IRates,
    p1: number,
    b: IRates,
    h: number,
    u: number,
  ): number {
    const u2: number = u * u;
    const u3: number = u2 * u;
    const u4: number = u3 * u;
    const u5: number = u4 * u;
    return (
      (1 - 10 * u3 + 15 * u4 - 6 * u5) * p0 +
      (u - 6 * u3 + 8 * u4 - 3 * u5) * h * a.velocity +
      (0.5 * u2 - 1.5 * u3 + 1.5 * u4 - 0.5 * u5) * h * h * a.acceleration +
      (0.5 * u3 - u4 + 0.5 * u5) * h * h * b.acceleration +
      (-4 * u3 + 7 * u4 - 3 * u5) * h * b.velocity +
      (10 * u3 - 15 * u4 + 6 * u5) * p1
    );
  }

  /*
   * The point a share `u` of the way from `a` to `b`.
   */
  function lerp(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    u: number,
  ): IAutoMovieVector3 {
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      z: a.z + (b.z - a.z) * u,
    };
  }

  /*
   * An angle difference taken the short way round, degrees in (-180, 180].
   */
  function turn(degrees: number): number {
    const wrapped: number = degrees - 360 * Math.round(degrees / 360);
    return wrapped === -180 ? 180 : wrapped;
  }
  /*
   * One frame's leg seeds: the posture's leg goals alone, fitted cold or
   * continuing the frame before.
   */
  function frame(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    previous: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> | undefined,
  ): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const limb of LEGS)
      if (posture.limbs[limb] !== undefined) limbs[limb] = posture.limbs[limb];
    const seeds: Map<AutoMovieHumanLimb, IAutoMovieSwivelSeed> = new Map();
    if (Object.keys(limbs).length === 0) return seeds;
    const near: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>> = {};
    for (const [limb, seed] of previous ?? [])
      near[limb] = {
        ...seed,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      };
    const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      resolveHumanPosture.seeded(body, { ...posture, limbs }, undefined, near);
    for (const limb of LEGS) {
      const seed: IAutoMovieSwivelSeed | null | undefined = solved.seeds[limb];
      if (seed !== undefined && seed !== null) seeds.set(limb, seed);
    }
    return seeds;
  }

  /*
   * The legs a chain fits.
   */
  const LEGS: readonly AutoMovieHumanLimb[] = ["leftLeg", "rightLeg"];

  /*
   * The channels a chain frame demands of the plan: a leg fit reads the root,
   * the trunk and the legs' own goals and joints alone (`HumanSegmentLegs`), so
   * a plan that honours the demand evaluates no arm, head or hand writer for a
   * frame: the required-bones evaluation of engine animation graphs.
   */
  const LEGGED: readonly AutoMovieMotionHumanChannel[] = [
    "root",
    "trunk",
    "leftLeg",
    "rightLeg",
  ];
}

/*
 * A knot's swivel rates on its branch.
 */
interface IRates {
  /*
   * Degrees per second.
   */
  velocity: number;

  /*
   * Degrees per second squared.
   */
  acceleration: number;
}
