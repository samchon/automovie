import { readEveryOrder } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareWaveFrame } from "./prepareWaveFrame";

test("neither the order of the seconds nor places read between them change the frame on the waves", (): void => {
  const { kept, fresh } = readEveryOrder(
    () => {
      const write = prepareWaveFrame(
        { type: "gerstner", level: 1, waves: [{ direction: { x: 3, y: 0, z: 4 }, amplitude: 0.5, length: 8, steepness: 0.4 }] },
        { x: 0, y: -9.81, z: 0 },
      );
      assert.ok(typeof write === "function");
      return ({ second, x }) => {
        // The carrier stands still and upright: its place, its turn, its velocity and its rate.
        const frame: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
        write(second, [x, 1, 0], frame);
        return frame;
      };
    },
    [0, 0.5, 1.25].flatMap((second) => [-2, 0, 3].map((x) => ({ second, x }))),
  );
  assert.deepEqual(kept, fresh);
  // Nine places on a moving wave have nine frames, so an answer kept by mistake is seen.
  assert.equal(new Set(fresh.forward!.map(([frame]) => frame!.join())).size, 9);
});

test("several places of one second are written as each alone, whatever was read before", (): void => {
  const write = prepareWaveFrame(
    { type: "gerstner", level: 1, waves: [{ direction: { x: 3, y: 0, z: 4 }, amplitude: 0.5, length: 8, steepness: 0.4 }] },
    { x: 0, y: -9.81, z: 0 },
  );
  assert.ok(typeof write === "function" && write.all);
  const carrier = (): Float64Array => Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
  // The corners of a small box, listed out of order.
  const places = [[1, 0, 1], [-1, 0, -1], [1, 0, -1], [-1, 0, 1], [0.9, 0, 1]];
  const together = (): Float64Array[] => {
    const frames: Float64Array[] = places.map(carrier);
    write.all!(0.75, places, frames);
    return frames;
  };
  const first = together();
  for (const [at, place] of places.entries()) {
    const alone = carrier();
    write(0.75, place, alone);
    // Both are certified to half a percent of the waves, so they may differ by that and no more.
    for (const [k, value] of alone.entries())
      assert.ok(Math.abs(first[at]![k]! - value) <= 0.02, `place ${at} number ${k}: ${first[at]![k]} instead of ${value}`);
  }
  write(3, [5, 0, 5], carrier());
  assert.deepEqual(together(), first);
  assert.equal(write.all!(0, [], []), undefined);
});

test("a caller that names failed reads keeps every place by itself", (): void => {
  const write = prepareWaveFrame(
    { type: "gerstner", level: 1, waves: [{ direction: { x: 1, y: 0, z: 0 }, amplitude: 0.5, length: 8, steepness: 0.4 }] },
    { x: 0, y: -9.81, z: 0 },
    undefined,
    (error) => {
      throw error;
    },
  );
  assert.ok(typeof write === "function");
  assert.equal(write.all, undefined);
});
