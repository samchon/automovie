import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryImageProfilesFitting } from "@automovie/interface";

import { RecoveryExtentRefusal } from "./RecoveryExtentRefusal";
import { fitRecoveryImageProfiles } from "./fitRecoveryImageProfiles";

describe("fitRecoveryImageProfiles", (): void => {
  type Sample = IAutoMovieRecoveryImageProfilesFitting.ISamples[number];

  /** Rows of radii then centres, each linear in the station. */
  function rows(radius: (yMm: number) => number): Sample[] {
    return [0, 100, 200, 300].map(
      (yMm: number): Sample => ({ yMm, values: [radius(yMm), 2 * radius(yMm), yMm, -yMm] }),
    );
  }

  function close(actual: readonly number[], expected: readonly number[]): void {
    assert.equal(actual.length, expected.length);
    for (const [index, value] of expected.entries())
      assert.ok(Math.abs(actual[index] - value) <= 1e-12, `${actual[index]} vs ${value} at ${index}`);
  }

  test("names the fitted profiles as radii then centres of an elliptic loft in metres", (): void => {
    const { loft, rankRatio } = fitRecoveryImageProfiles(rows((yMm: number): number => 100 + yMm), 1, 1e-10);
    assert.equal(loft.spans.length, 1);
    const span = loft.spans[0];
    assert.ok(Math.abs(span.interval.lowerY) <= 1e-12 && Math.abs(span.interval.upperY - 0.3) <= 1e-12);
    close(span.radiusX, [0.1, 0.2, 0.3, 0.4]);
    close(span.radiusZ, [0.2, 0.4, 0.6, 0.8]);
    close(span.centreX, [0, 0.1, 0.2, 0.3]);
    close(span.centreZ, [0, -0.1, -0.2, -0.3]);
    assert.ok(rankRatio > 0);
  });

  test("refuses a radius control that is not positive", (): void => {
    // A radius falling from 100 to 0 mm puts its last control at 0.
    assert.throws(
      () => fitRecoveryImageProfiles(rows((yMm: number): number => 100 - yMm / 3), 1, 1e-10),
      (error: unknown): boolean => {
        assert.ok(error instanceof RecoveryExtentRefusal);
        const { profile, lowerYMm, upperYMm, lowestMm } = error.extent;
        assert.equal(profile, "radiusX");
        close([lowerYMm, upperYMm, lowestMm], [0, 300, 0]);
        return true;
      },
    );
  });
});
