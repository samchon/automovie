import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { describeFindingSubjects } from "./describeFindingSubjects";
import { selectFindingSubjects } from "./selectFindingSubjects";

function finding(
  paths: string[],
  subjects?: IAutoMovieInspectionDiagnostics.ISubject[],
): IAutoMovieInspectionDiagnostics.IFinding {
  return {
    check: "collision",
    key: "k",
    code: "penetration",
    paths,
    ...(subjects === undefined ? {} : { subjects }),
    category: "error",
    confidence: "confirmed",
    message: "Overlap.",
    witness: {},
  };
}

test("selects the object a finding names and never one of a similar name", (): void => {
  const drawn: string[] = ["wheel", "wheel.front", "a#b/c.d", "stage/rig.L"];
  assert.deepEqual(selectFindingSubjects(finding(["wheel.front", "a#b/c.d"]), drawn), {
    patterns: ["!wheel.front", "!a#b/c.d"],
    undrawn: [],
  });
  assert.deepEqual(
    selectFindingSubjects(finding(["wheel.rear", "wheel/spoke", "stage/rig.La"]), drawn),
    { patterns: [], undrawn: ["wheel.rear", "wheel/spoke", "stage/rig.La"] },
  );
});

test("selects each object once by its subject and everything beneath a group", (): void => {
  const herd: IAutoMovieInspectionDiagnostics.IFinding = finding(
    ["riders/slot/17", "riders/slot/9", "hero", "room.exr"],
    [
      { path: "herd", part: { name: "instance", index: 17 } },
      { path: "herd", part: { name: "instance", index: 9 } },
      { path: "hero" },
      { path: "room.exr" },
    ],
  );
  assert.deepEqual(selectFindingSubjects(herd, ["herd", "hero/hand", "hero/head"]), {
    patterns: ["!herd", "!hero/**"],
    undrawn: ["room.exr"],
  });
  assert.equal(
    describeFindingSubjects(herd),
    "herd [instance 17] / herd [instance 9] / hero / room.exr",
  );
  assert.equal(describeFindingSubjects(finding(["rope"], [{ path: "rope", part: { name: "matrix" } }])), "rope [matrix]");
});
