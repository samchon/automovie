import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

describe("Reactions under a manner", (): void => {
  test("a manner draws the beats of giving way, and both feet stay while the trunk leans and recovers", (): void => {
    checkVaried({
      seconds: 2.4, body: (who) => aside(who, placeStrider(who)),
      numbers: {
        notices: span(0.2, "begin", "way/goes/still"),
        rises: span(0.35, "way/goes/still", "given"),
        holds: span(0.25, "given", "leaves"),
        recovers: span(0.45, "leaves", "end"),
      },
      act: (who, { notices, rises, holds, recovers }) => [AutoMovieMotionReaction.give({
        id: actOf(who), from: STAGE_START, body: who, how: "pulled", way: { x: 0, z: 1 },
        share: 0.7, chestAngle: 5, side: "right", notices, rises, holds, recovers,
      })],
      holds: (played, who) => {
        const startChest = played.frame(who, "chest", 0).position.z;
        const givenChest = played.frame(who, "chest", secondOf(played, who, "given"), "left").position.z;
        const endChest = played.frame(who, "chest", secondOf(played, who, "end"), "left").position.z;
        assert.ok(givenChest > startChest + 0.03, `${who} leans forward at given`);
        assertNear(endChest, startChest, `${who} recovers upright`, 0.03);
        for (const moment of ["given", "leaves", "end"]) {
          const second = secondOf(played, who, moment);
          for (const foot of ["leftSole", "rightSole"])
            assertNear(distanceOf(played.frame(who, foot, second, "left").position, played.frame(who, foot, 0).position), 0, `${foot} of ${who} stays at ${moment}`);
        }
      },
    });
  });
});
