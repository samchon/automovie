import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPartSupport,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { WALL_SIT_SUPPORT } from "./WALL_SIT_SUPPORT";

type Instant = "start" | "enter" | "seated" | "release" | "end" | "relax";

test("reads the wall sit's support once on its prepared clock and refuses a missing one", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  let reads: number = 0;
  const support: IAutoMovieMotionHumanPartSupport<Instant> = {
    type: "support",
    get props(): IAutoMovieMotionHumanPartSupport<Instant>["props"] {
      ++reads;
      return { contacts: [] };
    },
  };
  const unclocked: IAutoMovieMotionError = readMotionFinding(WALL_SIT_SUPPORT(context, { operands: [support] }));
  assert.equal(unclocked.axis, "clocks[0]");
  assert.equal(reads, 0, "no clock, no support");

  const phases: IAutoMovieMotionHumanPhases<Instant> = requireMotionValue(
    AutoMovieMotionHumanPhases.sequenceResult<"enter" | "seated" | "release", "relax">(context, {
      names: { end: "relax" },
      phases: [
        { name: "enter", length: 1 },
        { name: "seated", length: 1, still: true },
        { name: "release", length: 1 },
      ],
    }),
  );
  const unsupported: IAutoMovieMotionError = readMotionFinding(WALL_SIT_SUPPORT(context, { clocks: [phases] }));
  assert.equal(unsupported.kind, "parameter");
  assert.equal(unsupported.axis, "operands[0]");
});
