import type { IHumanQuadraticBandScaled } from "./IHumanQuadraticBandScaled";
import type {
  IHumanQuadraticInteriorRunFixed,
} from "./IHumanQuadraticInteriorRunFixed";
import type {
  IHumanQuadraticInteriorSessionSession,
} from "./IHumanQuadraticInteriorSessionSession";
import type {
  IHumanQuadraticInteriorSolution as ISolved,
} from "./IHumanQuadraticInteriorSolution";
import {
  humanQuadraticInteriorSessionWarm,
} from "./humanQuadraticInteriorSessionWarm";
import {
  humanQuadraticPreparationScaled,
} from "./humanQuadraticPreparationScaled";
import {
  prepareHumanQuadraticInteriorRun,
} from "./prepareHumanQuadraticInteriorRun";

function solveScaled(
  s: IHumanQuadraticBandScaled,
  session: IHumanQuadraticInteriorSessionSession | undefined,
  prepared: ReturnType<typeof humanQuadraticPreparationScaled>["prepared"],
): ISolved {
  const next: IHumanQuadraticInteriorSessionSession | undefined =
    session === undefined
      ? undefined
      : {
          ...session,
          scaling: session.scaling ?? { d: s.d.slice(), c: s.c },
          prepared,
        };
  const { n, m, cols, lo, hi, weight, singleton }: IHumanQuadraticBandScaled =
    s;

  // The row of a hard equation of one variable that fixes it, by variable:
  // -1 for none, -2 for a variable two such rows fix, which keep their
  // equations.
  const borrowFixing: boolean = !fixingScratchBusy;
  if (borrowFixing) {
    fixingScratchBusy = true;
    if (fixingScratch.length < n) fixingScratch = new Int32Array(n);
  }
  const fixing: Int32Array = borrowFixing ? fixingScratch : new Int32Array(n);
  let fixed: IHumanQuadraticInteriorRunFixed;
  let ends: IEnds | undefined;
  try {
    fixing.fill(-1, 0, n);
    for (let r: number = 0; r < m; ++r) {
      const single: number = singleton[r]!;
      if (single < 0 || weight[r]! >= 0 || lo[r] !== hi[r]) continue;
      const i: number = cols[single]!;
      fixing[i] = fixing[i] === -1 ? r : -2;
    }
    fixed = fixedOf(s, fixing, n);
    ends = endsOf(s, fixing);
  } finally {
    if (borrowFixing) fixingScratchBusy = false;
  }
  if (ends === undefined) return { state: undefined, session: next };
  const run: ReturnType<typeof prepareHumanQuadraticInteriorRun> =
    prepareHumanQuadraticInteriorRun({ s, fixed, ...ends });

  // A session's program of the same rows as its last converged one starts
  // from that point (`humanQuadraticInteriorSessionWarm`); a warm solve that
  // ends short of `ACCURACY` is solved again cold, so every answer is a
  // converged solve's or the cold solve's.
  const warm: IStart | undefined =
    session?.point === undefined
      ? undefined
      : humanQuadraticInteriorSessionWarm(
          s,
          session.point,
          ends.live,
          ends.soft,
          ends.free,
          ends.bound,
        );
  const warmed: IRun | undefined =
    // The point held each fixed variable at its value, up to the rounding
    // of its unscaling.
    warm === undefined ? undefined : run({ ...warm, x: held(warm.x, fixed) });
  const ended: IRun = warmed?.converged
    ? warmed
    : run(coldStart(s, fixed, ends));
  return {
    state: ended.state,
    session:
      next === undefined || ended.point === undefined
        ? next
        : { ...next, point: ended.point },
  };
}

export { solveScaled as solveScaledHumanQuadraticInterior };

/**
 * The ends: 2r is row r's upper end, 2r + 1 its lower. An end is live when it
 * is finite, its row holds a variable and, soft, it costs. A row fixing its
 * variable has no live end. Undefined where a hard row holds no variable and
 * excludes zero.
 */
function endsOf(
  { m, start, cols, lo, hi, weight, singleton }: IHumanQuadraticBandScaled,
  fixing: Int32Array,
): IEnds | undefined {
  const ends: number = 2 * m;
  const live: Uint8Array = new Uint8Array(ends);
  const soft: Uint8Array = new Uint8Array(ends);
  const free: Uint8Array = new Uint8Array(ends);
  const bound: Float64Array = new Float64Array(ends);
  let pairs: number = 0;
  for (let r: number = 0; r < m; ++r) {
    const hard: boolean = weight[r]! < 0;
    if (start[r + 1] === start[r]) {
      if (hard && (hi[r]! < 0 || lo[r]! > 0)) return undefined;
      continue;
    }
    if (!hard && weight[r] === 0) continue;
    if (singleton[r]! >= 0 && fixing[cols[singleton[r]!]!] === r) continue;
    if (hard && lo[r] === hi[r]) {
      // An equality: one end with a multiplier of either sign.
      live[2 * r] = 1;
      free[2 * r] = 1;
      bound[2 * r] = hi[r]!;
      continue;
    }
    for (let side: number = 0; side < 2; ++side) {
      const b: number = side === 0 ? hi[r]! : -lo[r]!;
      if (b === Infinity) continue;
      const j: number = 2 * r + side;
      live[j] = 1;
      bound[j] = b;
      pairs += 1;
      if (!hard) {
        soft[j] = 1;
        pairs += 1;
      }
    }
  }
  return { live, soft, free, bound, pairs };
}

/**
 * Each fixed variable at its equation's value, where every start puts it.
 */
function held(
  x: Float64Array,
  fixed: IHumanQuadraticInteriorRunFixed,
): Float64Array {
  const out: Float64Array = x.slice();
  const vars: Int32Array = fixed.variables;
  const vals: Float64Array = fixed.values;
  for (let f: number = 0; f < vars.length; ++f) out[vars[f]!] = vals[f]!;
  return out;
}

/**
 * The cold start: the origin, every slack at least a unit, every product at
 * most a unit, so the iterates begin away from every bound in the equilibrated
 * units; each fixed variable at its value.
 */
function coldStart(
  { n, weight }: IHumanQuadraticBandScaled,
  fixed: IHumanQuadraticInteriorRunFixed,
  { live, soft, free, bound }: IEnds,
): IStart {
  const len: number = live.length;
  const t: Float64Array = new Float64Array(len);
  const lambda: Float64Array = new Float64Array(len);
  const e: Float64Array = new Float64Array(len);
  const nu: Float64Array = new Float64Array(len);
  for (let j: number = 0; j < len; ++j) {
    if (live[j] === 0 || free[j] === 1) continue;
    const bj: number = bound[j]!;
    const tj: number = bj > 1 ? bj : 1;
    t[j] = tj;
    const invT: number = 1 / tj;
    if (soft[j] === 0) lambda[j] = invT;
    else {
      const w: number = weight[j >> 1]!;
      const halfW: number = w * 0.5;
      const lj: number = invT < halfW ? invT : halfW;
      const nuj: number = w - lj;
      lambda[j] = lj;
      nu[j] = nuj;
      e[j] = nuj > 1 ? 1 / nuj : 1;
    }
  }
  const x: Float64Array = new Float64Array(n);
  const vars: Int32Array = fixed.variables;
  const vals: Float64Array = fixed.values;
  for (let f: number = 0; f < vars.length; ++f) x[vars[f]!] = vals[f]!;
  return { x, t, lambda, e, nu };
}

/**
 * The variables a single row fixes (`fixing[i]` that row, at least 0), each
 * with its row, coefficient and value `b / a`.
 */
function fixedOf(
  s: IHumanQuadraticBandScaled,
  fixing: Int32Array,
  n: number,
): IHumanQuadraticInteriorRunFixed {
  let count: number = 0;
  for (let i: number = 0; i < n; ++i) if (fixing[i]! >= 0) ++count;
  const out: IHumanQuadraticInteriorRunFixed = {
    variables: new Int32Array(count),
    rows: new Int32Array(count),
    coefficients: new Float64Array(count),
    values: new Float64Array(count),
  };
  if (count === 0) return out;
  let f: number = 0;
  const vals: Float64Array = s.vals;
  const singleton: Int32Array = s.singleton;
  const hi: Float64Array = s.hi;
  for (let i: number = 0; i < n; ++i) {
    const r: number = fixing[i]!;
    if (r < 0) continue;
    const coefficient: number = vals[singleton[r]!]!;
    out.variables[f] = i;
    out.rows[f] = r;
    out.coefficients[f] = coefficient;
    out.values[f++] = hi[r]! / coefficient;
  }
  return out;
}

let fixingScratch: Int32Array = new Int32Array(0);
let fixingScratchBusy: boolean = false;

/**
 * The rows' ends (`endsOf`).
 */
type IEnds = Omit<
  Parameters<typeof prepareHumanQuadraticInteriorRun>[0],
  "s" | "fixed"
>;

/**
 * A run's start and its end.
 */
type IStart = Parameters<
  ReturnType<typeof prepareHumanQuadraticInteriorRun>
>[0];

type IRun = ReturnType<ReturnType<typeof prepareHumanQuadraticInteriorRun>>;
