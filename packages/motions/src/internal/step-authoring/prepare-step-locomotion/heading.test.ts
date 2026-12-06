import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { heading } from "./heading";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

test("reads the heading about +Y with +Z at 0° and +X at 90°", () => {
  assert.equal(heading(ORIGIN, { x: 0, y: 0, z: 2 }), 0);
  assert.equal(heading(ORIGIN, { x: 3, y: 0, z: 0 }), 90);
  assert.equal(heading(ORIGIN, { x: -3, y: 0, z: 0 }), -90);
  assert.equal(heading(ORIGIN, { x: 0, y: 0, z: -1 }), 180);
});

test("ignores the height and reads from the first point", () => {
  assert.equal(heading({ x: 1, y: 5, z: 1 }, { x: 2, y: -4, z: 2 }), 45);
});
