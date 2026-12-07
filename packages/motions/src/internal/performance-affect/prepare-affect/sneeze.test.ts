import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieEngineRandom } from "@automovie/engine";


import { sneeze } from "./sneeze";

test("builds over seven tenths, then bursts down within a tenth of a second", () => {
  const [build, burst] = sneeze({ length: 2, amplitude: 1, random: AutoMovieEngineRandom.createRandom("sneeze") });
  assert.deepEqual(build!.keys, [
    [0, 0],
    [0.7 * 2, 1],
    [0.7 * 2 + 0.05 * 2, 0],
  ]);
  assert.deepEqual(burst!.keys, [
    [0.7 * 2, 0],
    [0.7 * 2 + 0.1, 1],
    [2, 0],
  ]);
  // The build throws the head back, the burst throws it down.
  assert.ok(build!.angles[0]![1][0] < 0 && burst!.angles[0]![1][0] > 0);
});
