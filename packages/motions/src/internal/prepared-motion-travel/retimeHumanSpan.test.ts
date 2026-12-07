import assert from "node:assert/strict";
import { test } from "vitest";
import type { IHumanRetiming } from "../action-admission/IHumanRetiming";


import { retimeHumanSpan } from "./retimeHumanSpan";

test("moves a window by the retiming and keeps its other fields", () => {
  const retiming: IHumanRetiming = { offset: 1, scale: 1.5, sourceEnd: 2, targetEnd: 6 };
  assert.deepEqual(retimeHumanSpan({ name: "plant", start: 0.5, end: 2 }, retiming), {
    name: "plant",
    start: 1.75,
    end: 4,
  });
});
