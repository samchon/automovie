import type { IAutoMovieInspectionTrailChannel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeInspectorTime } from "./describeInspectorTime";
import { describeTrailChannel } from "./describeTrailChannel";
import { prepareInspectorSecond } from "./prepareInspectorSecond";

describe("describeTrailChannel", (): void => {
  const angle: IAutoMovieInspectionTrailChannel = {
    type: "scalar",
    id: "angle",
    label: "Opening",
    unit: "deg",
    values: [0, 45, null, Infinity],
  };
  const at = describeTrailChannel;

  test("prints a number with its unit and says where there is none", (): void => {
    assert.equal(at(angle, 0), "0 deg");
    assert.equal(at(angle, 1), "45 deg");
    assert.equal(at(angle, 2), "no value here");
    assert.equal(at(angle, 3), "infinite");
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

  test("describeInspectorTime reuses a panel-held prepared second formatter", (): void => {
    const base = prepareInspectorSecond(24);
    let calls: number = 0;
    const counted = (seconds: number): string => {
      ++calls;
      return base(seconds);
    };
    const plain: string = describeInspectorTime({ filmTime: 10 / 24 }, 24, counted);
    const framed: string = describeInspectorTime(
      { filmTime: 10 / 24, outputFrame: 10 },
      24,
      counted,
    );
    assert.equal(calls, 2);
    assert.equal(plain, "0.42 s");
    assert.equal(framed, "0.42 s (frame 10)");

    // Positive control: a different time produces a different formatted readout.
    assert.notEqual(
      describeInspectorTime({ filmTime: 20 / 24 }, 24, counted),
      plain,
    );
  });
});
