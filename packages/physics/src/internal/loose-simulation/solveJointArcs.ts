import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import { lowerSum } from "../clearance/lowerSum";
import { upperDiv } from "../clearance/upperDiv";
import { upperHypot3 } from "../clearance/upperHypot3";
import { upperProduct } from "../clearance/upperProduct";
import { upperSum } from "../clearance/upperSum";
import { SPARE } from "../free-flight/SPARE";
import type { IJointArc } from "./IJointArc";
import type { ILooseJoint } from "./ILooseJoint";
import { SAME } from "./SAME";
import { countWayWork } from "./countWayWork";
import { readJointArc } from "./readJointArc";

/**
 * Cut at the first speed zero and wherever a Hermite cubic needs a shorter span.
 *
 * Differentiating the equation gives a decreasing energy a² + spring v².
 * Thus A bounds acceleration and |v| + h A bounds speed. Differentiate twice
 * more for the fourth derivative bound. The speed has at most one zero in
 * the open span since h sqrt(spring) <= 1, less than half a cycle.
 *
 * @reference [LeMesurier, Piecewise polynomial approximation](https://lemesurierb.people.charleston.edu/numerical-methods-and-analysis-julia/docs/piecewise-polynomial-approximation-and-splines.html)
 *   bounds the Hermite error by max |q''''| h⁴ / 384.
 */
export function solveJointArcs(
  { stiffness, damping, rest, friction }: ILooseJoint.IFreedom,
  inertia: number,
  load: number,
  initial: number,
  velocity: number,
  least: number,
  most: number,
  tolerance: number,
  start: number,
  end: number,
  available: number,
  work?: IAutoMovieWorkObserver,
): readonly IJointArc[] | null {
  const spring: number = stiffness / inertia;
  const drag: number = damping / inertia;
  const k: number = upperDiv(stiffness, inertia);
  const c: number = upperDiv(damping, inertia);
  const frequency: number = AutoMovieGeometryMath.adjacentFloat64(Math.sqrt(k), true);
  const arcs: IJointArc[] = [];
  let place: number = initial;
  let speed: number = velocity;
  let from: number = start;
  while (from < end) {
    if (countWayWork(0, arcs.length + 1, 0) > available) return null;
    work?.debit("operations");
    const force: number = load - stiffness * (place - rest);
    const sticks: boolean = speed === 0 && Math.abs(force) <= friction;
    const side: number = Math.sign(speed === 0 ? force : speed);
    const grip: number = sticks ? force : side * friction;
    const acceleration: number = (force - grip - damping * speed) / inertia;
    const arc = { place, speed, acceleration, spring, drag };
    const a: number = upperHypot3(acceleration, upperProduct(frequency, Math.abs(speed)), 0);
    // Overflow in the scaled law cannot certify a trajectory.
    if (!(a < Infinity && k < Infinity && c < Infinity)) return null;
    let to: number = end;
    for (;;) {
      const h: number = upperSum(to, -from);
      if (to - from <= SAME) return null;
      const v: number = upperSum(Math.abs(speed), upperProduct(h, a));
      const jerk: number = upperSum(upperProduct(k, v), upperProduct(c, a));
      const fourth: number = upperSum(upperProduct(k, a), upperProduct(c, jerk));
      const square: number = upperProduct(h, h);
      const miss: number = upperDiv(upperProduct(fourth, upperProduct(square, square)), 384);
      // Expanding Geometry's Hermite coefficients into absolute terms gives
      // 6 |q0| + 5 |q1| + h (4 |v0| + 2 |v1|). Since |q1| <= |q0| + h V,
      // 11 (|q0| + h V) covers them. Reserve the roundings of coefficient
      // construction, conversion of units and Horner evaluation as well.
      const scale: number = upperSum(Math.abs(place), upperProduct(h, v));
      const rounded: number = upperProduct(11 * SPARE, scale);
      if (upperSum(miss, rounded) <= tolerance &&
        (sticks || upperProduct(h, upperSum(c, upperProduct(h, k))) <= 1)) break;
      if (sticks) return null;
      const middle: number = AutoMovieGeometryMath.midpoint(from, to);
      if (middle === from || middle === to) return null;
      to = middle;
    }
    let [final, rate]: readonly [number, number] = readJointArc(arc, to - from);
    if (speed !== 0 && Math.sign(rate) === -side) {
      const zero = AutoMovieGeometryMath.bracketedRootSearch(
        (dt) => {
          const value: number = readJointArc(arc, dt)[1];
          // A nonrepresentable velocity cannot refine the bracket.
          return Math.abs(value) < Infinity ? value : null;
        },
        0,
        to - from,
        Number.EPSILON * (to - from),
      );
      if (!zero.success) return null;
      const limit: number = to;
      to = from + zero.value;
      if (to > limit) return null;
      if (to - from <= SAME || end - to <= SAME) return null;
      [final] = readJointArc(arc, to - from);
      rate = 0;
    }
    // The law is monotone here. Reserve the whole fitting allowance at either stop.
    if (
      lowerSum(Math.min(place, final), -tolerance) > least &&
      upperSum(Math.max(place, final), tolerance) < most &&
      Math.abs(rate) < Infinity
    ) {
      const remaining: number = load - stiffness * (final - rest);
      arcs.push({
        ...arc, start: from, end: to, final, rate,
        friction: rate === 0 ? Math.max(-friction, Math.min(remaining, friction)) : grip,
      });
    } else return null;
    from = to;
    place = final;
    speed = rate;
  }
  return arcs;
}
