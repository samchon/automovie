import type { IAutoMovieInspectionTrailChannel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeTrailChannel } from "./describeTrailChannel";

describe("describeTrailChannel", (): void => {
  const times: number[] = [0, 0.5, 1];
  const angle: IAutoMovieInspectionTrailChannel = {
    type: "scalar",
    id: "angle",
    label: "Opening",
    unit: "deg",
    values: [0, 45, null],
  };
  const at = (channel: IAutoMovieInspectionTrailChannel, index: number): string =>
    describeTrailChannel(channel, index, times[index]!);

  test("prints a number with its unit and says where there is none", (): void => {
    assert.equal(at(angle, 0), "0 deg");
    assert.equal(at(angle, 1), "45 deg");
    assert.equal(at(angle, 2), "no value here");
    assert.equal(at({ ...angle, invalid: [1] }, 2), "not a finite number here");
    assert.equal(at({ ...angle, unit: "1", resolution: 0.01, values: [0.256] }, 0), "0.26");
  });

  test("prints three components, a place and words by how they are written", (): void => {
    const vector: IAutoMovieInspectionTrailChannel = {
      type: "vector",
      id: "velocity",
      label: "Velocity",
      unit: "m/s",
      space: "world",
      values: [{ x: 1, y: 0, z: -0.5 }],
    };
    assert.equal(at(vector, 0), "(1 m/s, 0 m/s, -0.5 m/s) in world axes");
    const frame: IAutoMovieInspectionTrailChannel = {
      type: "frame",
      id: "place",
      label: "Place on the track",
      unit: "m",
      values: [
        { position: { x: 1, y: 2, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
      ],
    };
    assert.equal(at(frame, 0), "(1 m, 2 m, 3 m), rotation (0, 1, 0, 0)");
    const text: IAutoMovieInspectionTrailChannel = {
      type: "text",
      id: "state",
      label: "Latch",
      unit: "",
      values: ["open", null],
    };
    assert.equal(at(text, 0), "open");
    assert.equal(at(text, 1), "no value here");
  });
});
