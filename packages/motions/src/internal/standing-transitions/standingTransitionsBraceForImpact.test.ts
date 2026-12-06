import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { standingTransitionCueSeconds as second } from "../../../../../tooling/test-runner/src/support/motions/everyday/standingTransitionCueSeconds";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { everydayBrace } from "../everyday/everydayBrace";
import { standingTransitionsBraceForImpact } from "./standingTransitionsBraceForImpact";

describe("standingTransitionsBraceForImpact", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const entry = motionActionContext(body, {});
  const braced: IAutoMovieMotionHumanPrepared = standingTransitionsBraceForImpact(entry);

  test("braces as the impact brace: set at half a second, done at one and a half", () => {
    const impact: IAutoMovieMotionHumanPrepared = everydayBrace({ ...entry, params: { kind: "impact" } });
    assert.ok(nclose(second(braced, "set"), second(impact, "set")));
    assert.ok(nclose(second(braced, "set"), 0.5));
    assert.ok(nclose(braced.end, 1.5));
  });

  test("lets a stand interrupt only over its first second", () => {
    assert.deepEqual(braced.interrupts.stand?.[0]?.window, { start: 0, end: 1 });
  });
});
