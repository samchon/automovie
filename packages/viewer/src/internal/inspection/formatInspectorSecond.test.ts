import assert from "node:assert/strict";
import { test } from "vitest";

import { formatInspectorSecond } from "./formatInspectorSecond";

test("prints the second of a frame with the places that its rate needs", (): void => {
  // Half a frame is 21 ms at 24 a second, 8 ms at 60 and 0.5 ms at 1000.
  const seconds: readonly (readonly [seconds: number, fps: number | null, text: string, steady: string])[] = [
    [1 / 24, 24, "0.04", "0.04"],
    [2 / 24, 24, "0.08", "0.08"],
    [2, 24, "2", "2.00"],
    [1001 / 24_000, 24_000 / 1001, "0.04", "0.04"],
    [1 / 60, 60, "0.017", "0.017"],
    [1.5, 60, "1.5", "1.500"],
    [0.0005, 1_000, "0.0005", "0.0005"],
    [1.23456, null, "1.235", "1.235"],
    [90, null, "90", "90.000"],
  ];
  for (const [second, fps, text, steady] of seconds) {
    assert.equal(formatInspectorSecond(second, fps), text);
    assert.equal(formatInspectorSecond(second, fps, true), steady);
  }
});

test("prints neighbouring frames and the middle between them apart, hours into a film", (): void => {
  for (const fps of [24_000 / 1001, 24, 25, 30, 60, 120])
    for (let frame: number = 0; frame < 200; ++frame) {
      const at: number = 7_200 * fps + frame;
      const texts: string[] = [at, at + 0.5, at + 1].map(
        (position: number): string => formatInspectorSecond(position / fps, fps, true),
      );
      assert.equal(new Set(texts).size, 3, `${texts.join(", ")} at ${fps}`);
    }
});
