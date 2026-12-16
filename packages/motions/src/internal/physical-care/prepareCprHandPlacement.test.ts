import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachBoth,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { motionCompilerEntry } from "../test/motions/motionCompilerEntry";
import { prepareCprHandPlacement } from "./prepareCprHandPlacement";

type Instant = "start" | "approach" | "handsPlaced" | "end";

test("the paired reach is read once after the admitted kneel and a mismatched operand never reads its arguments", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = await motionCompilerEntry();
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"approach" | "handsPlaced">> =
    prepareAuthoredHumanPhaseSequenceResult<"approach" | "handsPlaced">(context, {
      phases: [
        { name: "approach", length: 0.5, fixed: true, event: false },
        { name: "handsPlaced", length: 0.25, fixed: true },
      ],
    });
  assert.ok(clock.success);
  let reads: number = 0;
  prepareCprHandPlacement(context, {
    clocks: [clock.value],
    parts: [{ success: true, value: prepareHumanPart({}) }],
    operands: [{
      type: "reachBoth",
      get props(): IAutoMovieMotionHumanPartReachBoth<Instant>["props"] {
        ++reads;
        return { left: { side: "left", stages: [] }, right: { side: "right", stages: [] } };
      },
    }],
  });
  assert.equal(reads, 1);

  const refused: ReturnType<typeof prepareCprHandPlacement> = prepareCprHandPlacement(context, {
    clocks: [clock.value],
    parts: [{ success: true, value: prepareHumanPart({}) }],
    operands: [{
      type: "custodyPush",
      get props(): never {
        throw new Error("A mismatched operation must not read its arguments.");
      },
    }],
  });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["operands[0]"]);
});
