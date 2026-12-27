import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { stageOne } from "../test/render/stageOne";
import type { IMotionRow } from "./IMotionRow";
import { prepareMotionRows } from "./prepareMotionRows";

test("opens a motion at the first question and gives the reading of a second again", (): void => {
  const motion: IAutoMovieStagedMotion = stageOne(
    {
      links: ["upper", "lower"],
      joints: [{
        id: "elbow", parent: "upper", child: "lower",
        frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        motion: { type: "axes", axes: [{ id: "flexion", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0 }] },
      }],
    },
    [{ times: [0, 1], coefficients: [0, 0, 0, 0] }],
  );
  const opened = vi.spyOn(AutoMovieKinematicsMotionPlaying, "prepare");
  try {
    const rows: ReturnType<typeof prepareMotionRows> = prepareMotionRows(motion);
    assert.equal(opened.mock.calls.length, 0);
    const read: IMotionRow = rows()!;
    assert.equal(rows(), read);
    assert.equal(opened.mock.calls.length, 1);
    assert.equal(read(0.5), read(0.5));
    assert.notEqual(read(0.5), read(1));
    assert.deepEqual([read(0.5).second, read(1).second], [0.5, 1]);
  } finally {
    opened.mockRestore();
  }
});
