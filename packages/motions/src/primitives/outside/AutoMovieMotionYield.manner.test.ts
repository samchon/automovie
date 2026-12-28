import { describe, test } from "vitest";

import { STAGE_START } from "../../internal/test/staging/STAGE_START";
import { assertNear } from "../../internal/test/staging/assertNear";
import { checkManner } from "../../internal/test/staging/checkManner";
import { placeReacher } from "../../internal/test/staging/placeReacher";
import { useStageCompiler } from "../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionYield } from "./AutoMovieMotionYield";

useStageCompiler();

const SECOND = 0.001001;
const ANGLE = 0.501;

describe("AutoMovieMotionYield under a manner", (): void => {
  test("a manner draws the size and timing of a yield, and the joint returns to rest", (): void => {
    checkManner({
      seconds: 2.2,
      body: (id) => placeReacher({ id, length: 0.5, at: { x: id === "named" ? 0 : 3, y: 0, z: 0 } }),
      drawn: {
        factor: { mean: 25, spread: 15, error: ANGLE },
        rises: { mean: 0.25, spread: 0.06, error: SECOND },
        holds: { mean: 0.3, spread: 0.08, error: SECOND },
        returns: { mean: 0.5, spread: 0.1, error: SECOND },
      },
      act: (who, { factor, rises, holds, returns }) => [AutoMovieMotionYield.give({
        id: `${who} gives`,
        from: { ...STAGE_START, offset: 0.3 },
        on: [{ type: "coordinate", coordinate: { body: who, of: "turn" }, factor }],
        rises,
        holds,
        returns,
      })],
      read: (played, who) => {
        const [begin, given, leaves, end] = ["begin", "given", "leaves", "end"].map((name) => played.second(`${who} gives/${name}`)) as [number, number, number, number];
        return {
          factor: played.value(who, "turn", given),
          rises: given - begin,
          holds: leaves - given,
          returns: end - leaves,
        };
      },
      holds: (played, who) => {
        const [begin, given, leaves, end] = ["begin", "given", "leaves", "end"].map((name) => played.second(`${who} gives/${name}`)) as [number, number, number, number];
        assertNear(played.value(who, "turn", begin), 0, `${who} starts at rest`, ANGLE);
        assertNear(played.value(who, "turn", leaves), played.value(who, "turn", given), `${who} holds its peak`, 2 * ANGLE);
        assertNear(played.value(who, "turn", end), 0, `${who} returns to rest`, ANGLE);
      },
    });
  });
});
