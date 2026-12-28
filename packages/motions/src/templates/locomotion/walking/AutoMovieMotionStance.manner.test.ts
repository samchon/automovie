import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionStance } from "./AutoMovieMotionStance";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

// The difference between two seed readings has one 1 ms staging budget.
// Give each reading half, including the untouched body and the table rows.
const tapSpan = (mean: number, from: string, to: string) => ({ ...span(mean, from, to), error: 0.0005 });

describe("Stance templates under a manner", (): void => {
  test.each(["toes", "sole"] as const)("a manner varies the wait, transfer and return while the %s taps twice", (by) => {
    const last = by === "toes" ? "tap1" : "rested1";
    checkVaried({
      seconds: 2.6,
      body: (who) => aside(who, placeStrider(who)),
      numbers: {
        still: tapSpan(0.3, "begin", "still"),
        loads: tapSpan(0.3, "still", "over"),
        settles: tapSpan(0.5, last, "home"),
      },
      act: (who, times) => [AutoMovieMotionStance.tap({
        id: actOf(who), from: STAGE_START, body: who, side: "right", count: 2, cycle: 0.4, ...times,
        ...(by === "toes" ? { with: by, lifts: 0.045 } : { with: by, rests: 0.15, lifts: 0.15 }),
      })],
      holds: (played, who) => {
        const start = played.pose(who, 0);
        const heel = start("rightHeel").position;
        const pads = start("rightToePads").position;
        const bearing = start("leftSole").position;
        const over = secondOf(played, who, "over");
        for (const beat of [0, 1]) {
          const begin = over + beat * (by === "toes" ? 0.4 : 0.55);
          const up = secondOf(played, who, `up${beat}`);
          const down = secondOf(played, who, `tap${beat}`);
          assertNear(up, begin + 0.2, `${who} up ${beat}`);
          assertNear(down, begin + 0.4, `${who} down ${beat}`);
          const rest = by === "toes" ? [] : [secondOf(played, who, `rested${beat}`)];
          for (const end of rest) assertNear(end - down, 0.15, "time on the sole");
          for (const second of [up, down, ...rest]) for (const side of ["left", "right"] as const) {
            const pose = played.pose(who, second, side);
            assertNear(distanceOf(pose("leftSole").position, bearing), 0, "standing sole");
            if (second === up) {
              assert.ok(pose("rightToePads").position.y > pads.y + 0.02);
              if (by === "sole") assert.ok(pose("rightSole").position.y > 0.06);
            } else assertNear(pose("rightToePads").position.y, pads.y, "toe pads down", 0.01);
            if (by === "toes" || second !== up)
              assertNear(distanceOf(pose("rightHeel").position, heel), 0, "heel down");
          }
        }
        const home = secondOf(played, who, "end");
        assertNear(distanceOf(played.frame(who, "rightToePads", home).position, pads), 0, "home");
      },
    });
  });

  test("a manner draws how long a body stands still, and both soles stay put throughout", (): void => {
    checkVaried({
      seconds: 2.2,
      body: (who) => aside(who, placeStrider(who)),
      numbers: { lasts: span(1.2, "begin", "end") },
      act: (who, { lasts }) => [AutoMovieMotionStance.still({ id: actOf(who), from: STAGE_START, body: who, lasts })],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        for (const foot of ["leftSole", "rightSole"])
          for (const second of [end / 2, end])
            assertNear(distanceOf(played.frame(who, foot, second, "left").position, played.frame(who, foot, 0).position), 0, `${foot} of ${who} stays at ${second}`);
      },
    });
  });
});
