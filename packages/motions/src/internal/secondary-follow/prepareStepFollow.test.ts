import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanPhases } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareStepFollow } from "./prepareStepFollow";

describe("prepareStepFollow", async () => {
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
  );
  const phases: IAutoMovieMotionHumanPhases<"walk" | "settle" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "walk", length: 1, fixed: true },
        { name: "settle", length: 0.5, fixed: true },
      ],
    });

  test("refuses following oneself via the phase window before querying placed actions", () => {
    assert.throws(
      () =>
        prepareStepFollow(context, {
          partner: "a",
          anchor: "stride",
          phases,
          start: "walk",
          end: "settle",
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.axis === "partner" &&
        error.value === "a",
    );
  });

  test("resolves the partner anchor refusal using the caller's phase instants", () => {
    assert.throws(
      () =>
        prepareStepFollow(context, {
          partner: "b",
          anchor: "missing-walk",
          phases,
          start: "walk",
          end: "end",
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "participant" &&
        error.axis === "anchor" &&
        error.value === "missing-walk",
    );
  });
});
