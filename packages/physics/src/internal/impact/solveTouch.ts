import type { IDiskFriction } from "./IDiskFriction";
import type { IImpactContact } from "./IImpactContact";
import { STILL } from "./STILL";
import { solveDiskFriction } from "./solveDiskFriction";

/**
 * Dimensionless Newton/bisection iteration cap (`32`, Burden & Faires,
 * *Numerical Analysis*, 9th ed., ch. 2) for a single sliding contact's normal
 * impulse root, matching the `2^-30` `STILL` binary64 bracket resolution even
 * under fallback bisection. If exhausted before `|Δp| <= STILL * p`, returns
 * the last iterate and records the relative residual in `residual` when
 * provided. Invariant under length, mass, and time unit rescaling.
 */
const STEPS: number = 32;

/**
 * Dimensionless mobility ratio floor (`2^-40`) below which tangential sticking
 * leaves negligible normal mobility. Invariant under unit rescaling.
 */
const LOCKED: number = 1 / 1_099_511_627_776;

/**
 * Find the push of one touch that gives a speed along its normal, with friction.
 *
 * Sticking is tried first and is one linear system. Else friction is a function of the
 * push along the normal, and the speed along the normal has one root in it, between
 * nothing and a push that is doubled until they part. A few Newton steps give it, and a
 * step that leaves the bracket halves it.
 *
 * @param speeds Speeds along the three rows without this touch.
 * @param aim Speed along the normal that it shall at least have.
 * @param fixed Push along the normal if it is known, else `null`.
 * @returns Pushes along the three rows.
 */
export function solveTouch(
  { wide, friction, normal, values, direction: [cosine, sine], coupling }: IImpactContact,
  speeds: readonly [number, number, number],
  aim: number,
  fixed: number | null,
  residual?: { max: number },
): [number, number, number] {
  const lack: number = speeds[0] - aim;
  if (fixed === null && lack >= 0) return [0, 0, 0];
  if (!wide || friction === 0) return [fixed ?? -lack / normal, 0, 0];
  const across: readonly [number, number] = [
    cosine * speeds[1] + sine * speeds[2],
    cosine * speeds[2] - sine * speeds[1],
  ];

  function rub(push: number): IDiskFriction {
    return solveDiskFriction(
      values,
      [across[0] + coupling[0] * push, across[1] + coupling[1] * push],
      push > 0 ? friction * push : 0,
    );
  }
  function write(
    push: number,
    [x, y]: readonly [number, number],
  ): [number, number, number] {
    return [push, cosine * x - sine * y, sine * x + cosine * y];
  }

  if (fixed !== null) return write(fixed, rub(fixed).push);
  if (coupling[0] === 0 && coupling[1] === 0) {
    const push: number = -lack / normal;
    return write(push, rub(push).push);
  }
  if (values[1] > 0) {
    const given: readonly [number, number] = [
      coupling[0] / values[0],
      coupling[1] / values[1],
    ];
    const rest: number = normal -
      given[0] * coupling[0] -
      given[1] * coupling[1];
    if (rest > LOCKED * normal) {
      const push: number = (given[0] * across[0] + given[1] * across[1] -
        lack) /
        rest;
      if (push > 0) {
        const held: IDiskFriction = rub(push);
        if (held.slip === 0) return write(push, held.push);
      }
    }
  }

  let low: number = 0;
  let high: number = Infinity;
  let push: number = -lack / normal;
  for (let step: number = 1;; ++step) {
    const { push: rubbed, slip } = rub(push);
    const speed: number = lack +
      normal * push +
      coupling[0] * rubbed[0] +
      coupling[1] * rubbed[1];
    if (speed > 0) high = push;
    else low = push;

    // How friction follows the push: on the rim its length grows by the coefficient.
    const soft: readonly number[] = values.map((value) => (value + slip > 0
      ? 1 / (value + slip)
      : 0));
    // Differentiate in units of the normal impulse. Squaring the raw
    // friction impulses would lose the derivative at extreme unit scales.
    const x: number = slip > 0 ? rubbed[0] / push : 0;
    const y: number = slip > 0 ? rubbed[1] / push : 0;
    const turned: number = x * coupling[0] * soft[0] + y * coupling[1] * soft[1];
    const held: number = x * x * soft[0] + y * y * soft[1];
    const loosened: number = slip > 0 ? -(friction * friction + turned) / held : 0;
    const slope: number = normal
      - coupling[0] * (coupling[0] + loosened * x) * soft[0]
      - coupling[1] * (coupling[1] + loosened * y) * soft[1];
    let next: number = push - speed / slope;
    // The current push is a bracket endpoint. A root that rounds back to
    // that endpoint must not be replaced by a bisection or another doubling.
    if (next === push) return write(push, rubbed);
    const inside: boolean = next > low && next < high;
    if (!inside)
      next = high === Infinity ? 2 * push : (low + high) / 2;
    const stepDiff: number = Math.abs(next - push);
    const settled: boolean = stepDiff <= STILL * push;
    push = next;
    if (settled || step === STEPS) {
      if (!settled && residual) {
        const rel: number = push > 0 ? stepDiff / push : stepDiff;
        if (rel > residual.max) residual.max = rel;
      }
      return write(push, rub(push).push);
    }
  }
}
