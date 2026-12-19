import type { IAutoMovieMotionHumanPartKeepClear } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanClearance } from "./AutoMovieMotionHumanClearance";

/** keep wraps the parts, obstacle, gap and passage in a keepClear operation. */
test("clearance keep keeps the parts, obstacle, gap and passage", (): void => {
  const props = {
    parts: ["rightArm"],
    against: { type: "aperture", entity: "doorway", id: "door" },
    gap: 0.02,
    start: "start",
    end: "end",
  } as unknown as IAutoMovieMotionHumanPartKeepClear<string>["props"];
  const operation = AutoMovieMotionHumanClearance.keep(props);
  assert.equal(operation.type, "keepClear");
  assert.equal(operation.props, props);
  const tighter = AutoMovieMotionHumanClearance.keep({ ...props, gap: 0.01 } as typeof props);
  assert.notEqual(tighter.props.gap, operation.props.gap);
});
