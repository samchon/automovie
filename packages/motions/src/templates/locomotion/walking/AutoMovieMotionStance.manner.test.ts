import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionStance } from "./AutoMovieMotionStance";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;
const stepper = (who: checkVaried.Who) =>
  aside(who, who === "named" ? placeStrider(who) : placeAthlete(who, "m-average", "feet"));

// The difference between two seed readings has one 1 ms staging budget.
// Give each reading half, including the untouched body and the table rows.
const tapSpan = (mean: number, from: string, to: string) => ({ ...span(mean, from, to), error: 0.0005 });

describe("Stance templates under a manner", (): void => {
  test.each(["into", "step"] as const)("a manner varies the load and swing of a single step with %s", (kind) => {
    const into = kind === "into";
    const up = into ? "lift0" : "passes";
    const down = into ? "set0" : "plants";
    const finish = into ? "stance" : "over";
    checkVaried({
      seconds: 2.5,
      body: stepper,
      numbers: {
        loads: span(0.4, "still", "loads"),
        swings: { ...span(0.6, "loads", down), per: "body" },
      },
      cut: ["loads", up, "leftSole"],
      act: (who, { loads, swings }, stop) => {
        const start = { ...stop, id: actOf(who), body: who, from: STAGE_START, still: 0.3, lift: 0.06 };
        const half = { type: "sum", terms: [{ value: swings, factor: 0.5 }] } as const;
        return [into ? AutoMovieMotionStance.into({
          ...start, first: "left", left: { z: 0.2 },
          seconds: { loads, crosses: 0.7, lifts: half, lands: half, settles: 0.45 },
        }) : AutoMovieMotionStance.step({
          ...start, side: "left", to: { z: 0.2 }, loads, swings, bears: 0.45,
          sinks: 0.04, share: 0.8, landingShare: 0.45,
        })];
      },
      holds: (played, who) => {
        const path = (beat: string) => actOf(who) + "/" + beat;
        const leaves = secondOf(played, who, "loads");
        const high = secondOf(played, who, up);
        const lands = secondOf(played, who, down);
        assertNear(high - leaves, lands - high, who + " passes halfway", 0.001);
        const start = played.frame(who, "leftSole", 0).position;
        assert.ok(played.frame(who, "leftSole", high).position.y > start.y + 0.03);
        assertNear(played.frame(who, "leftSole", lands).position.z - start.z, 0.2, who + " lands ahead");
        assertSupportRate(played, who, "leftToePads", path("loads"), "leaves");
        assertSupportRate(played, who, "leftSole", path(down), "lands");
        assertActJoins(played, who, [null, "leftSole", "rightToePads"], ["still", "loads", up, down, finish].map(path));
      },
    });
  });

  test.each(["toes", "sole"] as const)("a manner varies the wait, transfer and return while the %s taps twice", (by) => {
    const last = by === "toes" ? "tap1" : "rested1";
    checkVaried({
      seconds: 2.6,
      body: stepper,
      numbers: {
        still: tapSpan(0.3, "begin", "still"),
        loads: tapSpan(0.3, "still", "over"),
        settles: tapSpan(0.5, last, "home"),
      },
      cut: ["over", "up0", "rightToePads"],
      act: (who, times, stop) => [AutoMovieMotionStance.tap({
        ...stop, id: actOf(who), from: STAGE_START, body: who, side: "right", count: 2, cycle: 0.4, overlap: 0.2, ...times,
        ...(by === "toes" ? { with: by, heelShare: 0.25, lifts: 0.045 } : { with: by, rests: 0.15, lifts: 0.15 }),
      })],
      holds: (played, who) => {
        const start = played.pose(who, 0);
        const heel = start("rightHeel").position;
        const pads = start("rightToePads").position;
        const bearing = start("leftSole").position;
        const over = secondOf(played, who, "over");
        const taps = [0, 1].flatMap((i) => [`up${i}`, `tap${i}`, ...(by === "sole" ? [`rested${i}`] : [])]);
        const beats = ["still", "over", ...taps, "home"];
        assertActJoins(played, who, [null, "leftSole", "rightHeel", "rightToePads"], beats.map((name) => actOf(who) + "/" + name));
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
      act: (who, { lasts }) => [AutoMovieMotionStance.still({ id: actOf(who), from: STAGE_START, body: who, balanced: true, lasts })],
      holds: (played, who) => {
        const end = secondOf(played, who, "end");
        for (const foot of ["leftSole", "rightSole"])
          for (const second of [end / 2, end])
            assertNear(distanceOf(played.frame(who, foot, second, "left").position, played.frame(who, foot, 0).position), 0, `${foot} of ${who} stays at ${second}`);
      },
    });
  });
});
