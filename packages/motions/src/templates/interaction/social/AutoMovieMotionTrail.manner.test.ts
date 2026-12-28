import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionTrail } from "./AutoMovieMotionTrail";

useStageCompiler();

describe("Trail under a manner", (): void => {
  test("trail varies its duration under a manner while trailing the leading joint", (): void => {
    checkVaried({
      seconds: 2.2, gravity: 0,
      body: (who) => checkVaried.aside(who, placeReacher({ id: who, length: 0.5, at: ORIGIN })),
      act: (who, { lasts }) => [
        AutoMovieMotionTrail.trail({
          id: checkVaried.actOf(who), from: STAGE_START,
          chain: [{ body: who, of: "lift" }, { body: who, of: "bend" }],
          delay: 0.2, factor: 0.5, ramp: 0, lasts,
        }),
        AutoMovieMotionPosture.play({
          id: `${who} lifts`, from: STAGE_START, body: who, pace: { type: "keyed" },
          keys: [
            { when: 0, values: [{ of: "lift", value: 40 }] },
            { when: 1, values: [{ of: "lift", value: 80 }] },
            { when: 1, values: [{ of: "lift", value: 80 }] },
          ],
        }),
      ],
      numbers: { lasts: checkVaried.span(1.6, "begin", "end") },
      holds: (played, who) => {
        const end: number = checkVaried.secondOf(played, who, "end");
        assert.ok(played.value(who, "bend", 0.5) < -80.5, `${who} bend trails at 0.5 s`);
        assertNear(played.value(who, "bend", end), -80, `${who} bend settles by end`, 0.2);
      },
    });
  });
});
