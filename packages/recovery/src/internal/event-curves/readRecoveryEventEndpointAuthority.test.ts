import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";
import type { IAutoMovieRecoveryEventCurveArc } from "../contracts";

import { createRecoveryEventCurve } from "./createRecoveryEventCurve";
import { createRecoveryEventLine } from "./createRecoveryEventLine";
import { readRecoveryEventEndpointAuthority } from "./readRecoveryEventEndpointAuthority";

describe("readRecoveryEventEndpointAuthority", (): void => {
  test("maps a reversed endpoint by native coordinate and leaves interior cuts unnamed", (): void => {
    const piece = createRecoveryEventLine([0, 0, 0], [6, 0, 0], "a").pieces[0]!;
    const reverse = { ...piece, source: { ...piece.source, start: 1, end: 0.5 } };
    assert.equal(readRecoveryEventEndpointAuthority(reverse, 0), "a.knot1");
    assert.equal(readRecoveryEventEndpointAuthority(reverse, 1), null);
    assert.throws(
      () => readRecoveryEventEndpointAuthority({ ...piece, source: { ...piece.source, end: 1.25 } }, 1),
      /normalized native parameter/u,
    );
  });

  test("keeps the original knot identity of a span behind explicit canonical knots", (): void => {
    const arc: IAutoMovieRecoveryEventCurveArc = createRecoveryEventCurve({ ...pair(), canonicalKnots: [0, 0.75, 1] });
    assert.equal(readRecoveryEventEndpointAuthority(arc.pieces[1]!, 0), "arc.knot1");
    assert.throws(
      () => readRecoveryEventEndpointAuthority({ ...arc.pieces[0]!, source: { ...arc.pieces[0]!.source, start: 2 } }, 0),
      /normalized native parameter/u,
      "an endpoint phase outside the native chart is not an interior endpoint",
    );
  });

  /** Two straight millimetre spans of equal phase width meeting at x = 3. */
  function pair(): IAutoMovieCubicBezierCurve64 {
    return {
      type: "cubicBezier",
      name: "arc",
      closed: false,
      unit: "mm",
      phaseUnit: "mm",
      phaseIntervals: [3, 3],
      spans: [
        [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]],
        [[3, 0, 0], [4, 0, 0], [5, 0, 0], [6, 0, 0]],
      ],
    };
  }
});
