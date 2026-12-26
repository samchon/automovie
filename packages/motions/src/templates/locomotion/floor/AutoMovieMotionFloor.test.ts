import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placePerson } from "../../../internal/test/staging/placePerson";
import { playActs } from "../../../internal/test/staging/playActs";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";

useStageCompiler();

const GROUND_TOP = onPart("ground", "top");

const LAST_BEAT: Readonly<Record<AutoMovieMotionFloor.Onto, string>> = {
  seat: "seated", back: "supine", front: "prone", hands: "plank", fours: "fours",
};

describe("Going down to the floor and rising back up", (): void => {
  test.each(["seat", "back", "front", "hands", "fours"] as const)("down and up play through the SDK for %s with continuity", (onto): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const side = onto === "fours" || onto === "hands" ? "left" : "right";
    const played = playActs({
      bodies: [GROUND, body], declarations: [declaration],
      statements: [
        AutoMovieMotionFloor.down({ id: "down", from: STAGE_START, until: { type: "instant", id: "up/begin" }, body: "a", onto, side, ground: GROUND_TOP }),
        AutoMovieMotionFloor.up({ id: "up", from: { type: "instant", id: "down/end" }, stood: STAGE_START, body: "a", off: onto, side, ground: GROUND_TOP }),
      ],
    });
    const downEnd: number = played.second("down/end");
    assertNear(played.second("up/begin"), downEnd, "up starts at the end of down");
    const upEnd: number = played.second("up/end");
    assertNear(played.second(`down/${LAST_BEAT[onto]}`), downEnd, `${onto} down ends at last beat`);
    assert.ok(played.second("down/still") < downEnd && downEnd < played.second("up/stands"), `${onto} beat order`);
    assertNear(played.second("up/stands"), upEnd, `${onto} up ends standing`);
    const restY: number = played.frame("a", null, 0).position.y;
    assert.ok(played.frame("a", null, downEnd).position.y < restY - 0.15, `${onto} lowers hips`);
    assertNear(played.frame("a", null, upEnd).position.y, restY, `${onto} returns hips to standing height`, 0.04);
    // Continuity at the down -> up join.
    const l = played.frame("a", null, downEnd, "left").position;
    const r = played.frame("a", null, downEnd).position;
    assertNear(distanceOf(l, r), 0, `${onto} down/up join continuity`, 0.01);
  });

  test("down and up honor custom seconds overrides", (): void => {
    const { body, declaration } = placePerson({ id: "a", person: "f-average", at: ORIGIN });
    const played = playActs({
      bodies: [GROUND, body], declarations: [declaration],
      statements: [
        AutoMovieMotionFloor.down({ id: "down", from: STAGE_START, until: { type: "instant", id: "up/begin" }, body: "a", onto: "seat", ground: GROUND_TOP, seconds: { seated: 0.9 } }),
        AutoMovieMotionFloor.up({ id: "up", from: { type: "instant", id: "down/end" }, stood: STAGE_START, body: "a", off: "seat", ground: GROUND_TOP, seconds: { stands: 0.9 } }),
      ],
    });
    assert.ok(played.second("down/seated") > played.second("down/still") + 0.8, "down custom seconds applied");
    assert.ok(played.second("up/stands") > played.second("down/end") + 1.1, "up custom seconds applied");
  });
});
