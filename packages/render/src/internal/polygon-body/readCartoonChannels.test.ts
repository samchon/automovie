import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readCartoonChannels } from "./readCartoonChannels";

describe("readCartoonChannels", (): void => {
  test("draws each side's channel as the action of the same movement", (): void => {
    assert.deepEqual(
      readCartoonChannels(new Map([
        ["mouthSmileLeft", 0.25],
        ["eyeBlinkRight", 1],
        ["browDownLeft", 0.5],
      ])),
      {
        expression: {
          units: [
            { unit: "browLowerer", side: "left", intensity: 0.5 },
            { unit: "lipCornerPuller", side: "left", intensity: 0.25 },
            { unit: "eyesClosed", side: "right", intensity: 1 },
          ],
        },
        unsupported: [],
      },
    );
  });

  test("adds the channels of one action and stops at the whole action", (): void => {
    assert.deepEqual(
      readCartoonChannels(new Map([["browInnerUp", 0.5], ["browInnerUpLeft", 0.75], ["browInnerUpRight", 0.25]]))
        .expression.units,
      [
        { unit: "innerBrowRaiser", side: "left", intensity: 1 },
        { unit: "innerBrowRaiser", side: "right", intensity: 0.75 },
      ],
    );
  });

  test("keeps the lips together over an open jaw as far as the mouth closes", (): void => {
    const opening = (jaw: number, close: number): number[] =>
      readCartoonChannels(new Map([["mouthClose", close], ["jawOpen", jaw]]))
        .expression.units.map(({ intensity }) => intensity);
    assert.deepEqual(opening(0.75, 0.25), [0.5, 0.5]);
    assert.deepEqual(opening(0.5, 0.5), []);
    assert.deepEqual(opening(0.25, 1), []);
  });

  test("reports a shown channel without a mark and skips one at rest", (): void => {
    assert.deepEqual(
      readCartoonChannels(new Map([["mouthPucker", 0.5], ["cheekPuff", 0], ["tongueOut", 0.1]])),
      { expression: { units: [] }, unsupported: ["mouthPucker", "tongueOut"] },
    );
  });
});
