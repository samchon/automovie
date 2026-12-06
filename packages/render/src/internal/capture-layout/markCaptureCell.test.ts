import type { IAutoMovieRasterImage } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { markCaptureCell } from "./markCaptureCell";

test("fills the entire missing capture cell with opaque dark red", () => {
  const image: IAutoMovieRasterImage = markCaptureCell({ width: 2, height: 3 });
  assert.equal(image.width, 2);
  assert.equal(image.height, 3);
  assert.deepEqual(image.pixels, new Uint8ClampedArray([
    96, 16, 16, 255, 96, 16, 16, 255,
    96, 16, 16, 255, 96, 16, 16, 255,
    96, 16, 16, 255, 96, 16, 16, 255,
  ]));
});
