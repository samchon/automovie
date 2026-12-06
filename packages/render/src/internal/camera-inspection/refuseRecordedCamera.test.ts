import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseRecordedCamera } from "./refuseRecordedCamera";

test("names the recorded camera's problem in a failure", () => {
  assert.deepEqual(refuseRecordedCamera("is not JSON"), {
    success: false,
    reason: "The recorded camera is not JSON",
  });
});
