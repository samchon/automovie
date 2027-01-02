import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

const crouch = (who: checkVaried.Who, seconds: AutoMovieMotionKneel.ICrouch["seconds"], stop?: Pick<AutoMovieMotionKneel.ICrouch, "until">) =>
  AutoMovieMotionKneel.crouch({
    ...stop, id: actOf(who), from: STAGE_START, body: who, ground: onPart("ground", "top"), still: 0.3, low: "half", braced: false, seconds,
  });

describe("Crouching under a manner", (): void => {
  test("a manner draws how long a crouch lowers, holds and rises while the hips sink and return", (): void => {
    // The two hips stand at x = 0 and 4. Centre the same eight-metre deck beneath them.
    const { start } = GROUND;
    assert.ok(start?.in.type === "world");
    const deck = { ...GROUND, start: { ...start, place: { ...start.place, position: { ...start.place.position, x: 2 } } } };
    checkVaried({
      seconds: 3,
      props: [deck],
      body: (who) => aside(who, placeStrider(who)),
      numbers: {
        lowers: span(0.6, "still", "lowest"),
        holds: span(0.3, "lowest", "kept"),
        rises: span(0.6, "kept", "stood"),
      },
      act: (who, seconds) => [crouch(who, seconds)],
      holds: (played, who) => {
        const joins = ["still", "lowest", "kept", "stood"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, [null, "leftHeel", "rightHeel", "leftToePads", "rightToePads"], joins);
        const restY = played.frame(who, null, 0).position.y;
        const lowest = secondOf(played, who, "lowest");
        const kept = secondOf(played, who, "kept");
        const stood = secondOf(played, who, "stood");
        for (const second of [0, lowest, kept, stood]) {
          const pose = played.pose(who, second);
          const top = played.frame("ground", "top", second).position;
          assertNear(top.x, 2, "deck centre");
          for (const [foot, offset] of [["left", 0.09], ["right", -0.09]] as const) {
            for (const end of ["Heel", "ToePads"]) {
              const site = pose(foot + end).position;
              assertNear(site.x - top.x, (who === "named" ? -2 : 2) + offset, `${who} ${foot}${end} across the deck`);
              assertNear(site.y, top.y, `${who} ${foot}${end} height`);
              assertNear(site.z - top.z, end === "Heel" ? -0.04 : 0.14, `${who} ${foot}${end} along the deck`);
            }
          }
        }
        assert.ok(played.frame(who, null, lowest).position.y < restY - 0.1, `${who} sinks at lowest`);
        assert.ok(played.frame(who, null, kept).position.y < restY - 0.1, `${who} stays low at kept`);
        assertNear(played.frame(who, null, stood).position.y, restY, `${who} returns to stand`, 0.03);
      },
    });
  });
});
