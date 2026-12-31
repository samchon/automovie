import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import type { IPlayedActs } from "../../../internal/test/staging/IPlayedActs";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertCourseJoins } from "../../../internal/test/staging/assertCourseJoins";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { assertSupportRate } from "../../../internal/test/staging/assertSupportRate";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { placeBox } from "../../../internal/test/staging/placeBox";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { underFeet } from "../../../internal/whole-body/underFeet";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";
import { AutoMovieMotionSeat } from "./AutoMovieMotionSeat";

useStageCompiler();

const { actOf, aside, placed, secondOf, span } = checkVaried;
const person = (who: checkVaried.Who) => aside(who, placeAthlete(who, "f-average", "floor"));

function checkSeat(played: Required<IPlayedActs>, who: checkVaried.Who, y: number): void {
  const seated = secondOf(played, who, "down/end");
  const stands = secondOf(played, who, "up/stands");
  assertNear(secondOf(played, who, "up/begin"), seated, "the rise starts at the handover");
  assertNear(secondOf(played, who, "up/end"), stands, "the rise ends standing");
  const rest = played.frame(who, null, 0).position.y;
  assert.ok(played.frame(who, null, seated).position.y < rest - 0.15);
  assertNear(played.frame(who, null, stands).position.y, rest, who + " stands upright", 0.04);
  for (const side of ["left", "right"] as const) {
    const pose = played.pose(who, seated, side);
    assertNear(pose("seat").position.y, y, who + " sits on the support from the " + side);
    for (const part of ["leftHeel", "rightHeel", "leftToePads", "rightToePads"]) {
      assertNear(pose(part).position.y, 0, part + " planted when seated");
      assertNear(played.frame(who, part, stands, side).position.y, 0, part + " planted when standing");
    }
  }
  assertNear(distanceOf(played.frame(who, null, seated, "left").position, played.frame(who, null, seated).position), 0, "continuous hips");
  assertJoined(played, who, [null, "seat", "leftHeel", "rightHeel", "leftToePads", "rightToePads"], [`${actOf(who)}/down/end`]);
}

test("the pauses before sitting on the floor and getting up vary independently", () => {
  checkVaried({
    seconds: 4.5, body: person,
    numbers: { lowers: span(0.3, "down/begin", "down/still"), waits: span(0.3, "up/begin", "up/seated") },
    act: (who, { lowers, waits }) => {
      const own = { body: who, ground: underFeet(who, STAGE_START), side: "right", form: AutoMovieMotionFloor.FORM } as const;
      return [{
        type: "group", id: actOf(who), statements: [
          AutoMovieMotionFloor.down({ ...own, id: "down", from: STAGE_START, until: at("up/begin"), onto: "seat", still: lowers }),
          AutoMovieMotionFloor.up({ ...own, id: "up", from: at("down/end"), stood: STAGE_START, off: "seat", still: waits }),
        ],
      }];
    },
    holds: (played, who) => {
      checkSeat(played, who, 0);
      const beats = ["down/still", "down/crouches", "down/props", "down/end", "up/seated", "up/props", "up/crouches"];
      assertActJoins(played, who, [null, "seat", "leftPalm", "rightPalm"], beats.map((beat) => `${actOf(who)}/${beat}`));
      assertNear(played.frame(who, "seat", secondOf(played, who, "up/seated"), "left").position.y, 0, "seated until departure");
    },
  });
});

test("the descent to a stool and the gathering before rising vary around the same handover", () => {
  checkVaried({
    seconds: 3, body: person,
    props: (["named", "beside"] as const).map((who) => placeBox({
      id: who + " stool", half: { x: 0.25, y: 0.21, z: 0.25 }, mass: null, at: placed(who, { x: 0, y: 0.21, z: -0.3 }),
    })),
    numbers: { lowers: span(0.66, "down/begin", "down/lowers"), gathers: span(0.35, "up/begin", "up/gathers") },
    act: (who, { lowers, gathers }) => {
      const on = onPart(who + " stool", "top");
      return [{
        type: "group", id: actOf(who), statements: [
          AutoMovieMotionSeat.sit({
            id: "down", from: STAGE_START, until: at("up/begin"), body: who, on, seconds: { lowers, sits: 0.54 }, lowerLean: 0.13, lowerShare: 0.65, leans: 0.08,
          }),
          AutoMovieMotionSeat.rise({
            id: "up", from: at("down/end"), body: who, on, seconds: { gathers, rises: 0.3, stands: 0.35 }, gatherLean: 0.43, riseLean: 0.1,
          }),
        ],
      }];
    },
    holds: (played, who) => {
      checkSeat(played, who, 0.42);
      const path = (beat: string) => actOf(who) + "/" + beat;
      const parts = [null, "chest", "seat", "leftHeel", "rightHeel", "leftToePads", "rightToePads"];
      assertActJoins(played, who, parts, ["down/lowers", "down/sits"].map(path));
      assertCourseJoins(played, who, parts, ["up/gathers", "up/rises", "up/stands", "up/end"].map(path));
      assertSupportRate(played, who, "seat", path("down/sits"), "lands");
      assertSupportRate(played, who, "seat", path("up/gathers"), "leaves");
      const gathered = secondOf(played, who, "up/gathers");
      const rising = secondOf(played, who, "up/rises");
      assertNear(secondOf(played, who, "down/sits") - secondOf(played, who, "down/lowers"), 0.54, "finishes lowering");
      assertNear(played.frame(who, "seat", gathered, "left").position.y, 0.42, "supported through gathering");
      assertNear(rising - gathered, 0.3, "rises after gathering");
      assertNear(secondOf(played, who, "up/stands") - rising, 0.35, "finishes standing");
    },
  });
});

test("one knee bears through the varied rest while the other foot stays planted", () => {
  checkVaried({
    seconds: 4, body: person,
    numbers: { hold: span(0.3, "settled", "kept") },
    cut: ["load", "out", "rightKnee"],
    act: (who, { hold }, stop) => [AutoMovieMotionKneel.kneel({
      ...stop, id: actOf(who), from: STAGE_START, body: who, ground: underFeet(who, STAGE_START), still: 0.3,
      side: "right", on: "one", leans: 0, form: AutoMovieMotionKneel.FORM, braced: false, rises: true,
      seconds: { ...AutoMovieMotionKneel.SHIFTS, step: 0.4, lower: 0.5, settle: 0.3, hold },
    })],
    holds: (played, who) => {
      const start = played.pose(who, 0);
      assertActJoins(played, who, [null, "rightKnee", "leftHeel", "leftToePads"], ["down", "settled", "kept"].map((beat) => `${actOf(who)}/${beat}`));
      for (const moment of ["down", "settled", "kept", "rest"]) {
        const pose = played.pose(who, secondOf(played, who, moment), "left");
        for (const part of ["leftHeel", "leftToePads"])
          assertNear(distanceOf(pose(part).position, start(part).position), 0, part + " at " + moment);
        if (moment === "rest") assertNear(pose(null).position.y, start(null).position.y, "standing again", 0.04);
        else assertNear(pose("rightKnee").position.y, 0, "right knee at " + moment);
      }
    },
  });
});
