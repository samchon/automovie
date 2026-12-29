import { AutoMovieGeometryIllinois } from "@automovie/geometry";

import type { ILooseRule } from "./ILooseRule";
import { easePress } from "./easePress";
import { isSoft } from "./isSoft";
import { prepareLayers } from "./prepareLayers";
import { prepareSides } from "./prepareSides";
import { pressMatter } from "./pressMatter";
import { readRunOut } from "./readRunOut";

/**
 * Find the push that parts what overlaps in a small step, with what is left of the depth under that push.
 *
 * Something firm leaves nothing. What gives way keeps the depth at which its push balances the way that this
 * push gives, and as the push rises with the depth there is one such depth. Piecewise-linear undamped
 * responses (uncapped, capped two-side, and multi-layer) solve in exact closed form on the active segment;
 * damped capped/layered responses bracket the active segment first and refine within `tolerance`.
 *
 * @param firm Metres for each newton that something firm gives behind a measured layer.
 * @param area Square metres over which both lie on each other.
 * @param depth Metres by which they overlap without a push.
 * @param begun Metres by which they did at the begin of the step.
 * @param light Metres by which both part for each newton.
 * @param length Seconds of the step.
 * @param tolerance Optional displacement tolerance in metres (defaults to `SHARE * depth`).
 * @returns Newtons.
 */
export function pressDepth(
  rule: ILooseRule,
  firm: number,
  area: number,
  depth: number,
  begun: number,
  light: number,
  length: number,
  tolerance?: number,
): number {
  if (depth <= 0) return 0;
  if (!isSoft(rule)) return light > 0 ? depth / light : 0;
  const layers: ReturnType<typeof prepareLayers> | undefined = rule.layers.length > 0
    ? (rule.preparedLayers ?? prepareLayers(rule.layers))
    : undefined;
  const tol: number = tolerance !== undefined && tolerance > 0
    ? Math.min(tolerance, SHARE * depth)
    : SHARE * depth;
  function press(own: number): number {
    const { force, give, first } = pressMatter(
      rule,
      firm,
      { area, part: 1 },
      own,
      layers,
    );
    if (force <= 0) return 0;
    const late: number = light > 0
      ? readRunOut(rule, first, own, (length * length) / light, force / own)
      : 0;
    return easePress(
      force,
      1 / give,
      own,
      (own - begun) / length,
      late,
      length,
    ).press;
  }
  if (light === 0) return press(depth);
  const ratio: number = rule.ratio;
  const sides = rule.sides;
  const hasSideDamping: boolean = sides !== null &&
    (sides[0].damping !== null || sides[1].damping !== null);

  if (rule.layers.length === 0) {
    let g: number;
    let firstShare: number;
    let capDepth: number;
    if (rule.give === null || sides === null) {
      g = rule.give ?? firm;
      firstShare = 0.5;
      capDepth = Infinity;
    } else {
      const c0: number = sides[0].compliance > 0 && sides[0].most > 0 ? sides[0].compliance : 0;
      const c1: number = sides[1].compliance > 0 && sides[1].most > 0 ? sides[1].compliance : 0;
      g = c0 + c1 || firm;
      firstShare = c0 > 0 ? c0 / g : 0;
      const cap0: number = c0 > 0 && sides[0].most < Infinity ? sides[0].most / c0 : Infinity;
      const cap1: number = c1 > 0 && sides[1].most < Infinity ? sides[1].most / c1 : Infinity;
      const capForce: number = Math.min(cap0, cap1);
      capDepth = capForce < Infinity ? g * capForce : Infinity;
    }
    if (g > 0) {
      const late: number = readRunOut(
        { sides, ratio },
        firstShare,
        1,
        (length * length) / light,
        1 / g,
      );
      const alpha: number = late / length;
      const beta: number = light / g;
      const denom: number = 1 + beta * (1 + alpha);
      const own: number = begun <= 0
        ? depth / denom
        : (1 + alpha) * depth - alpha * begun > 0
          ? (depth + beta * alpha * begun) / denom
          : depth;
      if (own >= 0 && own <= depth && own <= capDepth) {
        const residual: number = (own > 0 ? press(own) * light : 0) - (depth - own);
        if (Math.abs(residual) <= tol)
          return (depth - own) / light;
      }
    }
    // Exact closed-form piecewise-linear solve for undamped capped two-side springs.
    if (sides !== null && ratio === 0 && !hasSideDamping) {
      const { ends, compliances } = rule.preparedSides ?? prepareSides(sides);
      let from: number = 0;
      let low: number = 0;
      for (let i: number = 0; i < ends.length; ++i) {
        const end: number = ends[i]!;
        const ownGive: number = compliances[i]! || firm;
        const nextLow: number = low + ownGive * (end - from);
        // At `d = nextLow`, total displacement `d + force(d) * light = nextLow + end * light`.
        if (end === Infinity || nextLow + end * light >= depth) {
          const own: number = (depth - from * light + low * (light / ownGive)) / (1 + light / ownGive);
          if (own >= low && own <= depth) return (depth - own) / light;
        }
        from = end;
        low = nextLow;
      }
    }
  } else if (area > 0 && ratio === 0 && !hasSideDamping && layers !== undefined) {
    // Exact closed-form piecewise-linear solve for undamped multi-layer materials.
    const ownComp: number = ((rule.give ?? 0) + firm) * area;
    const { pressures, leastSum, mostSum } = layers;
    let from: number = 0;
    let low: number = 0;
    for (let i: number = 0; i < pressures.length; ++i) {
      const pressure: number = pressures[i]!;
      const near: number = leastSum[i]! + ownComp * pressure;
      const far: number = mostSum[i]! + ownComp * pressure;
      const forceAtP: number = pressure * area;
      if (near > low && near + forceAtP * light >= depth) {
        const segGive: number = (near - low) / ((pressure - from) * area);
        const f0: number = from * area;
        const own: number = (depth - f0 * light + low * (light / segGive)) / (1 + light / segGive);
        if (own >= low && own <= near) return (depth - own) / light;
      }
      if (far > near && far + forceAtP * light >= depth) {
        const own: number = depth - forceAtP * light;
        if (own >= near && own <= far) return (depth - own) / light;
      }
      from = pressure;
      low = far;
    }
    const tailGive: number = ownComp / area;
    const f0: number = from * area;
    const own: number = (depth - f0 * light + low * (light / tailGive)) / (1 + light / tailGive);
    if (own >= low && own <= depth) return (depth - own) / light;
  }

  // Bracket to the active segment before Illinois when capped/layered material has damping.
  let lo: number = 0;
  let hi: number = depth;
  let fLoCached: number = -depth;
  let fHiCached: number = 0;
  const evalResidual = (own: number): number =>
    (own > 0 ? press(own) * light : 0) - (depth - own);
  if (rule.layers.length === 0 && sides !== null) {
    const { ends, compliances } = rule.preparedSides ?? prepareSides(sides);
    let from: number = 0;
    let low: number = 0;
    for (let i: number = 0; i < ends.length; ++i) {
      const end: number = ends[i]!;
      const ownGive: number = compliances[i]! || firm;
      const nextLow: number = low + ownGive * (end - from);
      if (nextLow > lo && nextLow < hi) {
        const fNext: number = evalResidual(nextLow);
        if (fNext <= 0) {
          lo = nextLow;
          fLoCached = fNext;
        } else {
          hi = nextLow;
          fHiCached = fNext;
          break;
        }
      }
      from = end;
      low = nextLow;
    }
  } else if (area > 0 && layers !== undefined) {
    const ownComp: number = ((rule.give ?? 0) + firm) * area;
    const { pressures, leastSum, mostSum } = layers;
    const knots: number[] = [];
    for (let i: number = 0; i < pressures.length; ++i) {
      const p: number = pressures[i]!;
      const near: number = leastSum[i]! + ownComp * p;
      const far: number = mostSum[i]! + ownComp * p;
      if (near > 0 && near < depth) knots.push(near);
      if (far > near && far < depth) knots.push(far);
    }
    let kLo: number = 0;
    let kHi: number = knots.length;
    while (kLo < kHi) {
      const mid: number = (kLo + kHi) >> 1;
      const dMid: number = knots[mid]!;
      const fMid: number = evalResidual(dMid);
      if (fMid <= 0) {
        lo = dMid;
        fLoCached = fMid;
        kLo = mid + 1;
      } else {
        hi = dMid;
        fHiCached = fMid;
        kHi = mid;
      }
    }
  }
  const hasHiCache: boolean = hi < depth;
  const residualAt = (own: number): number => {
    if (own === lo) return fLoCached;
    if (hasHiCache && own === hi) return fHiCached;
    return evalResidual(own);
  };
  // What a depth lacks here changes at least as fast as the depth itself, so it bounds the error of the depth.
  const left: number | null = AutoMovieGeometryIllinois.root(
    residualAt,
    lo,
    hi,
    tol,
    ROUNDS,
  );
  return (depth - (left ?? hi)) / light;
}

/**
 * Dimensionless relative displacement tolerance (`1e-6`), derived from contact-penetration accuracy
 * (`1e-6` of a 1 mm indentation is 1 nm, well below visual and 3e-6 residual bounds).
 */
const SHARE: number = 1e-6;

/** Most readings of the push. Segment bracketing keeps damped solves to a handful of steps. */
const ROUNDS: number = 64;
