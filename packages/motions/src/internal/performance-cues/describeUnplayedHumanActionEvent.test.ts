import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { describeUnplayedHumanActionEvent } from "./describeUnplayedHumanActionEvent";

test("names the action, its stop and the event it never plays, to the millisecond", () => {
  assert.equal(
    describeUnplayedHumanActionEvent("wave", { name: "peak", time: 2.25 }, 1.5),
    "wave stops at 1.500 s, before its planned peak at 2.250 s, so that event is never played",
  );
});
