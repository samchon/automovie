import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { findHumanLateralReachLean } from "./findHumanLateralReachLean";

describe("findHumanLateralReachLean (#4780)", () => {
  function lateralShoulder(degrees: number): IAutoMovieVector3 {
    return { x: degrees * 0.01, y: 1.4, z: 0 };
  }

  test("finds the least lateral lean reaching the target line within REFINEMENT_ANGLE", () => {
    // Target at x = 0.137 m: exact crossing is 13.7 degrees.
    const target: IAutoMovieVector3 = { x: 0.137, y: 1.4, z: 0.2 };
    const limit: number = 32;
    let reads: number = 0;
    const lean: number = findHumanLateralReachLean({
      shoulder: (degrees: number): IAutoMovieVector3 => {
        ++reads;
        return lateralShoulder(degrees);
      },
      target,
      side: 1,
      reach: 0.5,
      limit,
    });

    assert.ok(
      lean >= 13.7 && lean - 13.7 <= AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
      `lean=${lean}`,
    );
    const expectedBisections: number = Math.ceil(
      Math.log2(limit / AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE),
    );
    assert.equal(reads, 2 + expectedBisections);
  });

  test("short-circuits with minimal reads when limit is zero, already reachable, or unreachable", () => {
    let zeroLimitReads: number = 0;
    assert.equal(
      findHumanLateralReachLean({
        shoulder: (degrees: number): IAutoMovieVector3 => {
          ++zeroLimitReads;
          return lateralShoulder(degrees);
        },
        target: { x: 0.2, y: 1.4, z: 0 },
        side: 1,
        reach: 0.5,
        limit: 0,
      }),
      0,
    );
    assert.equal(zeroLimitReads, 0);

    let alreadyReads: number = 0;
    assert.equal(
      findHumanLateralReachLean({
        shoulder: (degrees: number): IAutoMovieVector3 => {
          ++alreadyReads;
          return lateralShoulder(degrees);
        },
        target: { x: -0.05, y: 1.4, z: 0.1 },
        side: 1,
        reach: 0.5,
        limit: 30,
      }),
      0,
    );
    assert.equal(alreadyReads, 1);

    let unreachableReads: number = 0;
    assert.equal(
      findHumanLateralReachLean({
        shoulder: (degrees: number): IAutoMovieVector3 => {
          ++unreachableReads;
          return lateralShoulder(degrees);
        },
        target: { x: 0.9, y: 1.4, z: 0 },
        side: 1,
        reach: 0.5,
        limit: 30,
      }),
      30,
    );
    assert.equal(unreachableReads, 2);
  });
});
