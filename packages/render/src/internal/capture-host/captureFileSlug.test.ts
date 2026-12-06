import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { captureFileSlug } from "./captureFileSlug";

describe("captureFileSlug", (): void => {
  test("keeps letters, digits, underscores and hyphens", (): void => {
    assert.equal(captureFileSlug("Film_2-a"), "Film_2-a");
  });

  test("turns each run of other characters into one underscore", (): void => {
    assert.equal(captureFileSlug("orbit:30, 45"), "orbit_30_45");
    assert.equal(captureFileSlug("a/b.c é"), "a_b_c_");
  });
});
