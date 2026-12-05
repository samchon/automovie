import { assert, test } from "../../../../../test/src/support/unit";
import { validDigest } from "./validDigest";

test("accepts canonical lowercase SHA-256 digests", (): void => {
  const hex: string = "0123456789abcdef".repeat(4);
  assert.deepEqual(validDigest(`sha256:${hex}`), true, "valid");
  assert.deepEqual(validDigest(`sha256:${hex.toUpperCase()}`), false, "upper");
  assert.deepEqual(validDigest(`sha256:${hex.slice(1)}`), false, "short");
  assert.deepEqual(validDigest(`sha256:${hex}0`), false, "long");
  assert.deepEqual(validDigest(`sha512:${hex}`), false, "algorithm");
  assert.deepEqual(validDigest(hex), false, "bare");
});
