import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { A_SKIP_SUPPORTED } from "./A_SKIP_SUPPORTED";

test("reads the hop's support only on its clock and the last landing only after the support", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  let reads: number = 0;
  const support: IAutoMovieMotionHumanPartSupport<string> = {
    type: "support",
    get props(): IAutoMovieMotionHumanPartSupport<string>["props"] {
      ++reads;
      return { contacts: [] };
    },
  };
  const unclocked: IAutoMovieMotionError = readMotionFinding(A_SKIP_SUPPORTED(context, { operands: [support] }));
  assert.equal(unclocked.axis, "clocks[0]");
  assert.equal(reads, 0, "no clock, no support");

  const phases: IAutoMovieMotionHumanPhases<string> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<string>(context, {
      phases: [{ name: "landed1", length: 1, fixed: true }],
    }),
  );
  let decided: number = 0;
  const unsupported: IAutoMovieMotionError = readMotionFinding(A_SKIP_SUPPORTED(context, {
    clocks: [phases],
    get decisive(): string {
      ++decided;
      return "landed1";
    },
  }));
  assert.equal(unsupported.kind, "parameter");
  assert.equal(unsupported.axis, "operands[0]");
  assert.equal(decided, 0, "a refused support decides nothing");
});
