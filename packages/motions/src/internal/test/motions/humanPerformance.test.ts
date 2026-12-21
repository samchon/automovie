import type { IAutoMovieMotionPerformance } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { motionSession } from "./humanPerformance";

const session = motionSession.file();
const source: IAutoMovieMotionPerformance = {
  type: "performance", id: "shared-name", performers: [],
  location: { file: "independent.ts", line: 1, column: 1 },
};

test("each play starts empty and cannot remove a sibling declaration", () => {
  const first = session();
  assert.equal(first.add(source).value, true);
  const second = session();
  assert.equal(second.replace([]).value, false);
  assert.equal(second.add(source).value, true);
  assert.equal(first.remove(source.type, source.id).value, true);
  assert.equal(second.remove(source.type, source.id).value, true);
});

test("the same id is available to an independent test", () => {
  assert.equal(session().add(source).value, true);
});
