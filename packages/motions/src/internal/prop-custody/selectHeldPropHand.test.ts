import assert from "node:assert/strict";
import { test } from "node:test";

import type { AutoMovieHumanSide } from "@automovie/interface";

import { selectHeldPropHand } from "./selectHeldPropHand";

test("both tool planners choose the sole left holder or default right", () => {
  const cases: readonly [
    Parameters<typeof selectHeldPropHand>[0],
    AutoMovieHumanSide,
  ][] = [
    [{}, "right"],
    [{ left: "tool" }, "left"],
    [{ right: "tool" }, "right"],
    [{ left: "tool", right: "other" }, "left"],
    [{ left: "other", right: "other" }, "right"],
    [{ left: "tool", right: "tool" }, "right"],
  ];
  for (const [holds, side] of cases)
    assert.equal(selectHeldPropHand(holds, "tool", undefined), side);
});

test("an explicitly authored hand takes precedence over either holder", () => {
  assert.equal(selectHeldPropHand({ left: "tool" }, "tool", "right"), "right");
  assert.equal(selectHeldPropHand({ right: "tool" }, "tool", "left"), "left");
});
