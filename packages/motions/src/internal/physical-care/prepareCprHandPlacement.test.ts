import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartReachBoth,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareCprHandPlacement } from "./prepareCprHandPlacement";

type Instant = "start" | "approach" | "handsPlaced" | "end";

test("the paired reach is read once after the admitted kneel and a mismatched operand never reads its arguments", async (): Promise<void> => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"), {}, { base: { kind: "kneeling" } },
  );
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"approach" | "handsPlaced">> = phases(context);
  assert.ok(clock.success);
  let reads: number = 0;
  prepareCprHandPlacement(context, {
    clocks: [clock.value],
    operands: [{ type: "kneel", props: {} }, {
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
    operands: [{ type: "kneel", props: {} }, {
      type: "custodyPush",
      get props(): never {
        throw new Error("A mismatched operation must not read its arguments.");
      },
    }],
  });
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["operands[1]"]);
});

test("a refused kneel returns only its own finding without reading the paired reach", async (): Promise<void> => {
  // The fixture enters standing, so the held kneeling base refuses on admission.
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"), {}, { offset: 2 },
  );
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"approach" | "handsPlaced">> = phases(context);
  assert.ok(clock.success);
  const refused: ReturnType<typeof prepareCprHandPlacement> = prepareCprHandPlacement(context, {
    clocks: [clock.value],
    operands: [{ type: "kneel", props: {} }, {
      type: "reachBoth",
      get props(): never {
        throw new Error("A refused base must not read the paired reach.");
      },
    }],
  });
  assert.ok(!refused.success);
  assert.equal(refused.value, null);
  assert.deepEqual(
    refused.errors.map(({ kind, axis, value }: IAutoMovieMotionError): readonly unknown[] => [kind, axis, value]),
    [["base", "base", "standing"]],
  );
  assert.equal(refused.errors[0]?.location?.filmTime, 2);
});

function phases(
  context: IAutoMovieMotionHumanActionContext,
): ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"approach" | "handsPlaced">> {
  return prepareAuthoredHumanPhaseSequenceResult<"approach" | "handsPlaced">(context, {
    phases: [
      { name: "approach", length: 0.5, fixed: true, event: false },
      { name: "handsPlaced", length: 0.25, fixed: true },
    ],
  });
}
