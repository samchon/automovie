import { AutoMovieGeometryIllinois } from "@automovie/geometry";

import type { IFindingReport } from "../findings/IFindingReport";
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
 * @param report Trial findings for a material balance that could not be resolved.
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
  report?: IFindingReport,
): number {
  if (depth <= 0) return 0;
  if (!isSoft(rule)) return light > 0 ? depth / light : 0;
  const layers: ReturnType<typeof prepareLayers> | undefined = rule.layers.length > 0
    ? (rule.preparedLayers ?? prepareLayers(rule.layers))
    : undefined;
  const tol: number = tolerance !== undefined && tolerance >= 0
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
          const force = from + ((depth - low) - from * light) / (ownGive + light);
          const own = depth - force * light;
          if (own >= low && own <= depth && Math.abs(press(own) * light - force * light) <= tol)
            return force;
          break;
        }
        from = end;
        low = nextLow;
      }
    }
  } else if (area > 0 && ratio === 0 && !hasSideDamping && layers !== undefined) {
    // The lever and the firm backing are in series. At a common force
    // their displacements add, so one inverse lookup solves the balance.
    const { force } = pressMatter(rule, firm + light, { area, part: 1 }, depth, layers);
    const left = depth - force * light;
    if (left >= 0 && left <= depth && Math.abs((left > 0 ? press(left) : 0) * light - force * light) <= tol)
      return force;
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
    const give = rule.give ?? 0;
    const cap = sides && give > 0 ? sides[sides[0].compliance > 0 ? 0 : 1].most : Infinity;
    const { pressures, leastSum, mostSum } = layers;
    // Search the two ordered ends per plateau directly. Area and lever
    // vary by contact, while the material tables remain shared.
    let kLo: number = 0;
    let kHi: number = 2 * pressures.length;
    while (kLo < kHi) {
      const mid = Math.floor((kLo + kHi) / 2);
      const i = Math.floor(mid / 2);
      const pressure = pressures[i]!;
      const backing = cap === Infinity
        ? (give + firm) * area * pressure
        : firm * area * pressure + Math.min(cap, give * area * pressure);
      const dMid = (mid % 2 === 0 ? leastSum : mostSum)[i]! + backing;
      if (dMid <= lo) {
        kLo = mid + 1;
        continue;
      }
      if (dMid >= hi) {
        kHi = mid;
        continue;
      }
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
  const { value } = AutoMovieGeometryIllinois.search(
    (own) => {
      const residual = residualAt(own);
      // A push that overflowed has no residual to search with.
      return residual > -Infinity && residual < Infinity ? residual : null;
    },
    lo,
    hi,
    tol,
    ROUNDS,
  );
  if (typeof value === "number") return (depth - value) / light;
  const left = value.type === "limit" ? value.at : hi;
  if (report?.once(`pressDepth/${rule.statement}/${value.type}`))
    report.tell(
      "undecided",
      [depth, tol],
      "a contact force balancing the overlap within the requested displacement tolerance",
      `The pressure solve for statement ${rule.statement} stopped at ${left} m of indentation (${value.type}). The remaining contact is unresolved.`,
      "Check the contact mobility and the measured material curve.",
      rule.statement < 0 ? [] : [rule.statement],
    );
  return (depth - left) / light;
}

/**
 * Dimensionless relative displacement tolerance (`1e-6`), derived from contact-penetration accuracy
 * (`1e-6` of a 1 mm indentation is 1 nm, well below visual and 3e-6 residual bounds).
 */
const SHARE: number = 1e-6;

/** Most readings of the push. Segment bracketing keeps damped solves to a handful of steps. */
const ROUNDS: number = 64;
