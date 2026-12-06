import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { flag } from "./flag";

test("reads an inspection switch as 1, true, empty, 0 or false, else its default", () => {
  assert.equal(flag("xray", "", false), true);
  assert.equal(flag("xray", "1", false), true);
  assert.equal(flag("xray", "true", false), true);
  assert.equal(flag("xray", "0", true), false);
  assert.equal(flag("xray", "false", true), false);
  assert.equal(flag("xray", null, true), true);
  assert.equal(flag("xray", undefined, false), false);
});

test("refuses any other text by key", () => {
  assert.throws(() => flag("xray", "yes", false), {
    message: 'Inspection xray "yes" is not 1, true, 0 or false',
  });
});
