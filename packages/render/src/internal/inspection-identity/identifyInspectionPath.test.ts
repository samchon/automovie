import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { identifyInspectionPath } from "./identifyInspectionPath";

const ALIASES: ReadonlyMap<string, string> = new Map([
  ["Armchair", "chair"],
  ["Armchair/Cushion", "chair/seat"],
  ["Lamp/Shade", "lamp/shade"],
]);

function aliasOf(path: string): string | undefined {
  return ALIASES.get(path);
}

describe("identifyInspectionPath", (): void => {
  test("replaces the longest aliased leading run and keeps the names after it", (): void => {
    assert.equal(identifyInspectionPath("Armchair/Cushion/edge/3", aliasOf), "chair/seat/edge/3");
    assert.equal(identifyInspectionPath("Armchair/back/edge/3", aliasOf), "chair/back/edge/3");
    assert.equal(identifyInspectionPath("Lamp/Shade", aliasOf), "lamp/shade");
  });

  test("keeps a path no alias leads, including one that holds an alias later on", (): void => {
    assert.equal(identifyInspectionPath("Lamp/base", aliasOf), "Lamp/base");
    assert.equal(identifyInspectionPath("room/Armchair", aliasOf), "room/Armchair");
    assert.equal(identifyInspectionPath("", aliasOf), "");
  });

  test("asks the longest prefix first and stops at the first answer", (): void => {
    const asked: string[] = [];
    identifyInspectionPath("a/b/c", (path: string): string | undefined => {
      asked.push(path);
      return path === "a/b" ? "x" : undefined;
    });
    assert.deepEqual(asked, ["a/b/c", "a/b"]);
  });
});
