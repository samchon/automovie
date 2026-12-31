import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePolylineFitInput,
} from "@automovie/interface";

import { AutoMovieRecoveryBezierFit } from "../index";

describe("AutoMovieRecoveryBezierFit.fit", (): void => {
  function request(
    pointsMm: AutoMovieVector3Tuple[],
    patch: Partial<IAutoMoviePolylineFitInput> = {},
  ): IAutoMoviePolylineFitInput {
    return {
      name: "public-fit",
      pointsMm,
      closed: false,
      corners: [],
      toleranceMm: 0.1,
      maxSpans: 4,
      parameterization: "chord",
      ...patch,
    };
  }

  test("fits open, cornered, curved and closed polylines across scales and axes through the public API", (): void => {
    // 1. Straight open segment with exact thirds handles.
    const line = AutoMovieRecoveryBezierFit.fit(
      request([
        [0, 0, 0],
        [6, 0, 0],
      ]),
    );
    assert.equal(line.success, true);
    assert.deepEqual(line.value.curve.spans, [
      [
        [0, 0, 0],
        [2, 0, 0],
        [4, 0, 0],
        [6, 0, 0],
      ],
    ]);
    assert.equal(line.value.toleranceMet, true);

    // 2. Cornered L-path on another axis and scale, observing accepted spans in order.
    const observed: [number, number, number, number][] = [];
    const cornered = AutoMovieRecoveryBezierFit.fit(
      request(
        [
          [0, 0, 0],
          [0, 10, 0],
          [0, 20, 0],
          [0, 20, 10],
          [0, 20, 20],
        ],
        { corners: [2], maxSpans: 2 },
      ),
      (span: number, first: number, last: number, params: readonly number[]): void => {
        observed.push([span, first, last, params.length]);
      },
    );
    assert.equal(cornered.success, true);
    assert.deepEqual(observed, [
      [0, 0, 2, 3],
      [1, 2, 4, 3],
    ]);
    assert.deepEqual(cornered.value.curve.phaseIntervals, [20, 20]);

    // 3. Closed square loop splits cleanly and preserves perimeter length.
    const closed = AutoMovieRecoveryBezierFit.fit(
      request(
        [
          [0, 0, 0],
          [5, 0, 0],
          [5, 5, 0],
          [0, 5, 0],
        ],
        { closed: true, maxSpans: 8 },
      ),
    );
    assert.equal(closed.success, true);
    assert.equal(closed.value.curve.closed, true);
    const perimeter: number = closed.value.curve.phaseIntervals.reduce(
      (sum: number, width: number): number => sum + width,
      0,
    );
    assert.ok(Math.abs(perimeter - 20) <= 1e-12);
  });

  test("returns partial fits for invalid tolerance or span budget and refuses damaged polylines with zero observer calls", (): void => {
    for (const [patch, path] of [
      [{ toleranceMm: 0 }, "$input.toleranceMm"],
      [{ maxSpans: 0 }, "$input.maxSpans"],
    ] as const) {
      const partial = AutoMovieRecoveryBezierFit.fit(
        request(
          [
            [0, 0, 0],
            [3, 0, 0],
          ],
          patch,
        ),
      );
      assert.equal(partial.success, false);
      assert.ok(partial.value !== null);
      assert.equal(partial.value.curve.spans.length, 1);
      assert.deepEqual(
        partial.errors.map((err) => err.path),
        [path],
      );
    }

    const refusals: readonly IAutoMoviePolylineFitInput[] = [
      request([[0, 0, 0]]),
      request(
        [
          [0, 0, 0],
          [1, 0, 0],
        ],
        { closed: true },
      ),
      request([
        [0, 0, 0],
        [0, 0, 0],
      ]),
      request(
        [
          [0, 0, 0],
          [2, 0, 0],
        ],
        { corners: [5] },
      ),
    ];
    for (const invalid of refusals) {
      let calls: number = 0;
      const refused = AutoMovieRecoveryBezierFit.fit(invalid, (): void => {
        ++calls;
      });
      assert.equal(refused.success, false);
      assert.equal(refused.value, null);
      assert.ok(refused.errors.length >= 1);
      assert.equal(calls, 0);
    }
  });
});
