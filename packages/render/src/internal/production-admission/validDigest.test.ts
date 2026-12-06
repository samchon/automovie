import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validDigest } from "./validDigest";

describe("validDigest", (): void => {
  test("admits only the prefixed lowercase 64-digit SHA-256 spelling", (): void => {
    const hex: string = "0123456789abcdef".repeat(4);
    const cases: readonly (readonly [string, string, boolean])[] = [
      ["canonical", `sha256:${hex}`, true],
      ["uppercase", `sha256:${hex.toUpperCase()}`, false],
      ["63 digits", `sha256:${hex.slice(1)}`, false],
      ["65 digits", `sha256:${hex}0`, false],
      ["other algorithm", `sha512:${hex}`, false],
      ["no prefix", hex, false],
    ];
    for (const [name, value, valid] of cases) assert.equal(validDigest(value), valid, name);
  });
});
