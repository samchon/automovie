import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { checkVaried } from "../../../internal/test/staging/checkVaried";
import { placeStrider } from "../../../internal/test/staging/placeStrider";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionKneel } from "./AutoMovieMotionKneel";

useStageCompiler();

const { actOf, aside, secondOf, span } = checkVaried;

describe("Crouching under a manner", (): void => {
  test("a manner draws how long a crouch lowers, holds and rises while the hips sink and return", (): void => {
    checkVaried({
      seconds: 3,
      props: [GROUND],
      body: (who) => aside(who, placeStrider(who)),
      numbers: {
        lowers: span(0.6, "still", "lowest"),
        holds: span(0.3, "lowest", "kept"),
        rises: span(0.6, "kept", "stood"),
      },
      act: (who, { lowers, holds, rises }) => [
        AutoMovieMotionKneel.crouch({
          id: actOf(who),
          from: STAGE_START,
          body: who,
          ground: onPart("ground", "top"),
          low: "half",
          braced: false,
          seconds: { lowers, holds, rises },
        }),
      ],
      holds: (played, who) => {
        const restY = played.frame(who, null, 0).position.y;
        const lowest = secondOf(played, who, "lowest");
        const kept = secondOf(played, who, "kept");
        const stood = secondOf(played, who, "stood");
        assert.ok(played.frame(who, null, lowest).position.y < restY - 0.1, `${who} sinks at lowest`);
        assert.ok(played.frame(who, null, kept).position.y < restY - 0.1, `${who} stays low at kept`);
        assertNear(played.frame(who, null, stood).position.y, restY, `${who} returns to stand`, 0.03);
      },
    });
  });
});
