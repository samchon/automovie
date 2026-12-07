import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { capturePlanItems } from "./capturePlanItems";

describe("capturePlanItems", (): void => {
  test("splits at commas, trims and drops empty items", (): void => {
    assert.deepEqual(capturePlanItems(" a, b ,,c ,"), ["a", "b", "c"]);
  });

  test("reads nothing from blank text", (): void => {
    assert.deepEqual(capturePlanItems(""), []);
    assert.deepEqual(capturePlanItems(" , "), []);
  });
});
