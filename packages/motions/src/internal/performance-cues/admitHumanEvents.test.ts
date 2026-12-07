import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { preparedMotion } from "../test/motions/preparedMotion";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { admitHumanEvents } from "./admitHumanEvents";

describe("admitHumanEvents", () => {
  test("admits events within [0, end] up to the 1 ns edge tolerance and refuses events outside with range feasibility", () => {
    const base: IAutoMovieMotionHumanPrepared = {
      ...preparedMotion.of([]),
      end: 1.5,
    };

    admitHumanEvents("wave", {
      ...base,
      events: [
        { name: "startEdge", time: -5e-10 },
        { name: "mid", time: 0.75 },
        { name: "endEdge", time: 1.5 + 5e-10 },
      ],
    });

    assert.throws(
      (): void =>
        admitHumanEvents("wave", {
          ...base,
          events: [{ name: "early", time: -2e-9 }],
        }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "events" &&
        err.value === -2e-9 &&
        err.feasible?.kind === "range" &&
        err.feasible.minimum === 0 &&
        err.feasible.maximum === 1.5,
    );

    assert.throws(
      (): void =>
        admitHumanEvents("wave", {
          ...base,
          events: [{ name: "late", time: 1.5 + 2e-9 }],
        }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "parameter" &&
        err.axis === "events" &&
        err.value === 1.5 + 2e-9,
    );
  });
});
