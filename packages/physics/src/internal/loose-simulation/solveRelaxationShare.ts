/** Tolerance matching 10 bisections (`2^-10`), used only when smooth friction terms are present. */
const SHARE_TOLERANCE: number = 1 / 1024;
const MAX_ITERS: number = 10;

/**
 * Find the share in `[0, 1]` where the directional derivative of the active-set
 * quadratic-plus-contact potential crosses zero.
 *
 * When no gap carries sliding friction (`mosts[gap] === 0`), every contact term
 * is piecewise linear in `share` with at most one kink in `(0, 1)`. Sorting the
 * kinks solves the exact root in one pass over the gaps. When friction is
 * present, the derivative is monotone non-decreasing and smooth on each
 * sticking/sliding segment, so safeguarded Newton-secant converges in a few
 * evaluations to `1 / 1024`.
 */
export function solveRelaxationShare(
  slants: number,
  curves: number,
  tight: number,
  count: number,
  evens: ArrayLike<number>,
  mosts: ArrayLike<number>,
  was: ArrayLike<number>,
  tells: ArrayLike<number>,
): number {
  let hasFriction: boolean = false;
  for (let gap: number = 0; gap < count; ++gap) {
    if (mosts[gap]! > 0) {
      hasFriction = true;
      break;
    }
  }
  if (!hasFriction) {
    // Exact single-pass piecewise-linear root over sorted contact activation kinks.
    let c0: number = 0;
    let c1: number = 0;
    const kinkPos: number[] = [];
    const kinkDelta: number[] = [];
    for (let gap: number = 0; gap < count; ++gap) {
      const at: number = 4 * gap;
      const w: number = was[at]!;
      const t: number = tells[at]!;
      const m: number = t - w;
      if (evens[gap] === 1 || (w > 0 && t >= 0)) {
        c0 += w * m;
        c1 += m * m;
      } else if (w > 0 && t < 0) {
        c0 += w * m;
        c1 += m * m;
        kinkPos.push(-w / m);
        kinkDelta.push(-(m * m));
      } else if (w <= 0 && t > 0) {
        if (w < 0) {
          kinkPos.push(-w / m);
          kinkDelta.push(m * m);
        } else {
          // w === 0 and t > 0: active for all share > 0.
          c1 += m * m;
        }
      }
    }
    let prevS: number = 0;
    let prevF: number = slants + c0 / tight;
    if (prevF >= 0) return SHARE_TOLERANCE;
    let slope: number = curves + c1 / tight;
    if (kinkPos.length > 0) {
      const order: number[] = Array.from(
        { length: kinkPos.length },
        (_: unknown, i: number): number => i,
      ).sort((a: number, b: number): number => kinkPos[a]! - kinkPos[b]!);
      for (let k: number = 0; k < order.length; ++k) {
        const idx: number = order[k]!;
        const ks: number = kinkPos[idx]!;
        const nextF: number = prevF + (ks - prevS) * slope;
        if (nextF >= 0) {
          if (slope > 0) {
            const root: number = prevS - prevF / slope;
            return root < prevS ? prevS : root > ks ? ks : root;
          }
          return ks;
        }
        prevS = ks;
        prevF = nextF;
        c1 += kinkDelta[idx]!;
        slope = curves + c1 / tight;
      }
    }
    const endF: number = prevF + (1 - prevS) * slope;
    if (endF >= 0 && slope > 0) {
      const root: number = prevS - prevF / slope;
      return root < prevS ? prevS : root > 1 ? 1 : root;
    }
    return 1;
  }

  // Smooth monotone friction path: evaluate derivative and analytic slope together.
  const evalAt = (share: number): readonly [number, number] => {
    let val: number = 0;
    let der: number = 0;
    for (let gap: number = 0; gap < count; ++gap) {
      const at: number = 4 * gap;
      const w: number = was[at]!;
      const more: number = tells[at]! - w;
      const push: number = w + share * more;
      if (push > 0 || evens[gap] === 1) {
        val += push * more;
        der += more * more;
      }
      const most: number = mosts[gap]!;
      if (most === 0) continue;
      const w1: number = was[at + 1]!;
      const w2: number = was[at + 2]!;
      const w3: number = was[at + 3]!;
      const a: number = tells[at + 1]! - w1;
      const b: number = tells[at + 2]! - w2;
      const c: number = tells[at + 3]! - w3;
      const x: number = w1 + share * a;
      const y: number = w2 + share * b;
      const z: number = w3 + share * c;
      const v2: number = x * x + y * y + z * z;
      const d2: number = a * a + b * b + c * c;
      const vd: number = x * a + y * b + z * c;
      const long: number = Math.sqrt(v2);
      if (long > most) {
        val += (most / long) * vd;
        const perp: number = v2 * d2 - vd * vd;
        if (perp > 0) der += (most * perp) / (v2 * long);
      } else {
        val += vd;
        der += d2;
      }
    }
    return [slants + share * curves + val / tight, curves + der / tight];
  };

  let lo: number = 0;
  let hi: number = 1;
  const [fLoInit, dLo]: readonly [number, number] = evalAt(0);
  let fLo: number = fLoInit;
  if (fLo >= 0) return SHARE_TOLERANCE;
  let [fHi]: readonly [number, number] = evalAt(1);
  if (fHi <= 0) return 1;

  const pad: number = SHARE_TOLERANCE / 4;
  let cur: number = lo - (fLo * (hi - lo)) / (fHi - fLo);
  if (dLo > 0) {
    const newton: number = -fLo / dLo;
    if (newton > lo + pad && newton < hi - pad) cur = newton;
  }
  if (cur <= lo + pad || cur >= hi - pad) cur = (lo + hi) / 2;

  let prevSpan: number = hi - lo;
  let stale: number = 0;
  for (let iter: number = 0; iter < MAX_ITERS; ++iter) {
    const [fCur, dCur]: readonly [number, number] = evalAt(cur);
    if (fCur > 0) {
      hi = cur;
      fHi = fCur;
    } else if (fCur < 0) {
      lo = cur;
      fLo = fCur;
    } else {
      return cur;
    }
    const span: number = hi - lo;
    if (span <= SHARE_TOLERANCE) return hi;
    stale = span * 2 > prevSpan ? stale + 1 : 0;
    prevSpan = span;

    let next: number = (lo + hi) / 2;
    let picked: boolean = false;
    if (dCur > 0) {
      const step: number = -fCur / dCur;
      if (Math.abs(step) <= SHARE_TOLERANCE / 2) {
        // Newton converged on one side of the root; probe across by SHARE_TOLERANCE
        // to certify the opposite bracket side in one evaluation.
        const probe: number = fCur < 0
          ? Math.min(hi - pad, cur + SHARE_TOLERANCE)
          : Math.max(lo + pad, cur - SHARE_TOLERANCE);
        if (probe > lo && probe < hi) {
          next = probe;
          picked = true;
        }
      } else if (stale < 2) {
        const newton: number = cur + step;
        if (newton > lo + pad && newton < hi - pad) {
          next = newton;
          picked = true;
        }
      }
    }
    if (!picked && stale < 2) {
      const secant: number = lo - (fLo * span) / (fHi - fLo);
      if (secant > lo + pad && secant < hi - pad) next = secant;
    }
    cur = next;
  }
  return hi;
}
