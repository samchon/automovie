import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { worldRootSha256 } from "./worldRootSha256";

describe("worldRootSha256", (): void => {
  test("spells the FIPS 180-2 digests as bare lowercase hex", (): void => {
    assert.equal(
      worldRootSha256(new TextEncoder().encode("abc")),
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    assert.equal(
      worldRootSha256(new Uint8Array(0)),
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });
});
