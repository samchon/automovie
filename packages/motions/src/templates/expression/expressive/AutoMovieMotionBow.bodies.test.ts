import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { bowLeanError as leanError } from "../../../internal/test/staging/bowLeanError";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { playActs } from "../../../internal/test/staging/playActs";
import { traceBearings } from "../../../internal/test/staging/traceBearings";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionBow } from "./AutoMovieMotionBow";

useStageCompiler();

// The angle is recovered from sampled positions. Compare the stated bound to a microdegree.
const ANGLE_ROUNDOFF = 1e-6;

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
    const error = (second: number, degrees: number) =>
      leanError(played.frame("a", null, second).position, played.frame("a", "chest", second).position, degrees);
    assertNear(error(1, 35), 0, "trunk lean at low", 3 + ANGLE_ROUNDOFF);
    assertNear(error(1.4, 35), 0, "the trunk stays low", 3 + ANGLE_ROUNDOFF);
    for (const side of ["left", "right"] as const) for (const second of [0.3, 1, 1.4, 2]) {
      assertNear(distanceOf(played.frame("a", `${side}Sole`, second).position, played.frame("a", `${side}Sole`, 0).position), 0, `the ${side} sole stays at ${second}`);
    }
    assertActJoins(played, "a", [null, "chest"], ["still", "low", "left"].map((name) => `bows/${name}`));
    assertJoined(played, "a", [null, "chest"], ["bows/risen"]);
    assertNear(error(2, 0), 0, "final inclination", 0.5);
  });

  test("a bow out of another one leans from the stand that it states, and not from where it begins", (): void => {
    const leans = { ...STAGE_START, offset: 1.2 };
    const bow = { body: "a", stays: 0.4, rises: 0.6, tolerance: 3 } as const;
    const played = playActs({
      bodies: [placeAthlete("a", "f-average", "feet")],
      statements: [
        AutoMovieMotionBow.bow({ ...bow, id: "first", from: STAGE_START, until: leans, still: 0.3, lowers: 0.7, degrees: 35 }),
        AutoMovieMotionBow.bow({ ...bow, id: "second", from: leans, stood: STAGE_START, still: 0, lowers: 0.5, degrees: 20 }),
      ],
    });
    const error = (second: number, degrees: number) =>
      leanError(played.frame("a", null, second).position, played.frame("a", "chest", second).position, degrees);
    assertNear(error(1.2, 35), 0, "the first bow is down", bow.tolerance + ANGLE_ROUNDOFF);
    assertNear(error(played.second("second/low"), 20), 0, "the second one leans from upright", bow.tolerance + ANGLE_ROUNDOFF);
    assertNear(error(played.second("second/risen"), 0), 0, "second final inclination", 0.5);
    assertActJoins(played, "a", [null, "chest", "leftSole", "rightSole"], [
      "first/still", "first/low", "second/begin", "second/low", "second/left",
    ]);
  });

  test.each([["right", "left", 1], ["left", "right", -1]] as const)("a curtsy with the %s foot behind sinks over the %s one, and brings that foot home", (behind, front, way): void => {
    const body = placeAthlete("a", "f-average", "feet");
    const played = playActs({
      bodies: [body],
      statements: [AutoMovieMotionBow.curtsy({
        id: "curtsies", from: STAGE_START, body: "a", still: 0.2, steps: 0.4, lowers: 0.5, stays: 0.3, rises: 0.5, settles: 0.3,
        behind, sinks: 0.14, back: 0.3, across: 0.16,
      })],
    }, (one) => traceBearings(one, "a", ["leftHeel", "leftToePads", "rightHeel", "rightToePads"], [`${behind}Foot`, `${behind}Toes`]));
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
    const startToes = start(`${behind}ToePads`).position;
    const placedToes = low(`${behind}ToePads`).position;
    assert.ok(placedToes.z < startToes.z - 0.15, "behind foot steps back");
    assertNear(distanceOf(settled(`${behind}ToePads`).position, startToes), 0, "behind foot returns home", 0.001);
    // It crosses behind the front foot, whose side is that of +X for the left one, and that one stays.
    assert.ok(way * (placedToes.x - startToes.x) > 0.08, "the foot behind crosses over");
    for (const second of [0.6, 1.1, 1.4, 1.9, 2.6]) assertNear(distanceOf(played.frame("a", `${front}Sole`, second).position, start(`${front}Sole`).position), 0, `the front foot stays at ${second}`);
    assertActJoins(played, "a", [null, `${behind}ToePads`, `${front}Sole`], ["still", "placed", "low", "left", "risen", "home"].map((name) => `curtsies/${name}`));
    assertJoined(played, "a", [null, `${behind}ToePads`], ["curtsies/settled"]);
  });
});
