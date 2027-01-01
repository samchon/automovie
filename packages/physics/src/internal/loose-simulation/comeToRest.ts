import { STATE } from "../free-flight/STATE";
import { turnVector } from "../influence/turnVector";
import type { ILooseCase } from "./ILooseCase";
import type { ILooseFrame } from "./ILooseFrame";
import type { ILooseKnown } from "./ILooseKnown";
import type { ILooseSettling } from "./ILooseSettling";
import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseState } from "./ILooseState";
import { joinsPoints } from "./joinsPoints";
import { measureApart } from "./measureApart";
import { measurePair } from "./measurePair";
import { readEnd } from "./readEnd";
import { readOpen } from "./readOpen";
import { stepFrame } from "./stepFrame";

/**
 * Step on, without what the speeds would keep, until everything rests.
 *
 * @param one The request with everything that leads standing still.
 * @param span What holds from the begin on.
 * @param bound What counts as rest, and how long it is waited for.
 * @param budget Operations that are left. They are counted down.
 */
export function comeToRest(
  one: ILooseCase,
  span: ILooseSpan,
  from: ILooseState,
  start: number,
  { shuts, longest, way, lasts }: ILooseSettling,
  budget: { left: number },
): IRest {
  const frames: ILooseTold[] = [];
  const known: ILooseKnown = { span: null, watch: null };
  let state: ILooseState = from;
  let lastProjected: ILooseState = from;
  let holds: ILooseSpan = span;
  /** Where everything was at the second from which nothing has gone farther than the way. */
  let mark: ILooseState = from;
  let since: number = start;
  // Anderson acceleration history (m = 5) on quasi-static mesh relaxation after closing holds shut.
  const ANDERSON_M: number = 5;
  const accelerates: boolean = one.meshes !== null && one.solids.length === 0 &&
    one.cords.length === 0 && one.rigids.length === 0;
  const histX: Float64Array[] = [];
  const histG: Float64Array[] = [];
  let prevResidual: number = Infinity;
  let preExtrapolate: {
    readonly state: ILooseState;
    readonly span: ILooseSpan;
    readonly residual: number;
  } | null = null;
  const totalFrames: number = Math.ceil(60 * longest);
  for (let frame: number = 0; frame < totalFrames; ++frame) {
    const frameStart: number = start + frame / 60;
    const stop: number = start + Math.min(longest, (frame + 1) / 60);
    if (stop <= frameStart) continue;
    const beforeStep: ILooseState = state;
    const read: ILooseFrame | null = stepFrame(
      one,
      holds,
      state,
      frameStart,
      stop,
      true,
      budget,
      known,
    );
    if (!read) {
      state = lastProjected;
      break;
    }
    const { start: begin, end, fault } = read;
    frames.push({ start: begin, end, fault });
    const nextHolds: ILooseSpan = read.span;
    const nextState: ILooseState = read.state;
    // Safeguard Anderson extrapolation by verifying the projected physical residual
    // actually improved over the pre-extrapolation iterate; otherwise reject and revert (#8153).
    const stepDelta: number = !accelerates
      ? 0
      : mark === beforeStep
        ? measureApart(one, nextState, mark)
        : measureApart(one, nextState, beforeStep);
    if (preExtrapolate !== null) {
      const pending = preExtrapolate;
      preExtrapolate = null;
      const isCloser: boolean = stepDelta < pending.residual;
      if (!isCloser) {
        holds = pending.span;
        state = pending.state;
        lastProjected = pending.state;
        histX.length = 0;
        histG.length = 0;
        prevResidual = pending.residual;
        continue;
      }
    }
    holds = nextHolds;
    state = nextState;
    lastProjected = state;
    const markDelta: number = measureApart(one, state, mark);
    if (markDelta > way) {
      [mark, since] = [state, stop];
    } else if (
      stop - since >= lasts &&
      stop >= start + shuts &&
      closingHoldsShut(one, state, stop, Math.max(one.distance, way))
    ) {
      return { state, moves: null, since, frames };
    }
    // Apply safeguarded Anderson acceleration only on obstacle-free quasi-static meshes
    // when another stepFrame follows to project constraints and outside the final `lasts` window.
    if (
      frame + 1 < totalFrames &&
      markDelta > way &&
      accelerates &&
      stop >= start + shuts &&
      stepDelta > way * 0.25 &&
      stepDelta < prevResidual * 0.995
    ) {
      const gVec: Float64Array = new Float64Array(state.places.length);
      for (let k: number = 0; k < gVec.length; ++k)
        gVec[k] = state.places[k]! - beforeStep.places[k]!;
      histX.push(beforeStep.places.slice());
      histG.push(gVec);
      if (histX.length > ANDERSON_M + 1) {
        histX.shift();
        histG.shift();
      }
      if (histX.length >= 3) {
        const candidate: Float64Array | null = andersonExtrapolate(
          histX,
          histG,
          one.strung,
          state.places,
        );
        if (candidate !== null) {
          // Only accept an extrapolation whose farthest way did not overflow and is within one frame's safe bound.
          let jump: number = 0;
          for (let k: number = 3 * one.strung; k < candidate.length; ++k)
            jump = Math.max(jump, Math.abs(candidate[k]! - state.places[k]!));
          if (jump > 0 && jump < Infinity && jump <= 2 * stepDelta) {
            preExtrapolate = { state, span: holds, residual: stepDelta };
            state = { ...state, places: candidate, before: candidate };
            histX.length = 0;
            histG.length = 0;
          }
        }
      }
    } else {
      histX.length = 0;
      histG.length = 0;
    }
    prevResidual = stepDelta;
  }
  // A rounded final frame boundary may leave no positive projection step.
  state = lastProjected;
  const fastest: number = maxLinearSpeed(state);
  return { state, moves: fastest, since, frames };
}

/** Verify every active closing hold has finished its ramp and closed within `margin` along held directions. */
function closingHoldsShut(
  one: ILooseCase,
  state: ILooseState,
  second: number,
  margin: number,
): boolean {
  for (let holdIndex: number = 0; holdIndex < one.holds.length; ++holdIndex) {
    const hold = one.holds[holdIndex]!;
    if (
      (hold.gap === undefined &&
      !(hold.closes &&
      hold.closes > 0)) ||
      state.parted[holdIndex]! > 0
    )
      continue;
    if (second < hold.during.start || second >= hold.during.end) continue;
    if (readOpen(hold, second) > 0) return false;
    if (hold.over !== undefined || hold.directions.length === 0) continue;
    if (hold.gap !== undefined || joinsPoints(hold, one.props.interval)) {
      // Drift of the whole sheet cannot excuse a gap between two of its points.
      const a: number = hold.a.points[0]!;
      const b: number = hold.b.points[0]!;
      if (
        Math.abs(measurePair(state.places, a, b) - (hold.gap ?? 0)) <=
        one.distance
      )
        continue;
      return false;
    }
    const near = readEnd(one, hold.a, state.places, state.rigids, second);
    const far = readEnd(one, hold.b, state.places, state.rigids, second);
    const dx: number = near.place[0] - far.place[0];
    const dy: number = near.place[1] - far.place[1];
    const dz: number = near.place[2] - far.place[2];
    for (let at: number = 0; at < hold.directions.length; at += 3) {
      const own = {
        x: hold.directions[at]!,
        y: hold.directions[at + 1]!,
        z: hold.directions[at + 2]!,
      };
      const way: readonly number[] = far.frame
        ? turnVector(far.frame, own, 1)
        : [own.x, own.y, own.z];
      const gap: number = Math.abs(way[0]! * dx + way[1]! * dy + way[2]! * dz);
      if (gap > margin) return false;
    }
  }
  return true;
}

/** Greatest linear speed across all loose points and rigid bodies, metres per second. */
function maxLinearSpeed(state: ILooseState): number {
  let fastest: number = 0;
  for (
    const [all, stride, first] of
    [[state.speeds, 3, 0], [state.rigids, STATE, 7]] as const
  )
    for (let at: number = first; at < all.length; at += stride) {
      const vx: number = all[at]!;
      const vy: number = all[at + 1]!;
      const vz: number = all[at + 2]!;
      const spd: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (spd > fastest) fastest = spd;
    }
  return fastest;
}

/**
 * Compute one safeguarded Anderson(m) extrapolation from the last `m + 1`
 * fixed-point iterates `x_k` and residuals `g_k = F(x_k) - x_k`.
 *
 * @reference Peng, Deng, Zhang, Geng, Bao and Liu, Anderson acceleration for
 *   geometry optimization and physics simulation, ACM Trans. Graph. 37(4), 2018.
 */
function andersonExtrapolate(
  histX: readonly Float64Array[],
  histG: readonly Float64Array[],
  strung: number,
  current: Float64Array,
): Float64Array | null {
  const m: number = histX.length - 1;
  const startIdx: number = 3 * strung;
  const len: number = current.length;
  const gLast: Float64Array = histG[m]!;
  // Solve normal equations (dG^T dG + reg I) gamma = dG^T gLast of size m <= 5.
  const ata: Float64Array = new Float64Array(m * m);
  const atb: Float64Array = new Float64Array(m);
  for (let i: number = 0; i < m; ++i) {
    const gi: Float64Array = histG[i]!;
    const gi1: Float64Array = histG[i + 1]!;
    let rhs: number = 0;
    for (let k: number = startIdx; k < len; ++k)
      rhs += (gi1[k]! - gi[k]!) * gLast[k]!;
    atb[i] = rhs;
    for (let j: number = 0; j <= i; ++j) {
      const gj: Float64Array = histG[j]!;
      const gj1: Float64Array = histG[j + 1]!;
      let dot: number = 0;
      for (let k: number = startIdx; k < len; ++k)
        dot += (gi1[k]! - gi[k]!) * (gj1[k]! - gj[k]!);
      ata[i * m + j] = dot;
      ata[j * m + i] = dot;
    }
  }
  let trace: number = 0;
  for (let i: number = 0; i < m; ++i) trace += ata[i * m + i]!;
  if (trace <= 0) return null;
  const reg: number = 1e-6 * (trace / m);
  for (let i: number = 0; i < m; ++i) ata[i * m + i]! += reg;
  // Cholesky solve on tiny m x m SPD system (m <= 5).
  const lower: Float64Array = new Float64Array(m * m);
  for (let i: number = 0; i < m; ++i) {
    for (let j: number = 0; j < i; ++j) {
      let sum: number = ata[i * m + j]!;
      for (let k: number = 0; k < j; ++k)
        sum -= lower[i * m +
        k]! * lower[j * m +
        k]!;
      lower[i * m + j] = sum / lower[j * m + j]!;
    }
    let diag: number = ata[i * m + i]!;
    for (let k: number = 0; k < i; ++k)
      diag -= lower[i * m +
      k]! * lower[i * m +
      k]!;
    // Sums of squared moves can overflow, and an overflowed pivot solves nothing.
    const firm: boolean = diag > 0;
    if (!firm) return null;
    lower[i * m + i] = Math.sqrt(diag);
  }
  const gamma: Float64Array = new Float64Array(m);
  for (let i: number = 0; i < m; ++i) {
    let sum: number = atb[i]!;
    for (let j: number = 0; j < i; ++j) sum -= lower[i * m + j]! * gamma[j]!;
    gamma[i] = sum / lower[i * m + i]!;
  }
  for (let i: number = m - 1; i >= 0; --i) {
    let sum: number = gamma[i]!;
    for (let j: number = i +
      1; j < m; ++j)
      sum -= lower[j * m +
      i]! * gamma[j]!;
    gamma[i] = sum / lower[i * m + i]!;
  }
  const out: Float64Array = current.slice();
  for (let i: number = 0; i < m; ++i) {
    const gWeight: number = gamma[i]!;
    const xi: Float64Array = histX[i]!;
    const xi1: Float64Array = histX[i + 1]!;
    const gi: Float64Array = histG[i]!;
    const gi1: Float64Array = histG[i + 1]!;
    for (let k: number = startIdx; k < len; ++k)
      out[k]! -= gWeight * ((xi1[k]! - xi[k]!) + (gi1[k]! - gi[k]!));
  }
  return out;
}

/** What was found: where everything rests, or how fast something still moves. */
interface IRest {
  /** The last state. */
  readonly state: ILooseState;

  /** `null` at rest, else the greatest speed that is left in metres per second. */
  readonly moves: number | null;

  /** Second from which nothing has gone farther than the way that counts as rest. */
  readonly since: number;

  /** What was wrong in each frame on the way there. */
  readonly frames: readonly ILooseTold[];
}

/** All that is kept of a frame that nobody sees. */
type ILooseTold = Pick<ILooseFrame, "start" | "end" | "fault">;
