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
          scaling: session.scaling ?? { d: Float64Array.from(s.d), c: s.c },
          prepared,
        };
  const { n, m, cols, lo, hi, weight, singleton }: IHumanQuadraticBandScaled =
    s;

  // The row of a hard equation of one variable that fixes it, by variable:
  // -1 for none, -2 for a variable two such rows fix, which keep their
  // equations.
  const fixing: Int32Array = new Int32Array(n).fill(-1);
  for (let r: number = 0; r < m; ++r) {
    const single: number = singleton[r]!;
    if (single < 0 || weight[r]! >= 0 || lo[r] !== hi[r]) continue;
    const i: number = cols[single]!;
    fixing[i] = fixing[i] === -1 ? r : -2;
  }
  const fixed: IHumanQuadraticInteriorRunFixed = fixedOf(s, fixing);
  const ends: IEnds | undefined = endsOf(s, fixing);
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
  const out: Float64Array = Float64Array.from(x);
  for (let f: number = 0; f < fixed.variables.length; ++f)
    out[fixed.variables[f]!] = fixed.values[f]!;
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
  const t: Float64Array = new Float64Array(live.length);
  const lambda: Float64Array = new Float64Array(live.length);
  const e: Float64Array = new Float64Array(live.length);
  const nu: Float64Array = new Float64Array(live.length);
  for (let j: number = 0; j < live.length; ++j) {
    if (live[j] === 0 || free[j] === 1) continue;
    t[j] = Math.max(bound[j]!, 1);
    if (soft[j] === 0) lambda[j] = 1 / t[j]!;
    else {
      const w: number = weight[j >> 1]!;
      lambda[j] = Math.min(1 / t[j]!, w / 2);
      nu[j] = w - lambda[j]!;
      e[j] = 1 / Math.max(nu[j]!, 1);
    }
  }
  return { x: held(new Float64Array(n), fixed), t, lambda, e, nu };
}

/**
 * The variables a single row fixes (`fixing[i]` that row, at least 0), each
 * with its row, coefficient and value `b / a`.
 */
function fixedOf(
  s: IHumanQuadraticBandScaled,
  fixing: Int32Array,
): IHumanQuadraticInteriorRunFixed {
  let count: number = 0;
  for (let i: number = 0; i < fixing.length; ++i) if (fixing[i]! >= 0) ++count;
  const out: IHumanQuadraticInteriorRunFixed = {
    variables: new Int32Array(count),
    rows: new Int32Array(count),
    coefficients: new Float64Array(count),
    values: new Float64Array(count),
  };
  let f: number = 0;
  for (let i: number = 0; i < fixing.length; ++i) {
    const r: number = fixing[i]!;
    if (r < 0) continue;
    const coefficient: number = s.vals[s.singleton[r]!]!;
    out.variables[f] = i;
    out.rows[f] = r;
    out.coefficients[f] = coefficient;
    out.values[f++] = s.hi[r]! / coefficient;
  }
  return out;
}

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
