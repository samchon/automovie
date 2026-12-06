import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanDefaultNumber } from "./readHumanDefaultNumber";

describe("readHumanDefaultNumber", () => {
  test("reads a numeric default's number", () => {
    assert.equal(readHumanDefaultNumber({ value: 0.012 } as IAutoMovieMotionHumanDefault.IValued), 0.012);
  });

  test("reads 0 for a default holding no number", () => {
    assert.equal(
      readHumanDefaultNumber({ value: ["step", "lean"] } as unknown as IAutoMovieMotionHumanDefault.IValued),
      0,
    );
  });
});
