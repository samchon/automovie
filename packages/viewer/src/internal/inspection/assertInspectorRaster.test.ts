import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit.ts";
import { assertInspectorRaster } from "./assertInspectorRaster";

describe("assertInspectorRaster", (): void => {
  const raster: Parameters<typeof assertInspectorRaster>[1] = {
    durationSeconds: 2,
    fps: 24,
    width: 64,
    height: 32,
  };

  test("admits a positive time, rate and size", (): void => {
    assert.doesNotThrow(() => assertInspectorRaster("hero", raster));
  });

  test("names the subject and each nonpositive raster component", (): void => {
    for (const [patch, message] of [
      [{ durationSeconds: 0 }, /"hero" duration/],
      [{ fps: 0 }, /"hero" fps/],
      [{ width: 0 }, /"hero" width/],
      [{ height: 0 }, /"hero" height/],
    ] as const)
      assert.throws(
        () => assertInspectorRaster("hero", { ...raster, ...patch }),
        message,
      );
  });
});
