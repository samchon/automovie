import type { IAutoMovieMotionHumanSeated } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { check } from "./check";

describe("check", () => {
  // Popliteal height 0.43 m; the band starts at 0.8 of it, 0.344 m.
  const body = { measure: { ankleHeight: 0.08, shank: 0.42, thighRadius: 0.07 } };
  const seat = (y: number, workingSeat?: boolean): IAutoMovieMotionHumanSeated.ISeat =>
    ({
      at: { x: 0, y, z: 0 },
      ...(workingSeat === undefined ? {} : { workingSeat }),
    }) as IAutoMovieMotionHumanSeated.ISeat;
  const refusedAt = (minimum: number) =>
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "reach" &&
      error.axis === "seat" &&
      error.feasible?.kind === "range" &&
      error.feasible.minimum !== null &&
      Math.abs(error.feasible.minimum - minimum) < 1e-12 &&
      error.feasible.maximum === null;

  test("admits an ordinary seat from 0.8 popliteal heights and refuses below, naming that height", () => {
    assert.doesNotThrow(() => check(body, seat(0.344 + 1e-9)));
    assert.doesNotThrow(() => check(body, seat(0.6)));
    assert.throws(() => check(body, seat(0.3)), refusedAt(0.344));
  });

  test("raises the least height by the floor under the feet", () => {
    assert.throws(() => check(body, seat(0.5), 0.2), refusedAt(0.544));
    assert.doesNotThrow(() => check(body, seat(0.55), 0.2));
  });

  test("admits a working seat anywhere above its floor and refuses one on it", () => {
    assert.doesNotThrow(() => check(body, seat(0.05, true)));
    assert.throws(() => check(body, seat(0.1, true), 0.1), refusedAt(0.1));
  });
});
