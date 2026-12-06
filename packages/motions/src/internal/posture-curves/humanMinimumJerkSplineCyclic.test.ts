import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineCyclic } from "./humanMinimumJerkSplineCyclic";
import type { IHumanQuinticSegmentSegment } from "./quintic/IHumanQuinticSegmentSegment";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { humanQuinticSegmentPrepare } from "./quintic/humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentState } from "./quintic/prepareHumanQuinticSegmentState";

function agree(a: number, b: number): boolean {
  return Math.abs(a - b) <= 1e-9 * (1 + Math.abs(a) + Math.abs(b));
}

test("carries jerk and snap across every point of a periodic path, the period's seam included", () => {
  // Flash and Hogan 1985: a quintic per interval, jerk and snap continuous at
  // every via point; the last point joins the first across the period.
  const times: readonly number[] = [0, 0.4, 1.1];
  const values: readonly (readonly number[])[] = [[0], [1], [0.5]];
  const period: number = 1.6;
  const derived: IHumanMinimumJerkSplineDerivatives[] = humanMinimumJerkSplineCyclic(times, values, period);
  const segments: IHumanQuinticSegmentSegment[] = times.map(
    (start: number, j: number): IHumanQuinticSegmentSegment => {
      const k: number = (j + 1) % times.length;
      return humanQuinticSegmentPrepare(
        { position: values[j]!, velocity: derived[j]!.velocity, acceleration: derived[j]!.acceleration },
        { position: values[k]!, velocity: derived[k]!.velocity, acceleration: derived[k]!.acceleration },
        (k === 0 ? times[0]! + period : times[k]!) - start,
      );
    },
  );
  segments.forEach((left: IHumanQuinticSegmentSegment, j: number): void => {
    const right: IHumanQuinticSegmentSegment = segments[(j + 1) % segments.length]!;
    const end: IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(left)(left.end);
    const start: IHumanQuinticSegmentState = prepareHumanQuinticSegmentState(right)(0);
    assert.ok(agree(end.jerk[0]!, start.jerk[0]!), `jerk after ${j}`);
    // Snap of Σ bᵢ τⁱ by t: (24 b₄ + 120 b₅ τ) / T⁴.
    const l: readonly number[] = left.coefficients[0]!;
    const r: readonly number[] = right.coefficients[0]!;
    assert.ok(agree((24 * l[4]! + 120 * l[5]!) / left.end ** 4, (24 * r[4]!) / right.end ** 4), `snap after ${j}`);
  });
});
