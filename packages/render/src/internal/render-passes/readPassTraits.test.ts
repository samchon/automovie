import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieRenderPass } from "../../scene/viewer/IAutoMovieRenderPass";
import { RENDER_PASSES } from "./RENDER_PASSES";
import { readPassTraits } from "./readPassTraits";

describe("readPassTraits", (): void => {
  test("draws a pass that states nothing as one shot of values", (): void => {
    assert.deepEqual(readPassTraits({}), {
      layers: "topmost",
      response: false,
      samples: false,
      overlay: false,
      filler: false,
    });
  });

  test("shows the colour of a gap in an opaque picture that mixes shots", (): void => {
    const traits: IAutoMovieRenderPass.ITraits = { layers: "blend" };
    assert.equal(readPassTraits({ traits }).filler, true);
    assert.equal(readPassTraits({ traits, transparent: true }).filler, false);
  });

  test("averages no value of a built-in pass whose colours encode one", (): void => {
    const blended: string[] = RENDER_PASSES.filter(
      (pass: IAutoMovieRenderPass): boolean =>
        readPassTraits(pass).layers === "blend",
    ).map(({ id }: IAutoMovieRenderPass): string => id);
    assert.deepEqual(blended, ["beauty", "graphics", "clay"]);
  });
});
