import type { IAutoMovieInspectionTrail } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWorldRootSample } from "./IWorldRootSample";
import { worldRootSamplesAt } from "./worldRootSamplesAt";

describe("worldRootSamplesAt", (): void => {
  /** A motion sample at `filmTime`. */
  function sample(filmTime: number): IAutoMovieInspectionTrail.ISample {
    return { time: { filmTime }, entry: null, projection: { status: "behind" } };
  }

  /** A trail of `path` sampled at the film seconds, each root at (s, 2s, 3s). */
  function trail(path: string, seconds: number[], motion: boolean = true): IAutoMovieInspectionTrail {
    return {
      path,
      times: seconds,
      positions: seconds.flatMap((s: number): number[] => [s, 2 * s, 3 * s]),
      stationary: false,
      ...(motion ? { motion: { samples: seconds.map(sample) } } : {}),
    };
  }

  test("reads the exact sample's detail and world root", (): void => {
    const trails: IAutoMovieInspectionTrail[] = [trail("anna/root", [0, 0.5, 1])];
    const found: readonly IWorldRootSample[] = worldRootSamplesAt(trails, "anna/root", 0.5);
    assert.deepEqual(found, [
      { detail: trails[0]?.motion?.samples[1], root: { x: 0.5, y: 1, z: 1.5 } },
    ]);
  });

  test("skips other paths, trails without motion and inexact seconds", (): void => {
    const trails: IAutoMovieInspectionTrail[] = [
      trail("ben/root", [0.5]),
      trail("anna/root", [0.5], false),
      trail("anna/root", [0.25, 0.75]),
    ];
    assert.deepEqual(worldRootSamplesAt(trails, "anna/root", 0.5), []);
  });

  test("stops at a second match, which makes the match ambiguous", (): void => {
    const trails: IAutoMovieInspectionTrail[] = [
      trail("anna/root", [1, 1]),
      trail("anna/root", [1]),
    ];
    assert.equal(worldRootSamplesAt(trails, "anna/root", 1).length, 2);
  });
});
