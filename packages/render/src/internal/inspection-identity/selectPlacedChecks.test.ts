import type { IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileTestProduction } from "../test/engine/compileTestProduction";
import { selectPlacedChecks } from "./selectPlacedChecks";

test("a sample without declared tracks selects no check", (): void => {
  assert.deepEqual(selectPlacedChecks({ time: { filmTime: 1 } }), []);
});

test("a declared track is checked where it stands and over the step from the frame before", (): void => {
  /** A cart that rolls one metre in a second. */
  function at(x: number): IAutoMovieTransform {
    return { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } };
  }
  const checks = selectPlacedChecks({
    time: { filmTime: 0.5, outputFrame: 2 },
    continuity: {
      production: compileTestProduction([{ shot: "yard", duration: 1 }], 4),
      tracks: [{
        key: "cart rolls", required: true, path: "cart",
        observe: (_shot, seconds) => ({ kind: "present", transform: at(seconds) }),
        maxSpeed: 2, tolerance: { distance: 0.1, angle: 0 },
      }],
    },
  });
  assert.deepEqual(checks, [
    { key: "cart rolls", required: true, input: {
      kind: "transform", path: "cart", observation: { kind: "present", transform: at(0.5) },
    } },
    { key: "cart rolls", required: true, input: {
      kind: "step", path: "cart", boundary: "continuous",
      before: { seconds: 0.25, transform: at(0.25) }, after: { seconds: 0.5, transform: at(0.5) },
      // 2 m/s over a quarter of a second, and the tolerance of 0.1 m.
      maxDistance: 2 * 0.25 + 0.1,
    } },
  ]);
});
