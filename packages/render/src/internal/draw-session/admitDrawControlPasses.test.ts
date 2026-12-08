import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { admitDrawControlPasses } from "./admitDrawControlPasses";

describe("admitDrawControlPasses", (): void => {
  test("keeps the named guide passes in request order", (): void => {
    assert.deepEqual(admitDrawControlPasses(["pose", "depth"]), ["pose", "depth"]);
    assert.deepEqual(admitDrawControlPasses([]), []);
  });

  test("refuses beauty as the film itself, a name that is no guide pass and a repeat", (): void => {
    assert.throws(() => admitDrawControlPasses(["beauty"]), /is the film itself/);
    assert.throws(() => admitDrawControlPasses(["faces"]), /"faces" is not a guide pass/);
    assert.throws(() => admitDrawControlPasses(["pose", "pose"]), /"pose" is named twice/);
  });
});
