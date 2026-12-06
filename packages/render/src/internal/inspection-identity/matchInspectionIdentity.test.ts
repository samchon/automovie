import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { matchInspectionIdentity } from "./matchInspectionIdentity";

describe("matchInspectionIdentity", (): void => {
  test("selects an object by its display path or by its identity path", (): void => {
    assert.equal(matchInspectionIdentity("Armchair/Cushion", "chair/seat", "Armchair/Cushion"), true);
    assert.equal(matchInspectionIdentity("Armchair/Cushion", "chair/seat", "chair/seat"), true);
    assert.equal(matchInspectionIdentity("Armchair/Cushion", "chair/seat", "seat"), true);
  });

  test("never matches a pattern that mixes display names and ids", (): void => {
    assert.equal(matchInspectionIdentity("Armchair/Cushion", "chair/seat", "Armchair/seat"), false);
    assert.equal(matchInspectionIdentity("Armchair/Cushion", "chair/seat", "chair/Cushion"), false);
  });

  test("reads one path once when no display name hides an id", (): void => {
    assert.equal(matchInspectionIdentity("lamp/shade", "lamp/shade", "shade"), true);
    assert.equal(matchInspectionIdentity("lamp/shade", "lamp/shade", "base"), false);
  });
});
