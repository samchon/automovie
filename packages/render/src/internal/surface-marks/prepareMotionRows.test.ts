import type { IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { stageOne } from "../test/render/stageOne";
import type { IMotionRow } from "./IMotionRow";
import { prepareMotionRows } from "./prepareMotionRows";

test("opens a motion at the first question and gives the reading of a second again", (): void => {
  const staged: IAutoMovieStagedMotion = stageOne(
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
  // Opening a motion has to read its curves, so their reads show each opening.
  let reads: number = 0;
  const motion: IAutoMovieStagedMotion = {
    ...staged,
    get curves(): IAutoMovieStagedMotion["curves"] {
      ++reads;
      return staged.curves;
    },
  };
  const rows: ReturnType<typeof prepareMotionRows> = prepareMotionRows(motion);
  assert.equal(reads, 0);
  const read: IMotionRow = rows()!;
  const opened: number = reads;
  assert.ok(opened > 0);
  assert.equal(rows(), read);
  assert.equal(reads, opened);
  assert.equal(read(0.5), read(0.5));
  assert.notEqual(read(0.5), read(1));
  assert.deepEqual([read(0.5).second, read(1).second], [0.5, 1]);
});
