import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanWork,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRest,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareAuthoredHumanPhaseSequenceResult } from "../phase-clock/prepareAuthoredHumanPhaseSequenceResult";
import { REST_CROSSED } from "./REST_CROSSED";
import type { RestLayerPhase } from "./RestLayerPhase";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { INTERRUPTS } from "./INTERRUPTS";
import { rest } from "./rest";

test("crossed arms fit two grips only after a successful reach and publish a single closure", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRest.IParams> =
    motionActionContext<IAutoMovieMotionHumanRest.IParams>(body, { left: "crossed", right: "crossed", hold: 1.5 });
  let fits: number = 0;
  context.work = (work: IAutoMovieMotionHumanWork): void => {
    if (work.operation === "closeHumanGrip") ++fits;
  };
  const refused: ReturnType<typeof REST_CROSSED> = REST_CROSSED(context, {
    clocks: [requireMotionValue(prepareAuthoredHumanPhaseSequenceResult<RestLayerPhase>(context, {
      phases: [{ name: "placed", length: 1, fixed: true }],
    }))],
    operands: [{
      type: "reachBoth",
      props: {
        left: { side: "right", stages: [] },
        right: { side: "right", stages: [] },
      },
    }],
    get groups(): never { throw new Error("A rejected pair must not request either closure."); },
  });
  assert.ok(!refused.success);
  assert.equal(refused.errors[0]!.axis, "left.side");
  assert.equal(fits, 0);
  const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(rest(context));
  assert.equal(fits, 2);
  assert.equal(plan.overlay, true);
  assert.equal(plan.decisive, "placed");
  assert.equal(plan.interrupts, INTERRUPTS);
  function at(name: string): number[] {
    return plan.events.filter((event: IAutoMovieMotionEvent): boolean => event.name === name)
      .map((event: IAutoMovieMotionEvent): number => event.time);
  }
  const wrapped: number[] = at("wrapped");
  assert.equal(wrapped.length, 1);
  // The right closure yields its event to the left: one grip closes both.
  const closed: number[] = at("gripClosed");
  assert.equal(closed.length, 1);
  // Both events copy the same clock instant in seconds. No rounding is permitted.
  assert.ok(nclose(closed[0]!, wrapped[0]!, 0));
  // Left supplies a custom aperture. Right uses the opening preset, which
  // also consumes the peak despite suppressing its duplicate event.
  assert.equal(plan.defaults.filter(
    (use: IAutoMovieMotionHumanDefault.IUse): boolean => use.key === "grip.preshapePeak",
  ).length, 2);
});
