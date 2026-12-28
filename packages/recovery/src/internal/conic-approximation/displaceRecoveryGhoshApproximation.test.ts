import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieRecoveryConicApproximation } from "../../index";
import { displaceRecoveryGhoshApproximation } from "./displaceRecoveryGhoshApproximation";

describe("displaceRecoveryGhoshApproximation", (): void => {
  test("distinguishes a double hit from a normal lying along an entire edge", (): void => {
    const displace = AutoMovieRecoveryConicApproximation.displaceGhoshApproximation;
    assert.equal(displace({ value: [0.5, 0, 0.5], normal: [-1, 0, 1] }, 0), undefined);
    assert.equal(displace({ value: [0.5, 0.5, 0], normal: [-1, 1, 0] }, 1), undefined);
    assert.equal(displace({ value: [0.5, 0, 0.5], normal: [-1, 0, 1] }, 1), undefined);
    for (const scale of [0.25, 4]) {
      const normal: number[] = [0, -scale, scale];
      assert.equal(displace({ value: [0.5, 0.25, 0.25], normal }, 0), 0.25 / scale);
      assert.equal(displace({ value: [0.5, 0.25, 0.25], normal }, 1), -0.25 / scale);
    }
  });

  test("rejects weights beyond the compactified domain and displacement overflow", (): void => {
    for (const rho of [-0.25, 1.25])
      assert.equal(AutoMovieRecoveryConicApproximation.displaceGhoshApproximation(
        { value: [1, 0, 0], normal: [0, 1, 0] }, rho,
      ), undefined);
    assert.equal(AutoMovieRecoveryConicApproximation.displaceGhoshApproximation(
      { value: [0.5, 0.25, 0.25], normal: [0, -Number.MIN_VALUE, Number.MIN_VALUE] }, 0,
    ), undefined);
  });

  test("finds displacement along the supplied normal", (): void => {
    const found = displaceRecoveryGhoshApproximation({ value: [1, 2, 4], normal: [0, 1, 0] }, 0.5);
    assert.ok(found !== undefined && nclose(found, 2, 1e-12), "the larger root");
    const onConic = displaceRecoveryGhoshApproximation({ value: [1, 0, 0], normal: [0, 1, 0] }, 0.5);
    assert.ok(onConic !== undefined && nclose(onConic, 0, 1e-12), "already on the conic");
  });

  test("returns no displacement for a zero normal", (): void => {
    assert.equal(displaceRecoveryGhoshApproximation({ value: [1, 2, 4], normal: [0, 0, 0] }, 0.5), undefined);
  });
});
