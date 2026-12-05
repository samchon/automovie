import type { IAutoMovieMotionHumanEntryState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { admitBase } from "./admitBase";

describe("admitBase", () => {
  const seat: IAutoMovieMotionHumanEntryState.ISupport = {
    part: "seat",
    kind: "seat",
    support: { kind: "prop", subject: "chair" },
  };

  test("admits a seated entry with both feet flat", () => {
    assert.doesNotThrow(() => admitBase("seated", seat, true));
  });

  test("refuses a standing entry, a missing seat or feet not planted", () => {
    for (const [kind, on, planted] of [
      ["standing", seat, true],
      ["seated", undefined, true],
      ["seated", seat, false],
    ] as const)
      assert.throws(
        () => admitBase(kind, on, planted),
        (error: unknown) =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "base" &&
          error.axis === "base",
      );
  });
});
