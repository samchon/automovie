import {
  AutoMovieGeometryArticulationOperations as Articulation,
  AutoMovieGeometryGravity,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieResolveBalanceOutcome,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareExit } from "./prepareExit";
import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

const prepareConvexHull2D = AutoMovieGeometryMath.prepareConvexHull2D;
const STANDARD_GRAVITY = AutoMovieGeometryGravity.STANDARD;
const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const horizontal = AutoMovieGeometryVector3.horizontal;
const lengthVector3 = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Classify a push from the extrapolated centre at the base edge.
 * Hof, Gazendam and Sinke (2005), J Biomech 38:1-8. Between steps the
 * capture point diverges exponentially from the held centre of pressure
 * (Pratt et al., 2006). The outcome assumes a linear inverted pendulum.
 */
export function prepareResolveBalanceOutcome(
  props: Omit<IAutoMovieResolveBalanceOutcome.IProps, keyof IAutoMovieResolveBalanceOutcome.IMoment>,
): (
  moment: IAutoMovieResolveBalanceOutcome.IMoment,
) => IAutoMovieResult<IAutoMovieResolveBalanceOutcome.IOutcome, IAutoMovieConstraintError, null> {
  const { mass, length, reach, step } = props;
  const invalid = (["mass", "length", "reach", "step"] as const)
    .find((axis): boolean => !Number.isFinite(props[axis]) || props[axis] <= 0);
  if (invalid !== undefined) {
    const refused = refusePositive(invalid, props[invalid]);
    return () => refused;
  }
  if (!Number.isFinite(props.margin) || props.margin < 0) {
    const refused = refuseValue("margin", props.margin, "A finite nonnegative foot margin in metres.");
    return () => refused;
  }
  const gravity: number = props.gravity ?? STANDARD_GRAVITY;
  if (!Number.isFinite(gravity) || gravity <= 0) {
    const refused = refusePositive("gravity", gravity);
    return (moment) => refuseMoment(moment) ?? refused;
  }
  const w0: number = resolveCenterOfMassFrequency(length, gravity);
  const inverseFrequency: number = 1 / w0;
  const extrapolate = (
    com: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 => add(com, scale(velocity, inverseFrequency));

  // The capture point beyond the base's edge diverges with the centre of
  // pressure held at that edge, `d(t) = d0 exp(ω0 t)`, until the first foot
  // lands; each foot catches it within its reach plus its half length, and
  // one that falls short moves the centre of pressure to its front edge and
  // leaves the rest to diverge over the next swing. The distance any number
  // of steps can catch is the recurrence's fixed point.
  const a: number = Math.exp(w0 * step);
  const caught: number = reach + props.margin;
  // Avoid cancellation at short swing times and Infinity / Infinity at long ones.
  const capturable: number = caught / -Math.expm1(-w0 * step);
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return (
    moment: IAutoMovieResolveBalanceOutcome.IMoment,
  ): IAutoMovieResult<IAutoMovieResolveBalanceOutcome.IOutcome, IAutoMovieConstraintError, null> => {
    const refused = refuseMoment(moment);
    if (refused !== null) return refused;
    const first: number = moment.first ?? step;
    const diverged: number = Math.exp(w0 * first);
    const converged: number = Math.exp(-w0 * first);
    const velocity: IAutoMovieVector3 = add(
      moment.velocity,
      scale(moment.impulse, 1 / mass),
    );
    const angular: IAutoMovieVector3 = cross(
      subtract(moment.at ?? moment.centre, moment.centre),
      moment.impulse,
    );
    const extrapolated: IAutoMovieVector3 = extrapolate(
      moment.centre,
      velocity,
    );
    const hull: IAutoMovieVector3[] = hullOf(moment.support);
    const margin = Articulation.prepareHullMargin(hull);
    const exit = prepareExit(hull, margin);
    const push: IAutoMovieVector3 = horizontal(moment.impulse);
    const pushed: number = lengthVector3(push);
    const direction: IAutoMovieVector3 =
      pushed > 0 ? scale(push, 1 / pushed) : { x: 0, y: 0, z: 0 };
    const centre: IAutoMovieVector3 = horizontal(moment.centre);

    // The bounds along the push: leaving the base, and leaving every capture.
    const before: IAutoMovieVector3 = extrapolate(
      moment.centre,
      moment.velocity,
    );
    const lead: number = dot(
      horizontal(subtract(before, moment.centre)),
      direction,
    );
    const edge: number = exit(centre, direction);
    const bounds: IAutoMovieResolveBalanceOutcome.IBounds = {
      absorb:
        pushed > 0
          ? mass * w0 * Math.max(0, exit(before, direction))
          : Number.POSITIVE_INFINITY,
      step:
        pushed > 0
          ? mass *
            w0 *
            Math.max(0, edge + capturable * converged - lead)
          : Number.POSITIVE_INFINITY,
    };

    const base: Omit<
      IAutoMovieResolveBalanceOutcome.IOutcome,
      "outcome" | "steps"
    > = {
      velocity,
      angular,
      extrapolated,
      bounds,
    };
    if (margin(extrapolated) > 0)
      return { success: true, value: { ...base, outcome: "absorb", steps: [] } };

    // Steps along the capture point's lead from the centre, from the base's
    // edge that way.
    const away: IAutoMovieVector3 = horizontal(
      subtract(extrapolated, moment.centre),
    );
    const distance: number = lengthVector3(away);
    const along: IAutoMovieVector3 =
      distance > 0 ? scale(away, 1 / distance) : direction;
    const rim: number = exit(centre, along);
    let left: number = distance <= rim ? 0 : (distance - rim) * diverged;
    if (left >= capturable)
      return { success: true, value: { ...base, outcome: "fall", steps: [] } };
    const steps: IAutoMovieVector3[] = [];
    let from: IAutoMovieVector3 = add(centre, scale(along, rim));
    for (;;) {
      if (left <= caught) {
        steps.push(add(from, scale(along, Math.min(left, reach))));
        return { success: true, value: { ...base, outcome: "step", steps } };
      }
      // Below the fixed point the distance shrinks. Rounding can leave
      // the distance unchanged, making further steps ineffective.
      const next: number = (left - caught) * a;
      if (!(next < left))
        return { success: true, value: { ...base, outcome: "fall", steps: [] } };
      steps.push(add(from, scale(along, reach)));
      from = add(from, scale(along, caught));
      left = next;
    }
  };
}

function refuseMoment(
  moment: IAutoMovieResolveBalanceOutcome.IMoment,
): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> | null {
  if (moment.first !== undefined && (!Number.isFinite(moment.first) || moment.first <= 0))
    return refusePositive("first", moment.first);
  const finite = (p: IAutoMovieVector3): boolean =>
    Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z);
  for (const axis of ["centre", "velocity", "impulse", "at"] as const) {
    const point = moment[axis];
    if (point !== undefined && !finite(point))
      return refuseValue(axis, point, "A finite vector.");
  }
  if (!moment.support.every(finite))
    return refuseValue("support", moment.support, "Finite support points.");
  if (moment.support.length !== 0) return null;
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: "coverage",
        severity: "error",
        axis: "support",
        path: "$input.support",
        value: moment.support,
        expected: "One or more bearing support points.",
        reason: "The balance outcome needs a support point",
        fix: "Supply a point where the body bears on its surroundings.",
      },
    ],
  };
}

function refuseValue(
  axis: string,
  value: unknown,
  expected: string,
): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  return {
    success: false,
    value: null,
    errors: [{
      domain: "constraint",
      kind: "range",
      severity: "error",
      axis,
      path: "$input." + axis,
      value,
      expected,
      reason: "The balance outcome needs a finite " + axis + " within its physical range",
      fix: expected,
    }],
  };
}

function refusePositive(
  axis: "mass" | "length" | "reach" | "step" | "first" | "gravity",
  value: number,
): IAutoMovieResult.IFailure<null, IAutoMovieConstraintError> {
  const unit: string = axis === "mass"
    ? "kg"
    : axis === "gravity"
      ? "m/s²"
      : axis === "step" || axis === "first"
        ? "s"
        : "m";
  const reason: string = axis === "gravity"
    ? "The inverted pendulum needs positive gravity"
    : "The balance outcome needs a positive mass, pendulum length, reach and step time";
  return {
    success: false,
    value: null,
    errors: [
      {
        domain: "constraint",
        kind: "range",
        severity: "error",
        axis,
        path: `$input.${axis}`,
        value,
        expected: `A positive ${axis} in ${unit}.`,
        reason,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit,
        },
        fix: `Give a positive ${axis}.`,
      },
    ],
  };
}
