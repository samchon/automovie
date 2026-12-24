import { describe, test } from "vitest";

import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { STAGE_LOCATION as location } from "../../../internal/test/staging/STAGE_LOCATION";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { onPart } from "../../../internal/test/staging/onPart";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { AutoMovieMotionCourt } from "./AutoMovieMotionCourt";

describe("A guard", (): void => {
  test("an end stays between what moves and what it guards", (): void => {
    const half = { x: 0.05, y: 0.05, z: 0.05 };
    const goal = { x: 0, y: 0.6, z: 0.5 };
    const played = playActs({
      seconds: 0.4,
      bodies: [
        placeReacher({ id: "arm", length: 0.5, at: { x: 0, y: 0, z: 0 } }), placeBox({ id: "goal", half, mass: null, at: goal }),
        placeBox({ id: "opponent", half, mass: 1, at: { x: -0.2, y: 1.6, z: 0.9 }, velocity: { x: 0.5, y: 0, z: 0 } }),
      ],
      statements: [AutoMovieMotionCourt.guard({
        id: "guards", location, from: STAGE_START, end: onPart("arm", "tip"), arrives: 0.2, lasts: 0.2, steps: null, raises: [], looks: [], stance: UNSTATED,
        between: [{ frame: onPart("opponent", "middle"), weight: 2 }, { frame: onPart("goal", "middle"), weight: 1 }],
      })],
    });
    for (const [name, second] of [["arrival", 0.2], ["end", 0.4]] as const) assertNear(played.second(`guards/${name}`), second, name);
    for (const second of [0.2, 0.3, 0.39]) {
      const { x, y, z } = played.frame("opponent", "middle", second).position;
      const place = { x: (2 * x + goal.x) / 3, y: (2 * y + goal.y) / 3, z: (2 * z + goal.z) / 3 };
      assertNear(distanceOf(played.frame("arm", "tip", second).position, place), 0, `at ${second}`, 0.002001);
    }
  });
});
