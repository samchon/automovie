import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

useStageCompiler();

describe("Sitting down and rising from a seat", (): void => {
  test.each([0.42, 0.5])("sit and rise play through the SDK at seat height %d m with leans, custom seconds, order, and continuity", (seatHeight): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const stool = placeBox({ id: "stool", half: { x: 0.25, y: seatHeight / 2, z: 0.25 }, mass: null, at: { x: 0, y: seatHeight / 2, z: -0.3 } });
    const played = playActs({
      bodies: [GROUND, body, stool], declarations: [declaration],
      statements: [
        AutoMovieMotionSeat.sit({ id: "sits", from: STAGE_START, until: { type: "instant", id: "rises/begin" }, body: "a", on: onPart("stool", "top"), seconds: 1.2, leans: 0.08 }),
        AutoMovieMotionSeat.rise({ id: "rises", from: { type: "instant", id: "sits/end" }, body: "a", on: onPart("stool", "top"), seconds: 1.0, leans: 0.08 }),
      ],
    });
    assertNear(played.second("sits/lowers"), 0.55 * 1.2, "sits lowers");
    assertNear(played.second("sits/sits"), 1.2, "sits arrives");
    assertNear(played.second("rises/gathers"), 1.2 + 0.35, "rises gathers");
    assertNear(played.second("rises/rises"), 1.2 + 0.65, "rises rises");
    assertNear(played.second("rises/stands"), 2.2, "rises stands");
    assertNear(played.frame("a", "seat", 1.2).position.y, seatHeight, "seat rests at stool height", 0.03);
    assert.ok(played.frame("a", "chest", 1.2).position.z > played.frame("a", null, 1.2).position.z + 0.02, "leans brings chest ahead of hips");
    assertNear(played.frame("a", null, 2.2).position.y, played.frame("a", null, 0).position.y, "rises back to standing height", 0.04);
    // Continuity at sit -> rise join.
    const l = played.frame("a", null, 1.2, "left").position;
    const r = played.frame("a", null, 1.2).position;
    assertNear(distanceOf(l, r), 0, "sit/rise join continuity", 0.005);
  });

  test("sit honors until cancellation", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const stool = placeBox({ id: "stool", half: { x: 0.25, y: 0.22, z: 0.25 }, mass: null, at: { x: 0, y: 0.22, z: -0.3 } });
    const played = playActs({
      seconds: 1.6, bodies: [GROUND, body, stool], declarations: [declaration],
      statements: [AutoMovieMotionSeat.sit({ id: "sits", from: STAGE_START, until: { ...STAGE_START, offset: 0.6 }, body: "a", on: onPart("stool", "top"), seconds: 1.4 })],
    });
    assert.ok(played.frame("a", "seat", 1.4).position.y > 0.44 + 0.05, "cancelled sit stops before resting on stool");
  });
});
