import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal, AutoMovieMotionHumanSport } from "../index";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

describe("AutoMovieMotionHumanSport", () => {
  let body: Promise<IAutoMovieMotionHumanBody> | undefined;
  function fixture(): Promise<IAutoMovieMotionHumanBody> {
    return (body ??= humanFixtureBody("m-average"));
  }

  test("refuses a racket position that has no law, naming the kind", async () => {
    const performer: IAutoMovieMotionHumanBody = await fixture();
    for (const kind of ["readyPosition", "splitStep", "golfAddress"] as const)
      assert.throws(
        () =>
          AutoMovieMotionHumanSport.racket(
            motionActionContext<IAutoMovieMotionHumanRacket.IParams>(
              performer,
              { kind },
            ),
          ),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "kind",
      );
  });

  test("swings a stroke in the racket hand and cuts from relax", async () => {
    const prepared = AutoMovieMotionHumanSport.racket(
      motionActionContext<IAutoMovieMotionHumanRacket.IParams>(await fixture(), {
        kind: "tennisForehand",
      }),
    );
    assert.ok(prepared.end > 0);
    for (const name of ["stand", "walk", "racket"])
      assert.deepEqual(
        prepared.interrupts[name]?.map((row) => row.window.start),
        ["relax"],
      );
  });

  test("refuses a sprint start's negative hold beside an admitted zero", async () => {
    const play = async (hold: number) =>
      AutoMovieMotionHumanSport.athletics(
        motionActionContext<IAutoMovieMotionHumanAthletics.IParams>(
          await fixture(),
          { hold },
        ),
      );
    assert.ok((await play(0)).end > 0);
    await assert.rejects(
      play(-0.1),
      (error: unknown) =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "hold",
    );
  });
});
