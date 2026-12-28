import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import type { IAutoMovieRecoveryEventCurveArc } from "../contracts";

import { concatenateRecoveryEventCurves } from "../event-curves/concatenateRecoveryEventCurves";
import { createRecoveryEventLine } from "../event-curves/createRecoveryEventLine";
import { readRecoveryEventCurveControls } from "../event-curves/readRecoveryEventCurveControls";
import { prepareRecoveryAnnularCompilation } from "./prepareRecoveryAnnularCompilation";

describe("prepareRecoveryAnnularCompilation", (): void => {
  /** A closed square of side 2 mm at height z, joined from four named lines. */
  function square(z: number, id: string, close: boolean = true): IAutoMovieRecoveryEventCurveArc {
    const corners: AutoMovieVector3Tuple[] = [[0, 0, z], [2, 0, z], [2, 2, z], [0, 2, z], close ? [0, 0, z] : [0, 1, z]];
    return concatenateRecoveryEventCurves(
      corners.slice(1).map((end: AutoMovieVector3Tuple, k: number): IAutoMovieRecoveryEventCurveArc =>
        createRecoveryEventLine(corners[k], end, `${id}.side${k}`)),
      id,
    );
  }

  test("joins the two closed paths' first knots with one seam used on both sides", (): void => {
    const bottom: IAutoMovieRecoveryEventCurveArc = square(0, "bottom");
    const top: IAutoMovieRecoveryEventCurveArc = square(5, "top");
    const chart = prepareRecoveryAnnularCompilation(bottom, top, "sleeve");
    assert.equal(chart.periodic, true);
    assert.equal(chart.left, chart.right);
    assert.equal(chart.bottom, bottom);
    assert.equal(chart.top, top);
    assert.equal(chart.left.id, "sleeve.periodic-seam");
    const controls = readRecoveryEventCurveControls(chart.left.pieces[0]);
    assert.deepEqual([controls[0], controls[3]], [[0, 0, 0], [0, 0, 5]]);
    // The seam inherits the endpoint authorities of the paths it joins.
    assert.deepEqual(chart.left.pieces[0].source.endpointAuthorities, ["bottom.side0.knot0", "top.side0.knot0"]);
  });

  test("refuses an unnamed chart and an open boundary path", (): void => {
    assert.throws(() => prepareRecoveryAnnularCompilation(square(0, "bottom"), square(5, "top"), " "), /named, exactly closed/u);
    assert.throws(
      () => prepareRecoveryAnnularCompilation(square(0, "bottom", false), square(5, "top"), "sleeve"),
      /named, exactly closed/u,
    );
  });
});
