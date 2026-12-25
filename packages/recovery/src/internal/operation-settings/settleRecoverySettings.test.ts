import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieRecoveryError } from "@automovie/interface";

import { RECOVERY_SETTINGS } from "./RECOVERY_SETTINGS";
import { settleRecoverySettings } from "./settleRecoverySettings";

describe("settleRecoverySettings", (): void => {
  test("returns the given object when every setting has a meaning or is absent", (): void => {
    const found: IAutoMovieRecoveryError.IAdmission[] = [];
    const given: { toleranceMm: number; maxSpans: number; maxRefinements?: number | undefined } = {
      toleranceMm: Infinity, maxSpans: 1, maxRefinements: undefined,
    };
    assert.equal(settleRecoverySettings(given, "$input", ["toleranceMm", "maxSpans", "maxRefinements"], found), given);
    assert.deepEqual(found, []);
  });

  test("replaces what has no meaning, removes an optional one and keeps the given object", (): void => {
    const found: IAutoMovieRecoveryError.IAdmission[] = [];
    const given: { toleranceMm: number; cornerDegrees: number; maxRefinements?: number; name: string } = {
      toleranceMm: NaN, cornerDegrees: 180, maxRefinements: -1, name: "kept",
    };
    assert.deepEqual(
      settleRecoverySettings(given, "$input.policy", ["toleranceMm", "cornerDegrees", "maxRefinements"], found),
      { toleranceMm: 1, cornerDegrees: 45, name: "kept" },
    );
    assert.deepEqual(
      found.map(({ path, value, expected }) => [path, value, expected]),
      [
        ["$input.policy.toleranceMm", NaN, "A number above 0."],
        ["$input.policy.cornerDegrees", 180, "A number above 0 and below 180."],
        ["$input.policy.maxRefinements", -1, "A number of at least 0."],
      ],
    );
    assert.match(found[1]!.reason, /45 is assumed/u);
    assert.match(found[2]!.reason, /read as absent/u);
    assert.deepEqual(given, { toleranceMm: NaN, cornerDegrees: 180, maxRefinements: -1, name: "kept" });
  });

  test("lets an operation state its own rule for a name", (): void => {
    const found: IAutoMovieRecoveryError.IAdmission[] = [];
    const own = { toleranceMm: { whole: true, least: 2, most: 8, assumed: 4 } } as const;
    for (const toleranceMm of [1, 9, 2.5])
      assert.deepEqual(settleRecoverySettings({ toleranceMm }, "$input", ["toleranceMm"], found, own), { toleranceMm: 4 });
    assert.deepEqual(settleRecoverySettings({ toleranceMm: 8 }, "$input", ["toleranceMm"], found, own), { toleranceMm: 8 });
    assert.equal(found.length, 3);
    assert.equal(found[0]!.expected, "A whole number of at least 2 and of at most 8.");
  });

  test("assumes only values that have a meaning themselves", (): void => {
    for (const [name, { assumed }] of Object.entries(RECOVERY_SETTINGS)) {
      if (assumed === null) continue;
      const found: IAutoMovieRecoveryError.IAdmission[] = [];
      settleRecoverySettings({ [name]: assumed }, "$input", [name], found);
      assert.deepEqual(found, [], name);
    }
  });
});
