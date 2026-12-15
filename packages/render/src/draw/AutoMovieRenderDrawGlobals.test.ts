import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieRenderDrawGlobals } from "./AutoMovieRenderDrawGlobals";

describe("AutoMovieRenderDrawGlobals", (): void => {
  /** A caller's edit to one record never reaches the next. */
  test("hands out the shared global names as a new record on each call", (): void => {
    const edited: AutoMovieRenderDrawGlobals.INames = AutoMovieRenderDrawGlobals.names();
    assert.deepEqual(edited, { props: "__automovieDrawProps", draw: "__automovieDraw" });
    Object.assign(edited, { draw: "edited" });
    assert.equal(AutoMovieRenderDrawGlobals.names().draw, "__automovieDraw");
  });
});
