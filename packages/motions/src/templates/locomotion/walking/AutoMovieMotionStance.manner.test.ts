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

describe("Stance templates under a manner", (): void => {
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
