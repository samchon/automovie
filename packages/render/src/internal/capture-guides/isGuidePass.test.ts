import assert from "node:assert/strict";
import { test } from "vitest";
import type { AutoMovieGuidePass } from "@automovie/interface";
import { AutoMovieRenderMedia } from "../../index";

import { isGuidePass } from "./isGuidePass";

test("admits exactly the registered guide pass names in registry order", () => {
  const names: readonly AutoMovieGuidePass[] = [
    "beauty", "depth", "mask", "normal", "outline", "pose", "albedo", "graphics",
  ];
  assert.deepEqual(AutoMovieRenderMedia.guidePasses(), names);
  assert.deepEqual([...names, "sketch", ""].filter(isGuidePass), names);
});
