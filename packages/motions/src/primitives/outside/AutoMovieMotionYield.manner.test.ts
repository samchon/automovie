import { describe, test } from "vitest";

import { ORIGIN } from "../../internal/statement/ORIGIN";
import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../internal/test/staging/assertJoined";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkVaried } from "../../internal/test/staging/checkVaried";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionYield } from "./AutoMovieMotionYield";

useStageCompiler();

const { actOf, placed, secondOf, span } = checkVaried;
const ANGLE = 0.501;

describe("AutoMovieMotionYield under a manner", (): void => {
  test("a manner varies the size, timing and delay of a yield, and both joints return to rest without a jump", (): void => {
    checkVaried({
      seconds: 2.6,
      body: (id) => placeReacher({ id, length: 0.5, at: placed(id, ORIGIN) }),
      numbers: {
        factor: { mean: 25, spread: 15, error: ANGLE, read: (played, who) => played.value(who, "turn", secondOf(played, who, "given")) },
        rises: span(0.25, "begin", "given"),
        holds: span(0.3, "given", "leaves"),
        returns: span(0.5, "leaves", "end"),
        // Both joints follow one law, so the follower is half way later by its delay alone.
        delay: {
          mean: 0.2, spread: 0.05, error: 0.003, per: "body",
          read: (played, who) => {
            let [before, after] = [secondOf(played, who, "begin"), secondOf(played, who, "leaves")];
            const middle = (before + secondOf(played, who, "given")) / 2;
            while (after - before > 0.0001) {
              const second = (before + after) / 2;
              if (played.value(who, "lift", second) < 45) before = second;
              else after = second;
            }
            return before - middle;
          },
        },
      },
      act: (who, { factor, rises, holds, returns, delay }) => [
        AutoMovieMotionYield.give({
          id: actOf(who),
          from: { ...STAGE_START, offset: 0.3 },
          on: [
            { type: "coordinate", coordinate: { body: who, of: "turn" }, factor },
            { type: "coordinate", coordinate: { body: who, of: "lift" }, factor: 10, delay },
          ],
          rises,
          holds,
          returns,
        }),
      ],
      holds: (played, who) => {
        const [begin, given, leaves, end] = ["begin", "given", "leaves", "end"].map((name) => secondOf(played, who, name)) as [number, number, number, number];
        assertNear(played.value(who, "turn", begin), 0, `${who} starts at rest`, ANGLE);
        assertNear(played.value(who, "turn", leaves), played.value(who, "turn", given), `${who} holds its peak`, 2 * ANGLE);
        assertNear(played.value(who, "turn", end), 0, `${who} returns to rest`, ANGLE);
        assertJoined(played, who, ["tip"], ["begin", "given", "leaves", "end"].map((name) => `${actOf(who)}/${name}`));
      },
    });
  });
});
