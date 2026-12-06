import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { preparePoint } from "./preparePoint";

// A rail climbing 30° along +X from its centre, as prepareClimbStairsRailLine
// builds it: `along` its unit direction, `level` that direction's squared
// floor length, `end` the half length a hand may slide.
const SLOPE: number = Math.PI / 6;
const CENTER: IAutoMovieVector3 = { x: 1, y: 0.9, z: 2 };
const ALONG: IAutoMovieVector3 = { x: Math.cos(SLOPE), y: Math.sin(SLOPE), z: 0 };
const LEVEL: number = ALONG.x * ALONG.x + ALONG.z * ALONG.z;

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(
    Math.hypot(actual.x - expected.x, actual.y - expected.y, actual.z - expected.z) <= 1e-12,
    `${actual.x}, ${actual.y}, ${actual.z} against ${expected.x}, ${expected.y}, ${expected.z}`,
  );
}

test("holds the rail straight over the root's place along it", () => {
  const point: (root: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(
    CENTER,
    ALONG,
    LEVEL,
    1.5,
  );
  // 0.6 m along the rail's floor line, wherever the root stands across it:
  // the hold is over that place, 0.6 tan 30° above the centre.
  for (const across of [0, 0.4, -0.3])
    near(point({ x: 1.6, y: 0, z: 2 + across }), {
      x: 1.6,
      y: 0.9 + 0.6 * Math.tan(SLOPE),
      z: 2,
    });
  near(point(CENTER), CENTER);
});

test("stops the hold at the rail's free length", () => {
  const point: (root: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint(
    CENTER,
    ALONG,
    LEVEL,
    1.5,
  );
  const top: IAutoMovieVector3 = {
    x: 1 + 1.5 * Math.cos(SLOPE),
    y: 0.9 + 1.5 * Math.sin(SLOPE),
    z: 2,
  };
  near(point({ x: 4, y: 0, z: 2 }), top);
  near(point({ x: -3, y: 0, z: 2 }), {
    x: 1 - 1.5 * Math.cos(SLOPE),
    y: 0.9 - 1.5 * Math.sin(SLOPE),
    z: 2,
  });
});
