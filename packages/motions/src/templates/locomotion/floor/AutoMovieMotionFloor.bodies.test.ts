import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { GROUND } from "../../../internal/test/staging/GROUND";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { compileActs } from "../../../internal/test/staging/compileActs";
import { placeAthlete } from "../../../internal/test/staging/placeAthlete";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { AutoMovieMotionFloor } from "./AutoMovieMotionFloor";

useStageCompiler();

const GROUND_TOP = onPart("ground", "top");

describe("Going down to the floor and rising back up", (): void => {
  test.each([["down", "stands"], ["up", "seated"]] as const)("a time for a beat that the way %s does not set is told: %s", (way, beat): void => {
    const common = { id: way, from: STAGE_START, body: "a", side: "right", ground: GROUND_TOP, form: AutoMovieMotionFloor.FORM, still: 0.3, seconds: { [beat]: 0.9 } } as const;
    const result = compileActs({
      bodies: [GROUND, placeAthlete("a", "f-average", "floor", "flat")],
      statements: [way === "down"
        ? AutoMovieMotionFloor.down({ ...common, onto: "seat" })
        : AutoMovieMotionFloor.up({ ...common, off: "seat", stood: STAGE_START })],
    });
    assert.ok(!result.success);
    assert.ok(result.errors.some(({ path, reason }) => (path + reason).includes(`seconds/${beat}`)), JSON.stringify(result.errors));
  });
});
