import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { readPhaseInstant } from "../motion-compiler/timing/readPhaseInstant";
import { prepareAuthoredHumanPhaseSequenceResult } from "./prepareAuthoredHumanPhaseSequenceResult";

describe("readPhaseInstant", () => {
  let context: IAutoMovieMotionHumanActionContext;
  let phases: IAutoMovieMotionHumanPhases<string>;
  beforeAll(async () => {
    context = motionActionContext(await humanFixtureBody("m-average"), {});
    phases = requireMotionValue(
      prepareAuthoredHumanPhaseSequenceResult<string, string>(context, {
        phases: [
          { name: "reach", length: 0.4, event: false },
          { name: "grasp", length: 0.3 },
        ],
        names: { grasp: "held" },
      }),
    );
  });

  test("reads a phase, a silent one, an alias and both ends", () => {
    for (const [name, time] of [
      ["start", 0],
      // A phase is named for the instant it opens at.
      ["reach", 0],
      ["grasp", 0.4],
      ["held", 0.4],
      ["end", 0.7],
    ] as const)
      assert.ok(
        Math.abs(
          requireMotionValue(readPhaseInstant(context, phases, name, "time")) -
            time,
        ) < 1e-12,
        name,
      );
  });

  test("refuses a name the clock lacks on the axis that states it, with the names it has", () => {
    const result = readPhaseInstant(
      context,
      phases,
      "release",
      "operands[0].props.time",
    );
    assert.ok(!result.success);
    const { axis, feasible } = result.errors[0]!;
    assert.equal(axis, "operands[0].props.time");
    assert.ok(feasible?.kind === "alternatives");
    assert.deepEqual([...feasible.values].sort(), [
      "end",
      "grasp",
      "held",
      "reach",
      "start",
    ]);
  });
});
