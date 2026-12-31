import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCourseJoins } from "../../../internal/test/staging/assertCourseJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { underFeet } from "../../../internal/whole-body/underFeet";
import { AutoMovieMotionReaction } from "./AutoMovieMotionReaction";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

describe("Reactions under a manner", (): void => {
  test("the same drawn half step drives both catches and each sole stays where it lands", () => {
    checkVaried({
      seconds: 2.5, body: (who) => aside(who, placeAthlete(who, who === "named" ? "f-average" : "m-average", "floor")),
      numbers: { swings: { ...span(0.25, "tipped", "lifts0"), per: "body" } },
      cut: ["tipped", "lifts0", "rightSole"],
      act: (who, { swings }, stop) => [AutoMovieMotionReaction.stagger({
        ...stop, id: actOf(who), from: STAGE_START, body: who, notices: 0.2, way: { x: 0, z: -1 },
        steps: [{ side: "right", goes: 0.35, until: null }, { side: "left", goes: 0.45, until: null }], opening: { left: "caught0", right: "tipped" },
        tips: 0.25, swings, settles: 0.4, tipShare: 0.35, lift: 0.06,
      })],
      holds: (played, who) => {
        const time = (name: string) => secondOf(played, who, name);
        const swing = time("lifts0") - time("tipped");
        const beats = ["still", "tipped", "lifts0", "caught0", "lifts1", "caught1", "stands", "end"];
        assertCourseJoins(played, who, [null, "leftSole", "rightSole"], beats.map((name) => actOf(who) + "/" + name));
        assertNear(time("stands"), time("end"), "stands again");
        for (const [i, foot, distance] of [[0, "rightSole", 0.2], [1, "leftSole", 0.25]] as const) {
          const lift = time("lifts" + i);
          const caught = time("caught" + i);
          assertSupportRate(played, who, foot, actOf(who) + "/caught" + i, "lands");
          assertNear(lift - time(i === 0 ? "tipped" : "caught0"), swing, foot + " rises");
          assertNear(caught - lift, swing, foot + " comes down");
          const start = played.frame(who, foot, 0).position;
          assert.ok(played.frame(who, foot, lift).position.y > start.y + 0.02);
          const place = played.frame(who, foot, caught).position;
          assertNear(place.y, start.y, foot + " lands");
          assert.ok(place.z < start.z - distance);
          for (const t of [time("stands"), played.motion.interval.end])
            assertNear(distanceOf(played.frame(who, foot, t).position, place), 0, foot + " bears");
        }
      },
    });
  });

  test("the delay before a fall moves all the contacts from seat to head together", () => {
    checkVaried({
      seconds: 2, body: (who) => aside(who, placeAthlete(who, who === "named" ? "f-average" : "m-average", "floor", "rounded")),
      numbers: { notices: span(0.2, "begin", "still") },
      cut: ["still", "seated", "seat"],
      act: (who, { notices }, stop) => [AutoMovieMotionReaction.fall({
        ...stop, id: actOf(who), from: STAGE_START, body: who, ground: underFeet(who, STAGE_START), notices, onto: "back",
        seated: 0.5, rolls: 0.4, supine: 0.4, rollLean: -45, seat: -0.54,
      })],
      holds: (played, who) => {
        const still = secondOf(played, who, "still");
        const beats = ["still", "seated", "rolls", "supine", "end"];
        assertCourseJoins(played, who, [null, "seat", "lowerBack", "upperBack", "headBack"], beats.map((name) => actOf(who) + "/" + name));
        for (const [name, delay, part] of [
          ["seated", 0.5, "seat"], ["rolls", 0.9, "lowerBack"],
          ["supine", 1.3, "upperBack"], ["supine", 1.3, "headBack"],
        ] as const) {
          const contact = secondOf(played, who, name);
          assertSupportRate(played, who, part, actOf(who) + "/" + name, "lands");
          assertNear(contact - still, delay, part + " arrival");
          for (const t of [contact, played.motion.interval.end])
            assertNear(played.frame(who, part, t).position.y, 0, part + " on the ground");
        }
      },
    });
  });

  test("a manner draws the beats of giving way, and both feet stay while the trunk leans and recovers", (): void => {
    checkVaried({
      seconds: 2.4, body: (who) => aside(who, who === "named" ? placeStrider(who) : placeAthlete(who, "m-average", "feet")),
      numbers: {
        notices: span(0.2, "begin", "way/goes/still"),
        rises: span(0.35, "way/goes/still", "given"),
        holds: span(0.25, "given", "leaves"),
        recovers: span(0.45, "leaves", "end"),
      },
      cut: ["way/goes/still", "given", "chest"],
      act: (who, { notices, rises, holds, recovers }, stop) => [AutoMovieMotionReaction.give({
        ...stop, id: actOf(who), from: STAGE_START, body: who, how: "pulled", way: { x: 0, z: 1 },
        share: 0.7, chestAngle: 5, side: "right", notices, rises, holds, recovers,
      })],
      holds: (played, who) => {
        const beats = ["way/goes/still", "given", "leaves", "end"];
        assertActJoins(played, who, [null, "chest", "leftSole", "rightSole"], beats.map((name) => actOf(who) + "/" + name));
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
