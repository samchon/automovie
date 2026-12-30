import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertActJoins } from "../../../internal/test/staging/assertActJoins";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { bowLeanError } from "../../../internal/test/staging/bowLeanError";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { distanceOf } from "../../../internal/test/staging/distanceOf";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionBow } from "./AutoMovieMotionBow";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

describe("Bowing under a manner", (): void => {
  test("a manner draws when a bow lowers, stays and rises while feet stay planted and the trunk leans as asked", (): void => {
    checkVaried({
      seconds: 3,
      body: (who) => aside(who, placeAthlete(who, "f-average", "feet")),
      numbers: {
        still: span(0.3, "begin", "still"),
        lowers: span(0.7, "still", "low"),
        stays: span(0.4, "low", "left"),
        rises: span(0.6, "left", "risen"),
      },
      cut: ["still", "low", "chest"],
      act: (who, beats, stop) => [
        AutoMovieMotionBow.bow({
          ...stop, id: actOf(who),
          from: STAGE_START,
          body: who,
          ...beats,
          degrees: 35,
          tolerance: 3,
        }),
      ],
      holds: (played, who) => {
        const joins = ["still", "low", "left", "risen"].map((beat) => actOf(who) + "/" + beat);
        assertActJoins(played, who, [null, "chest", "leftSole", "rightSole"], joins);
        const low = secondOf(played, who, "low");
        const left = secondOf(played, who, "left");
        const risen = secondOf(played, who, "risen");
        const error = (second: number, degrees: number): number =>
          bowLeanError(played.frame(who, null, second).position, played.frame(who, "chest", second).position, degrees);
        // The same microdegree allowance for reconstruction from sampled positions as in the body cases.
        assertNear(error(low, 35), 0, `${who} trunk lean at low`, 3 + 1e-6);
        assertNear(error(left, 35), 0, `${who} trunk stays low`, 3 + 1e-6);
        assertNear(error(risen, 0), 0, `${who} trunk returns upright`, 0.5);
        for (const side of ["left", "right"] as const) {
          const stood = played.frame(who, `${side}Sole`, 0).position;
          for (const second of [low, left, risen])
            assertNear(distanceOf(played.frame(who, `${side}Sole`, second).position, stood), 0, `${who} ${side} sole stays`, 0.001);
        }
      },
    });
  });

  test.each([["right", "left"], ["left", "right"]] as const)("a manner draws when a curtsy sinks, stays and rises with the %s foot behind the %s", (behind, front): void => {
    checkVaried({
      seconds: 3.2,
      body: (who) => aside(who, placeAthlete(who, "f-average", "feet")),
      numbers: { lowers: span(0.5, "placed", "low"), stays: span(0.3, "low", "left"), rises: span(0.5, "left", "risen") },
      cut: ["placed", "low"],
      act: (who, beats, stop) => [AutoMovieMotionBow.curtsy({
        ...stop, id: actOf(who), from: STAGE_START, body: who, ...beats, still: 0.2, steps: 0.4, settles: 0.3,
        behind, sinks: 0.14, back: 0.3, across: 0.16,
      })],
      holds: (played, who) => {
        const at = (site: string | null, moment: string): IAutoMovieVector3 => played.frame(who, site, secondOf(played, who, moment)).position;
        const stood = (site: string | null): IAutoMovieVector3 => played.frame(who, site, 0).position;
        assert.ok(at(null, "low").y < stood(null).y - 0.08, `${who} sinks`);
        assertNear(at(null, "left").y, at(null, "low").y, `${who} stays low`, 0.01);
        const toe = `${behind}ToePads`;
        const sole = `${front}Sole`;
        assertActJoins(played, who, [null, toe, sole], ["still", "placed", "low", "left", "risen", "home", "settled"].map((name) => `${actOf(who)}/${name}`));
        assertNear(distanceOf(at(toe, "left"), at(toe, "placed")), 0, `${who} bears on its toes behind`, 0.001);
        assertNear(distanceOf(at(toe, "settled"), stood(toe)), 0, `${who} brings the foot home`, 0.001);
        for (const moment of ["placed", "low", "left", "risen", "settled"]) assertNear(distanceOf(at(sole, moment), stood(sole)), 0, `${who} keeps the front foot at ${moment}`, 0.001);
      },
    });
  });
});
