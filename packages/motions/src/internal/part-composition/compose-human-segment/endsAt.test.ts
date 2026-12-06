import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HANDOFF } from "./HANDOFF";
import { endsAt } from "./endsAt";

test("endsAt", async (t) => {
  await t.test("matches a played overlay's end within the handoff", () => {
    assert.equal(endsAt({ entryTime: 1, end: 2 }, 2), true);
    assert.equal(endsAt({ entryTime: 1, end: 2 }, 2 + HANDOFF / 2), true);
    assert.equal(endsAt({ entryTime: 1, end: 2 }, 2 + 2 * HANDOFF), false);
  });

  await t.test("matches no overlay that never played", () => {
    assert.equal(endsAt({ entryTime: 2, end: 2 }, 2), false);
  });
});
