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

import { AutoMovieMotionHumanArmTrajectory } from "../../compose/internal/AutoMovieMotionHumanArmTrajectory";
import { trajectorySwivelStrides } from "../../compose/internal/trajectorySwivelStrides";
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
   * (`AutoMovieMotionHumanArmTrajectory.STEP`), the first knot fitted cold and each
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
   * chain is a predictor-corrector continuation with step-size control
   * (Allgower and Georg 1990, "Numerical Continuation Methods", sections 6.1
   * and 9.2), as the display's arm swivel trajectory runs (`trajectorySwivelStrides`):
   * the knot a stride of m frames ahead is fitted continuing the last knot
   * across those m frames, refined within m steps of it
   * (`IAutoMovieSwivelNear.steps`, the swivel's speed of one step a frame held
   * as a rate), the same corrector the dense chain runs from the frame before,
   * so where a fit keeps any seed on a flat stretch the stride holds as the
   * dense chain would rather than keeping an extrapolated swivel. It stands
   * where every leg keeps its branch, lands inside that bracket, and misses
   * the line through the last two knots by at most
   * `trajectorySwivelStrides.ACCEPT`; a second between the stride's ends then
   * reads the quintic through them.
   *
   * What the bound guarantees. The chain's knots are not shown: they seed the
   * display's own continued fit of each leg, which refines its seed within one
   * step to the seed's tolerance, or takes the closed-form root nearest it
   * where the goal turns the foot. Where the leg's score is flat in the swivel
   * that fit keeps its seed, so the seed is the shown swivel; elsewhere the fit
   * lands on the optimum or root inside the bracket, which a seed moved by far
   * less than the bracket's half-width does not change. So the bound is the
   * shown swivel's own: a seed read from a strided chain lies within the
   * engine's stated resolution of a swivel (`AutoMovieEngineRomTolerance`) of
   * the seed the dense chain gives there, where the swivel is locally quadratic
   * over the stride (`trajectorySwivelStrides`: the chord misses by under a quarter
   * of the far miss), and the display's fit then lands within that of where
   * the dense seed takes it.
   *
   * The stride's length is the step-size controller's
   * (`trajectorySwivelStrides.after`), a one-frame stride's miss coming free. What
   * the miss cannot see is read: every frame a stride passes has its posture
   * read, and the stride ends before the first whose legs hold other goals
   * than the last knot's. Knots also stand on the frames on either side of
   * each of the plan's events and contact boundaries
   * (`IAutoMovieMotionHumanActionPlan.events`, `contacts`), the instants
   * where a leg's goal may change: AutoKnots' knots at the path's event times,
   * others added only where the bound needs them (Vitenti et al. 2024).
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
    const step: number = AutoMovieMotionHumanArmTrajectory.STEP;
    const count: number = Math.floor(plan.duration / step + 1e-9) + 1;
    function time(k: number): number {
      return Math.min(plan.duration, k * step);
    }
    // The postures a stride read ahead, by frame, until a knot is fitted
    // there or strode over.
    const read: Map<number, IAutoMovieMotionHumanPosture> = new Map();
    function postureAt(k: number): IAutoMovieMotionHumanPosture {
      let out: IAutoMovieMotionHumanPosture | undefined = read.get(k);
      if (out === undefined) {
        out = plan.posture(time(k), LEGGED);
        read.set(k, out);
      }
      return out;
    }
    function fitted(
      k: number,
      from: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> | undefined,
      steps: number = 1,
    ): ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> {
      return frame(body, postureAt(k), from, steps);
    }
    const stops: number[] = boundaries(plan, step, count);
    const frames: number[] = [0];
    const knots: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>[] = [
      fitted(0, undefined),
    ];
    let stride: number = 1;
    let refused: boolean = false;
    let stop: number = 0;
    while (frames.at(-1)! < count - 1) {
      const i: number = frames.at(-1)!;
      while (stop < stops.length && stops[stop]! <= i) ++stop;
      const limit: number =
        stop < stops.length ? Math.min(count - 1, stops[stop]!) : count - 1;
      let m: number = Math.max(1, Math.min(stride, limit - i));
      // A stride ends before the first frame whose legs hold other goals
      // than the last knot's.
      const held: string = goaled(postureAt(i));
      for (let f: number = i + 1; m >= 2 && f <= i + m; ++f)
        if (goaled(postureAt(f)) !== held) m = Math.max(1, f - 1 - i);
      for (;;) {
        const j: number = i + m;
        const predicted: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
          predict(frames, knots, j, step);
        // Every stride continues the last knot, across its own frames: a
        // one-frame stride is the dense chain's fit.
        const knot: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> =
          fitted(j, knots.at(-1), m);
        const error: number = miss(
          predicted,
          knot,
          knots.at(-1)!,
          m,
          postureAt(i),
          postureAt(j),
        );
        if (m === 1 || error <= trajectorySwivelStrides.ACCEPT) {
          for (let f: number = i; f < j; ++f) read.delete(f);
          frames.push(j);
          knots.push(knot);
          stride = trajectorySwivelStrides.after(m, error, refused);
          refused = false;
          break;
        }
        refused = true;
        m = trajectorySwivelStrides.after(m, error, true);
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
   * Which legs a posture gives a goal, as one text.
   */
  function goaled(posture: IAutoMovieMotionHumanPosture): string {
    return LEGS.filter(
      (limb: AutoMovieHumanLimb): boolean => posture.limbs[limb] !== undefined,
    ).join(",");
  }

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
   * How far a knot's swivels lie from their prediction, in degrees of
   * `trajectorySwivelStrides.ACCEPT`: each leg's miss scaled by that bound over
   * its own (`ROOTED` for a leg whose goal turns the foot at both ends of the
   * stride, `trajectorySwivelStrides.ACCEPT` otherwise), the largest of the legs';
   * infinite where a leg appears, vanishes or changes branch, or lands near
   * the edge of the bracket its fit, continued from the last knot across
   * `steps` frames, refines within (`AutoMovieEngineHingedArmSwivel.reach`),
   * where the optimum may lie further off.
   */
  function miss(
    predicted: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
    knot: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
    last: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed>,
    steps: number,
    from: IAutoMovieMotionHumanPosture,
    to: IAutoMovieMotionHumanPosture,
  ): number {
    if (predicted.size !== knot.size) return Infinity;
    let worst: number = 0;
    for (const [limb, seed] of knot) {
      const expected: IAutoMovieSwivelSeed | undefined = predicted.get(limb);
      const before: IAutoMovieSwivelSeed | undefined = last.get(limb);
      if (
        expected === undefined ||
        expected.branch !== seed.branch ||
        before === undefined ||
        Math.abs(turn(seed.swivel - before.swivel)) >=
          AutoMovieEngineHingedArmSwivel.reach({ steps }) -
            2 * AutoMovieEngineHingedArmSwivel.RESOLUTION
      )
        return Infinity;
      const bound: number =
        from.limbs[limb]?.rotation !== undefined &&
        to.limbs[limb]?.rotation !== undefined
          ? ROOTED
          : trajectorySwivelStrides.ACCEPT;
      worst = Math.max(
        worst,
        (Math.abs(turn(seed.swivel - expected.swivel)) *
          trajectorySwivelStrides.ACCEPT) /
          bound,
      );
    }
    return worst;
  }

  /*
   * The largest miss of a kept stride for a leg whose goal turns the foot,
   * degrees. Such a leg's display fit takes the closed-form root of its
   * ankle's immobile axis nearest its seed, among the roots inside the
   * bracket its continuation refines within (`fitHingedClosedRoots`,
   * `AutoMovieEngineHingedArmSwivel.reach`, one `STEP` either way): the seed
   * selects the root and does not place the leg. So a seed read between two
   * knots need only stay inside that bracket around the root, clear of its
   * edge by the refinement's resolution; under the locally quadratic swivel a
   * reading between a stride's ends misses the path by under a quarter of the
   * far knot's miss (`trajectorySwivelStrides`), so the far miss may reach four
   * times that clearance. Where the roots' order is uncertain the fit
   * searches from its seed instead; the sail's measured poses bound that
   * case.
   */
  const ROOTED: number =
    4 *
    (AutoMovieEngineHingedArmSwivel.STEP -
      2 * AutoMovieEngineHingedArmSwivel.RESOLUTION);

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
   * continuing a knot `steps` frames before.
   */
  function frame(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    previous: ReadonlyMap<AutoMovieHumanLimb, IAutoMovieSwivelSeed> | undefined,
    steps: number,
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
        ...(steps === 1 ? {} : { steps }),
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
