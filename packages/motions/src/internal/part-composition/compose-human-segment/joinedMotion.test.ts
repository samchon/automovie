import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { joinedMotion } from "./joinedMotion";

test("joinedMotion", async (t) => {
  await t.test("joins the parts' events in order and ends at the span's end", () => {
    const motion = joinedMotion(
      [
        prepareHumanPart({ events: [{ name: "lift", time: 0.5 }] }),
        prepareHumanPart({ events: [{ name: "set", time: 1 }] }),
      ],
      4,
    );
    assert.deepEqual(motion.events, [
      { name: "lift", time: 0.5 },
      { name: "set", time: 1 },
    ]);
    assert.equal(motion.end, 4);
    assert.deepEqual(motion.interrupts, {});
  });

  await t.test("runs an unbounded span to infinity", () => {
    assert.equal(joinedMotion([prepareHumanPart({})], Infinity).end, Infinity);
  });
});
