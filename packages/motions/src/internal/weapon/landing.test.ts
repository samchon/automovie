import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { landing } from "./landing";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

/** Where the strike meets the surface, in the target frame. */
const TANGENT: IAutoMovieVector3 = { x: 0.1, y: 0, z: 0.2 };

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(a, b) < 1e-12;
}

test("lands and stops on the tangent point itself", () => {
  for (const type of ["land", "stop"] as const)
    assert.deepEqual(landing({ type }, { x: 0, y: 0, z: 1 }, 0.5, 0.1, TANGENT, 0.05), TANGENT, type);
});

test("passes a miss over the surface by its clearance and the normal offset's size", () => {
  assert.ok(near(landing({ type: "miss", clearance: 0.1 }, { x: 0, y: 0, z: 1 }, 0.5, 0.1, TANGENT, -0.05), { ...TANGENT, y: 0.15 }));
});

test("stops a feint short along the strike by the travel it leaves unspent", () => {
  // Through runs along +Z; a feint spending 0.6 of 0.5 m stops 0.2 m short.
  assert.ok(near(landing({ type: "feint", share: 0.6 }, { x: 0, y: 0, z: 2 }, 0.5, 0.1, TANGENT, 0), { ...TANGENT, z: 0 }));
});

test("grazes the width across the strike's horizontal run, or along +X for a strike straight on", () => {
  // A run along +Z crosses toward -X.
  assert.ok(near(landing({ type: "graze" }, { x: 0, y: -1, z: 3 }, 0.5, 0.1, TANGENT, 0), { ...TANGENT, x: 0 }));
  assert.ok(near(landing({ type: "graze" }, { x: 0, y: -1, z: 0 }, 0.5, 0.1, TANGENT, 0), { ...TANGENT, x: 0.2 }));
});
