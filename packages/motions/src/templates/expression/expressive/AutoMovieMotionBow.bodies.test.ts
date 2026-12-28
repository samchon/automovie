import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionBow } from "./AutoMovieMotionBow";

useStageCompiler();

/** Degrees by which one place lies ahead of upright over another. */
const lean = (from: IAutoMovieVector3, to: IAutoMovieVector3): number => (AutoMovieGeometryMath.atan2(to.z - from.z, to.y - from.y) * 180) / Math.PI;

describe("Bowing and curtsying of a person", (): void => {
  test("a bow leans the trunk over feet that stay, and brings it upright again", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionBow.bow({
        id: "bows", from: STAGE_START, body: "a", still: 0.3, lowers: 0.7, stays: 0.4, rises: 0.6, degrees: 35, tolerance: 3,
      })],
    });
    for (const [name, second] of [["still", 0.3], ["low", 1.0], ["left", 1.4], ["risen", 2.0], ["end", 2.0]] as const) {
      assertNear(played.second(`bows/${name}`), second, name);
    }
    const trunk = (second: number): number => lean(played.frame("a", null, second).position, played.frame("a", "chest", second).position);
    assertNear(trunk(1), 35, "trunk lean at low", 4);
    assertNear(trunk(1.4), 35, "the trunk stays low", 4);
    for (const side of ["left", "right"] as const) for (const second of [0.3, 1, 1.4, 2]) {
      assertNear(distanceOf(played.frame("a", `${side}Sole`, second).position, played.frame("a", `${side}Sole`, 0).position), 0, `the ${side} sole stays at ${second}`);
    }
    assertNear(trunk(2), 0, "trunk returns upright at risen", 6);
    assertJoined(played, "a", [null, "chest"], ["still", "low", "left", "risen"].map((name) => `bows/${name}`));
  });

  test("a curtsy sinks over a foot behind, and brings that foot home", (): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionBow.curtsy({
        id: "curtsies", from: STAGE_START, body: "a", still: 0.2, steps: 0.4, lowers: 0.5, stays: 0.3, rises: 0.5, settles: 0.3,
        behind: "right", sinks: 0.14, back: 0.3, across: 0.16,
      })],
    });
    for (const [name, second] of [["still", 0.2], ["placed", 0.6], ["low", 1.1], ["left", 1.4], ["risen", 1.9], ["home", 2.3], ["settled", 2.6], ["end", 2.6]] as const) {
      assertNear(played.second(`curtsies/${name}`), second, name);
    }
    const start = played.pose("a", 0);
    const low = played.pose("a", 1.1);
    const settled = played.pose("a", 2.6);
    const startHipsY: number = start(null).position.y;
    const lowHipsY: number = low(null).position.y;
    assert.ok(lowHipsY < startHipsY - 0.08, "hips sink during curtsy");
    assertNear(settled(null).position.y, startHipsY, "hips return at settled", 0.02);
    const startToes = start("rightToePads").position;
    const placedToes = low("rightToePads").position;
    assert.ok(placedToes.z < startToes.z - 0.15, "behind foot steps back");
    assertNear(distanceOf(settled("rightToePads").position, startToes), 0, "behind foot returns home", 0.02);
    // It crosses behind the front foot, which is the left one at +X, and that one stays.
    assert.ok(placedToes.x > startToes.x + 0.08, "the foot behind crosses over");
    for (const second of [0.6, 1.1, 1.4, 1.9, 2.6]) assertNear(distanceOf(played.frame("a", "leftSole", second).position, start("leftSole").position), 0, `the front foot stays at ${second}`);
    assertJoined(played, "a", [null, "rightToePads"], ["still", "placed", "low", "left", "risen", "home", "settled"].map((name) => `curtsies/${name}`));
  });
});
