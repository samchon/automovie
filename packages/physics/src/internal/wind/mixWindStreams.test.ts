import { nclose } from "@automovie/config";
import type { IAutoMovieVector3, IAutoMovieWindStream } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { mixWindStreams } from "./mixWindStreams";

const calm = { peak: 1, at: (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 1 }) };
const fan: IAutoMovieWindStream = {
  origin: { x: 1, y: 0, z: 0 }, velocity: { x: 4, y: 0, z: 0 }, length: 2, radius: 0.5, fade: 0.5,
};

describe("mixWindStreams", () => {
  it("adds a stream inside its cylinder and nothing outside it", () => {
    const { at, peak } = mixWindStreams(calm, [fan]);
    assert.equal(peak, 5);
    assert.deepEqual(at({ x: 1.5, y: 0.1, z: 0 }, 0), { x: 4, y: 0, z: 1 });
    for (const point of [{ x: 0.9, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, { x: 1.5, y: 0.5, z: 0 }])
      assert.deepEqual(at(point, 0), { x: 0, y: 0, z: 1 });
  });

  it("dies out smoothly toward its edge", () => {
    const { at } = mixWindStreams(calm, [fan]);
    // Halfway through each faded edge the smoothstep is one half.
    assert.ok(nclose(at({ x: 1.5, y: 0.375, z: 0 }, 0).x, 2, 1e-12));
    assert.ok(nclose(at({ x: 2.5, y: 0, z: 0 }, 0).x, 2, 1e-12));
    assert.ok(nclose(at({ x: 2.5, y: 0, z: 0.375 }, 0).x, 1, 1e-12));
  });

  it("sums overlapping streams and leaves out a still one", () => {
    const { at } = mixWindStreams(calm, [fan, fan, { ...fan, velocity: { x: 0, y: 0, z: 0 } }]);
    assert.deepEqual(at({ x: 1.5, y: 0, z: 0 }, 0), { x: 8, y: 0, z: 1 });
  });
});
