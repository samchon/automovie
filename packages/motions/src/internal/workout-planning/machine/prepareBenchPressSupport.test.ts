import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartCustodyMove,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { preparedMotion } from "../../test/motions/preparedMotion";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { prepareBenchPressSupport } from "./prepareBenchPressSupport";

test("moves the bar only over the laid context the caller binds", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<string>(context, {
      phases: [{ name: "locked", length: 1, fixed: true }],
    }),
  );
  let reads: number = 0;
  const move: IAutoMovieMotionHumanPartCustodyMove<string> = {
    type: "custodyMove",
    get props(): IAutoMovieMotionHumanPartCustodyMove<string>["props"] {
      ++reads;
      throw new Error("An unbound laid context moves no bar.");
    },
  };
  const unlaid: IAutoMovieMotionError = readMotionFinding(prepareBenchPressSupport(context, {
    clocks: [phases],
    parts: [{ success: true, value: preparedMotion.part() }],
    operands: [move],
  }));
  assert.equal(unlaid.kind, "parameter");
  assert.equal(unlaid.axis, "contexts[0]");
  assert.equal(reads, 0, "the move waits for its laid context");
});
