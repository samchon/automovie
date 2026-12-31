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

test.each([200, 400])("indexes %i drawn prefixes once across many undrawn findings", (count): void => {
  const drawn: string[] = Array.from({ length: count }, (_, i): string => `scene/group${i}/mesh`);
  const missing: string[] = Array.from({ length: count / 2 }, (_, i): string => `absent/item${i}`);
  let reads: number = 0;
  const countedDrawn = new Proxy(drawn, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && /^\d+$/u.test(prop)) ++reads;
      return Reflect.get(target, prop, receiver);
    },
  });
  const result = selectFindingSubjects(
    finding(["scene/group42", ...missing]),
    countedDrawn,
  );
  assert.deepEqual(result.patterns, ["!scene/group42/**"]);
  assert.deepEqual(result.undrawn, missing);
  // Each drawn path is read once to build the index, never once per undrawn subject.
  assert.ok(reads <= count, `${reads} reads for ${count} paths`);
});
