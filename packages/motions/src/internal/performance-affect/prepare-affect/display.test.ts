import type { IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { display } from "./display";

test("keys each pulse's bones as additive tracks over the display", () => {
  const tracks: readonly IAutoMovieMotionHumanPreparedJoint[] = display({ kind: "yawn", time: 3 });
  assert.deepEqual(
    tracks.map(({ bone, blend, start, end }) => [bone, blend, start, end]),
    [
      ["jaw", "add", 3, 9],
      ["head", "add", 3, 9],
      ["chest", "add", 3, 9],
    ],
  );
  for (const track of tracks) assert.deepEqual(track.angles.times, [3, 3 + 0.4 * 6, 9]);
});

test("scales every key by the amplitude", () => {
  const once = display({ kind: "sigh", time: 0 });
  const twice = display({ kind: "sigh", time: 0, amplitude: 2 });
  assert.equal(once.length, twice.length);
  once.forEach((track, i) =>
    assert.deepEqual(
      twice[i]!.angles.coefficients,
      track.angles.coefficients.map((value: number): number => 2 * value),
    ),
  );
});

test("stretches a display to its given duration", () => {
  const [track] = display({ kind: "yawn", time: 1, duration: 10 });
  assert.deepEqual(track!.angles.times, [1, 1 + 0.4 * 10, 11]);
});

test("refuses a sneeze too short for its burst and admits one just longer", () => {
  assert.throws(() => display({ kind: "sneeze", time: 0, duration: 0.3 }), AutoMovieMotionHumanRefusal);
  assert.ok(display({ kind: "sneeze", time: 0, duration: 0.34 }).length > 0);
});

test("draws the same keys for the same seed and other keys for another", () => {
  const coefficients = (seed: string) =>
    display({ kind: "sob", time: 0, seed }).map(({ angles }) => angles.coefficients);
  assert.deepEqual(coefficients("a"), coefficients("a"));
  assert.notDeepEqual(coefficients("a"), coefficients("b"));
});
