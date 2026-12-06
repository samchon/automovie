import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { cued } from "./cued";

test("lists each subject given a cue once, in first-given order", () => {
  assert.deepEqual(
    cued([
      { subject: "door", cue: { name: "open", time: 1 } },
      { subject: "lamp", cue: { name: "on", time: 0.5 } },
      { subject: "door", cue: { name: "close", time: 3 } },
    ]),
    ["door", "lamp"],
  );
  assert.deepEqual(cued([]), []);
});
