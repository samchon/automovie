import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRecoveryChartBoundary } from "./createRecoveryChartBoundary";

describe("createRecoveryChartBoundary", (): void => {
  const policy = { toleranceMm: 0.01, maxSpans: 16, cornerDegrees: 45 };
  const straight: AutoMovieVector3Tuple[] = [[0, 0, 0], [1, 0, 0], [3, 0, 0]];

  test("fits one canonical boundary shared by a path and its reverse", (): void => {
    const owner = createRecoveryChartBoundary(policy);
    const forward = owner.get(["a", "b", "c"], straight);
    const backward = owner.get(["c", "b", "a"], [...straight].reverse());
    assert.equal(owner.size(), 1);
    assert.equal(forward.id, backward.id);
    assert.notEqual(forward.reversed, backward.reversed);
    // A straight polyline with chord parameterization keeps its chord-length fractions.
    assert.deepEqual(forward.reversed ? [...forward.parameters].reverse().map((p: number): number => 1 - p) : forward.parameters, [0, 1 / 3, 1]);
    assert.deepEqual(forward.corners, [backward.corners[1], backward.corners[0]]);
    // Every control of a straight fit stays on the x axis.
    for (const span of forward.canonicalCurve.spans) for (const point of span) assert.deepEqual([point[1], point[2]], [0, 0]);
  });

  test("splits the fit at a turn sharper than the corner threshold", (): void => {
    const owner = createRecoveryChartBoundary(policy);
    const bent = owner.get(["p", "q", "r"], [[0, 0, 0], [2, 0, 0], [2, 2, 0]]);
    // The right-angle corner at (2,0,0) must end a span exactly.
    assert.ok(bent.fit.curve.spans.length >= 2);
    assert.ok(bent.fit.curve.spans.some((span): boolean => span[3].every((x: number, k: number): boolean => x === [2, 0, 0][k])));
  });

  test("refuses conflicting observations of one identity, collapsed edges and an invalid corner policy", (): void => {
    const owner = createRecoveryChartBoundary(policy);
    owner.get(["a", "b", "c"], straight);
    assert.throws(() => owner.get(["a", "b", "c"], [[0, 0, 0], [1, 0, 0], [4, 0, 0]]), /conflicting physical observations/u);
    assert.throws(() => owner.get(["x", "y", "z"], [[5, 0, 0], [5, 0, 0], [6, 0, 0]]), /collapsed or unrepresentable/u);
    assert.throws(() => owner.get(["x"], [[5, 0, 0]]), /complete private boundary word/u);
    assert.throws(() => createRecoveryChartBoundary({ ...policy, cornerDegrees: 0 }), /strictly between zero and 180/u);
  });
});
