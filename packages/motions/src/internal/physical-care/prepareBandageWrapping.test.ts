import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartCustodyCarry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { toHumanMotionError } from "../human-refusal-diagnostics/toHumanMotionError";
import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { heldToolContext } from "../test/motions/heldToolContext";
import { prepareBandageWrapping } from "./prepareBandageWrapping";

type Instant = "start" | "wrap" | "wrapped" | "end";

test("a refused carry stops before the trace, the cuts and the assembly findings", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const context: IAutoMovieMotionHumanActionContext = fixture.context({});
  const clock: ReturnType<typeof prepareAuthoredHumanPhaseSequenceResult<"wrap" | "wrapped">> =
    prepareAuthoredHumanPhaseSequenceResult<"wrap" | "wrapped">(context, {
      phases: [
        { name: "wrap", length: 1, fixed: true },
        { name: "wrapped", length: 0, fixed: true },
      ],
    });
  assert.ok(clock.success);
  const prior: IAutoMovieMotionError = toHumanMotionError({
    kind: "parameter", axis: "timing", value: 0, reason: "Short wrap.", fix: "Extend the wrap.",
  }, 0, undefined, "warning");

  const stopped: ReturnType<typeof prepareBandageWrapping> = prepareBandageWrapping(context, {
    clocks: [clock.value],
    operands: [
      {
        type: "custodyPush",
        get props(): never { throw new Error("A mismatched carry must not read its arguments."); },
      },
      {
        type: "traceAlong",
        get props(): never { throw new Error("A refused carry must not reach the trace."); },
      },
    ],
    get assemblyWarnings(): never { throw new Error("A stopped prefix must not read assembly findings."); },
    get interrupts(): never { throw new Error("A stopped prefix must not read the cuts."); },
  });
  assert.ok(!stopped.success);
  assert.deepEqual(stopped.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["operands[0]"]);
  assert.equal(stopped.warnings, undefined);
  assert.equal(stopped.value?.family, undefined);

  let reads: number = 0;
  const traced: ReturnType<typeof prepareBandageWrapping> = prepareBandageWrapping(context, {
    clocks: [clock.value],
    operands: [
      {
        type: "custodyCarry",
        get props(): IAutoMovieMotionHumanPartCustodyCarry<Instant>["props"] {
          ++reads;
          return { prop: "tool", sides: ["right"], start: "start", end: "end" };
        },
      },
      {
        type: "custodyPush",
        get props(): never { throw new Error("A mismatched trace must not read its arguments."); },
      },
    ],
    assemblyWarnings: [prior],
  });
  assert.equal(reads, 1);
  assert.ok(!traced.success);
  assert.deepEqual(traced.errors.map(({ axis }: IAutoMovieMotionError): string => axis), ["operands[1]"]);
  assert.equal(traced.warnings?.[0], prior);
});
