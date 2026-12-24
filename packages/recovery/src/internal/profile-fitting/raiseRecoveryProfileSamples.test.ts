import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryImageProfileSample } from "@automovie/interface";

import { raiseRecoveryProfileSamples } from "./raiseRecoveryProfileSamples";

describe("raiseRecoveryProfileSamples", (): void => {
  /** A line and a parabola over the height. */
  function sample(yMm: number): IAutoMovieRecoveryImageProfileSample {
    return { yMm, values: [3 - 2 * yMm, yMm * yMm - yMm] };
  }

  test("puts four equal heights on the parabola through three samples", (): void => {
    const raised = raiseRecoveryProfileSamples([sample(1), sample(3), sample(10)]);
    assert.deepEqual(raised.map(({ yMm }): number => yMm), [1, 4, 7, 10]);
    for (const { yMm, values } of raised)
      assert.ok(nclose(values[0]!, 3 - 2 * yMm, 1e-12) && nclose(values[1]!, yMm * yMm - yMm, 1e-12), String(yMm));
  });

  test("runs straight between two samples and leaves one or four as they are", (): void => {
    // The chord of y^2 - y over [0, 6] is 5 y.
    const raised = raiseRecoveryProfileSamples([sample(0), sample(6)]);
    assert.deepEqual(raised.map(({ yMm }): number => yMm), [0, 2, 4, 6]);
    for (const { yMm, values } of raised) assert.ok(nclose(values[1]!, 5 * yMm, 1e-12), String(yMm));
    for (const given of [[sample(2)], [1, 2, 4, 8].map(sample)])
      assert.equal(raiseRecoveryProfileSamples(given), given);
  });
});
