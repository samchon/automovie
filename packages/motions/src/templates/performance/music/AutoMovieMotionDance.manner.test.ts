import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionDance } from "./AutoMovieMotionDance";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

describe("Dancing under a manner", (): void => {
  test("a varied first step and close after two steps leave both landings on their written beats", () => {
    checkVaried({
      seconds: 2.5, body: (who) => aside(who, placeStrider(who)),
      numbers: {
        closes: span(0.5, "two", "stood"),
        ahead: {
          mean: 0.1, spread: 0.02, error: 0.001001,
          read: (played, who) => played.frame(who, "leftSole", secondOf(played, who, "one")).position.z - played.frame(who, "leftSole", 0).position.z,
        },
      },
      cut: ["off one", "mid one", "leftSole"],
      act: (who, { closes, ahead }, stop) => [AutoMovieMotionDance.steps({
        ...stop, id: actOf(who), from: STAGE_START, body: who, by: "scene", lift: 0.06, closes, endFacing: 0,
        opening: { left: "off one", right: "off two" },
        steps: [
          { name: "one", at: 0.8, side: "left", until: null, foot: { z: ahead }, air: 0.4, bears: "Sole", facing: 0 },
          { name: "two", at: 1.6, side: "right", until: null, foot: { z: 0.1 }, air: 0.4, bears: "Sole", facing: 0 },
        ],
      })],
      holds: (played, who) => {
        const start = played.pose(who, 0);
        const stood = secondOf(played, who, "stood");
        const beats = ["off one", "mid one", "one", "off two", "mid two", "two", "stood"];
        assertActJoins(played, who, [null, "leftSole", "rightSole"], beats.map((name) => actOf(who) + "/" + name));
        assertNear(secondOf(played, who, "end"), stood, "closes at rest");
        for (const [beat, foot, at] of [["one", "leftSole", 0.8], ["two", "rightSole", 1.6]] as const) {
          const rest = start(foot).position;
          assertNear(secondOf(played, who, beat), at, beat);
          assertNear(secondOf(played, who, "off " + beat), at - 0.4, "off " + beat);
          assert.ok(played.frame(who, foot, secondOf(played, who, "mid " + beat)).position.y > rest.y + 0.03);
          // The left step is drawn. Its length is read above, and here it goes straight ahead and stays.
          const landed = beat === "one" ? played.frame(who, foot, at).position.z : rest.z + 0.1;
          for (const second of [at, stood])
            assertNear(distanceOf(played.frame(who, foot, second).position, { ...rest, z: landed }), 0, who + " " + foot);
        }
      },
    });
  });

  test("a manner draws the opening, beat and closing times of a sway while the hips sway to each side", (): void => {
    checkVaried({
      seconds: 2.5,
      body: (who) => aside(who, placeStrider(who)),
      numbers: {
        opens: { ...span(0.6, "begin", "beat1"), per: "body" },
        seconds: { ...span(0.5, "beat1", "up1", 0.5), per: "body" },
        closes: span(0.4, "up1", "stood"),
      },
      cut: ["still", "beat1"],
      act: (who, { opens, seconds, closes }, stop) => [
        AutoMovieMotionDance.sway({
          ...stop, id: actOf(who),
          from: STAGE_START,
          body: who,
          opens,
          seconds,
          overlap: 0.2,
          passes: 0,
          closes,
          aside: 0.04,
          trails: 0.2,
          sinks: 0.02,
        }),
      ],
      holds: (played, who) => {
        const restX = played.frame(who, null, 0).position.x;
        const restY = played.frame(who, null, 0).position.y;
        const beat1 = secondOf(played, who, "beat1");
        const stood = secondOf(played, who, "stood");
        const up = secondOf(played, who, "up1");
        const beats = ["still", "beat1", "up1", "stood"];
        assertActJoins(played, who, [null, "leftSole", "rightSole"], beats.map((name) => actOf(who) + "/" + name));
        assertNear(secondOf(played, who, "still"), beat1 / 2, "the first half of the opening", 0.001);
        assertNear(secondOf(played, who, "end"), stood, "the sway closes at rest", 0.001);
        for (const second of [beat1, up]) {
          const left = played.pose(who, second, "left");
          const right = played.pose(who, second, "right");
          assertNear(distanceOf(left(null).position, right(null).position), 0, "continuous sway", 0.001);
          for (const foot of ["leftHeel", "rightHeel", "leftToePads", "rightToePads"]) {
            const start = played.frame(who, foot, 0).position;
            for (const pose of [left, right]) assertNear(distanceOf(pose(foot).position, start), 0, foot, 0.001);
          }
        }
        assert.ok(played.frame(who, null, beat1).position.x > restX + 0.01, `${who} sways left on beat1`);
        assert.ok(played.frame(who, null, beat1).position.y < restY - 0.005, `${who} sinks on beat1`);
        for (const side of ["left", "right"] as const) {
          const planted = played.frame(who, `${side}Sole`, 0).position;
          assertNear(distanceOf(played.frame(who, `${side}Sole`, stood).position, planted), 0, `${who} ${side} sole stays`, 0.003);
        }
      },
    });
  });
});
