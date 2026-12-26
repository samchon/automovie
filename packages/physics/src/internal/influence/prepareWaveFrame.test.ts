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
