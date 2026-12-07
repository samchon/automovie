import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { captureFindingObligationKey } from "./captureFindingObligationKey";

describe("captureFindingObligationKey", (): void => {
  test("addresses an obligation by scope, check and key", (): void => {
    assert.equal(
      captureFindingObligationKey("film", { check: "reach", key: "anna" }),
      '["film","reach","anna"]',
    );
  });

  test("keeps owner fields holding delimiters apart", (): void => {
    assert.notEqual(
      captureFindingObligationKey("film,reach", { check: "a", key: "b" }),
      captureFindingObligationKey("film", { check: "reach,a", key: "b" }),
    );
  });
});
