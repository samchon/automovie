import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import { prepareHumanMinimumJerkSplineDerivatives } from "./prepareHumanMinimumJerkSplineDerivatives";
import type { IHumanQuinticSegmentSegment } from "./quintic/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { humanQuinticSegmentPrepare } from "./quintic/humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentState } from "./quintic/prepareHumanQuinticSegmentState";

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} against ${expected}`);
}

test("rests at both ends of a two-point move", () => {
  const [first, last]: IHumanMinimumJerkSplineDerivatives[] = prepareHumanMinimumJerkSplineDerivatives([0, 2])([
    [0, 1],
    [4, -3],
  ]);
  assert.deepEqual(first, { velocity: [0, 0], acceleration: [0, 0] });
  assert.deepEqual(last, { velocity: [0, 0], acceleration: [0, 0] });
});

test("passes a via point on the free rest-to-rest quintic at that quintic's rates", () => {
  // Flash and Hogan 1985: a rest-to-rest move of D in T peaks at its
  // midpoint at 15D/(8T) with no acceleration, so a via point placed there
  // leaves the minimum-jerk path unchanged.
  const [, middle]: IHumanMinimumJerkSplineDerivatives[] = prepareHumanMinimumJerkSplineDerivatives([0, 1, 2])([
    [0],
    [3],
    [6],
  ]);
  near(middle!.velocity[0]!, (15 * 6) / (8 * 2));
  near(middle!.acceleration[0]!, 0);
});

test("stops at the apex of a mirror-symmetric out-and-back", () => {
  const [, middle]: IHumanMinimumJerkSplineDerivatives[] = prepareHumanMinimumJerkSplineDerivatives([0, 1, 2])([
    [0],
    [1],
    [0],
  ]);
  near(middle!.velocity[0]!, 0);
  assert.ok(middle!.acceleration[0]! < 0);
});

/** Relative rounding of the block elimination and one quintic's derivatives. */
const ROUNDING: number = 1e-9;

function agree(a: number, b: number): boolean {
  return Math.abs(a - b) <= ROUNDING * (1 + Math.abs(a) + Math.abs(b));
}

/** The quintics through points with their velocities and accelerations. */
function join(
  times: readonly number[],
  x: readonly (readonly number[])[],
  derived: readonly IHumanMinimumJerkSplineDerivatives[],
): IHumanQuinticSegmentSegment[] {
  return times.slice(1).map(
    (end: number, j: number): IHumanQuinticSegmentSegment =>
      humanQuinticSegmentPrepare(
        { position: x[j]!, velocity: derived[j]!.velocity, acceleration: derived[j]!.acceleration },
        { position: x[j + 1]!, velocity: derived[j + 1]!.velocity, acceleration: derived[j + 1]!.acceleration },
        end - times[j]!,
      ),
  );
}

/** The integrated squared jerk, exact by three-point Gauss-Legendre on the quartic integrand. */
function cost(segments: readonly IHumanQuinticSegmentSegment[]): number {
  const nodes: readonly number[] = [0.5 - Math.sqrt(3 / 5) / 2, 0.5, 0.5 + Math.sqrt(3 / 5) / 2];
  const weights: readonly number[] = [5 / 18, 8 / 18, 5 / 18];
  let sum: number = 0;
  for (const segment of segments) {
    const state: (t: number) => IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(segment);
    nodes.forEach((u: number, k: number): void => {
      for (const j of state(u * segment.end).jerk) sum += weights[k]! * segment.end * j * j;
    });
  }
  return sum;
}

// Four via points in the plane, not on one quintic.
const TIMES: readonly number[] = [0, 0.7, 1.5, 2.6];
const POINTS: readonly (readonly number[])[] = [
  [0, 0],
  [1, -0.5],
  [0.3, 2],
  [2, 1],
];

test("carries velocity, acceleration, jerk and snap across each interior via point", () => {
  // Flash and Hogan 1985: the Euler-Lagrange equation x⁽⁶⁾ = 0 makes jerk and
  // snap continuous at every interior via point.
  const segments: IHumanQuinticSegmentSegment[] = join(
    TIMES,
    POINTS,
    prepareHumanMinimumJerkSplineDerivatives(TIMES)(POINTS),
  );
  for (let j: number = 0; j + 1 < segments.length; ++j) {
    const left: IHumanQuinticSegmentSegment = segments[j]!;
    const right: IHumanQuinticSegmentSegment = segments[j + 1]!;
    const end: IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(left)(left.end);
    const start: IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(right)(0);
    for (let c: number = 0; c < 2; ++c) {
      assert.ok(agree(end.velocity[c]!, start.velocity[c]!), `velocity at ${j + 1}`);
      assert.ok(agree(end.acceleration[c]!, start.acceleration[c]!), `acceleration at ${j + 1}`);
      assert.ok(agree(end.jerk[c]!, start.jerk[c]!), `jerk at ${j + 1}`);
      // Snap of Σ bᵢ τⁱ by t: (24 b₄ + 120 b₅ τ) / T⁴.
      const l: readonly number[] = left.coefficients[c]!;
      const r: readonly number[] = right.coefficients[c]!;
      assert.ok(
        agree((24 * l[4]! + 120 * l[5]!) / left.end ** 4, (24 * r[4]!) / right.end ** 4),
        `snap at ${j + 1}`,
      );
    }
  }
});

test("solves the least integrated squared jerk: an interior nudge raises it evenly either way", () => {
  const derived: IHumanMinimumJerkSplineDerivatives[] = prepareHumanMinimumJerkSplineDerivatives(TIMES)(POINTS);
  const least: number = cost(join(TIMES, POINTS, derived));
  // The cost is quadratic in the derivatives with zero gradient at the optimum.
  function nudged(field: "velocity" | "acceleration", sign: number): number {
    const moved: IHumanMinimumJerkSplineDerivatives[] = derived.map(
      ({ velocity, acceleration }: IHumanMinimumJerkSplineDerivatives): IHumanMinimumJerkSplineDerivatives => ({
        velocity: [...velocity],
        acceleration: [...acceleration],
      }),
    );
    moved[1]![field][0] = moved[1]![field][0]! + sign * 0.05;
    return cost(join(TIMES, POINTS, moved));
  }
  for (const field of ["velocity", "acceleration"] as const) {
    const up: number = nudged(field, 1);
    const down: number = nudged(field, -1);
    assert.ok(up > least && down > least, field);
    assert.ok(agree(up - least, down - least), `${field}: ${up - least} against ${down - least}`);
  }
});
