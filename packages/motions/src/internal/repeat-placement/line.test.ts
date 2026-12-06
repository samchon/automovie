import type { IAutoMovieMotionHumanActionContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { line } from "./line";

describe("line", () => {
  test("refuses a slide along the line for anything but a held tool, before reading any frame", () => {
    const context = {} as IAutoMovieMotionHumanActionContext;
    const goal = { type: "site", site: "tabletop" } as const;
    for (const effector of [{ type: "hand", side: "left" }, { type: "foot", side: "right" }] as const)
      assert.throws(
        () => line(context, effector, goal, 0),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "stroke.along" &&
          error.value === "line" &&
          error.reason === "only a held tool has a grip-to-face line to slide along",
      );
  });
});
