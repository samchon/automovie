import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { matchInspectionPath } from "./matchInspectionPath";

function selects(pattern: string, paths: readonly string[]): string[] {
  return paths.filter((path: string): boolean => matchInspectionPath(path, pattern));
}

const PATHS: readonly string[] = ["", "hero", "hero/torso", "hero/torso/arm.L", "hero/head", "villain/forearm", "set/hero"];

describe("matchInspectionPath", (): void => {
  test("selects every object with a matching name and everything beneath it for a pattern without /", (): void => {
    assert.deepEqual(selects("hero", PATHS), ["hero", "hero/torso", "hero/torso/arm.L", "hero/head", "set/hero"]);
    assert.deepEqual(selects("*arm*", PATHS), ["hero/torso/arm.L", "villain/forearm"]);
  });

  test("anchors a pattern with / at the first name and takes what it reaches with its subtree", (): void => {
    assert.deepEqual(selects("hero/torso", PATHS), ["hero/torso", "hero/torso/arm.L"]);
    assert.deepEqual(selects("hero/*", PATHS), ["hero/torso", "hero/torso/arm.L", "hero/head"]);
    assert.deepEqual(selects("torso/arm.L", PATHS), []);
  });

  test("lets ** stand for any number of names, none included, and select the empty path alone", (): void => {
    assert.deepEqual(selects("**", PATHS), PATHS);
    assert.deepEqual(selects("**/arm.L", PATHS), ["hero/torso/arm.L"]);
    assert.deepEqual(selects("hero/**/arm.L", PATHS), ["hero/torso/arm.L"]);
    assert.deepEqual(selects("hero/**/torso", PATHS), ["hero/torso", "hero/torso/arm.L"]);
  });

  test("keeps * inside one name, counts letter case and reads other characters literally", (): void => {
    assert.equal(matchInspectionPath("hero/torso", "h*o"), true);
    assert.equal(matchInspectionPath("hero/torso", "hero*torso"), false);
    assert.equal(matchInspectionPath("Hero", "hero"), false);
    assert.equal(matchInspectionPath("hero/arm.L", "arm.L"), true);
    assert.equal(matchInspectionPath("hero/armxL", "arm.L"), false);
    assert.equal(matchInspectionPath("a(1)", "a(1)"), true);
  });

  test("refuses an empty pattern", (): void => {
    assert.throws(() => matchInspectionPath("hero", ""), /An inspection pattern cannot be empty/);
  });
});
