import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "./at";
import { based } from "./based";
import { during } from "./during";
import { labelled } from "./labelled";
import { sum } from "./sum";

const { shareOf } = labelled("Walk");

test("a contact can cross a pass while a limb key stays in its own pass", (): void => {
  const share = sum(1, 0.25);
  const contact = shareOf("step", share, "passed");
  const key = shareOf("step", share);
  assert.ok(contact.type === "between" && key.type === "between");
  assert.equal(contact.passed, "cycle");
  assert.equal(key.passed, undefined);
  assert.deepEqual(contact.share, share);
  assert.deepEqual(key.share, share);
});

test("a share states the total of which it is a part", (): void => {
  const [share, of] = [sum(0.4, 0.2), sum(0.4, 0.2, 0.9)];
  const moment = shareOf("step", share, undefined, of);
  assert.ok(moment.type === "between");
  assert.deepEqual([moment.share, moment.of, moment.passed], [share, of, undefined]);
  // One second of two is the middle of the pass, and one share of a whole is its end.
  const middle = shareOf("step", 1, undefined, 2);
  assert.ok(middle.type === "between");
  assert.deepEqual([middle.share, middle.of], [1, 2]);
  assert.deepEqual(shareOf("step", 1), { type: "edge", statement: "@Walk/step", side: "end" });
});

test("a joint key preserves the offset of the meeting it precedes", (): void => {
  const meeting = at("meets", 0.25);
  const [base] = based(during(at("begin"), meeting), meeting, [{
    body: "arm", pace: { type: "keyed" }, ramp: 0,
    keys: [
      { before: 0.25, values: [{ of: "bend", value: 5 }] },
      { before: 0.125, values: [{ of: "bend", value: 10 }] },
    ],
  }], "Hand");
  assert.ok(base?.type === "base");
  assert.deepEqual(base.keys.map(({ at: moment }) => moment), [
    at("meets", sum(0.25, { value: 0.25, factor: -1 })), at("meets", sum(0.25, { value: 0.125, factor: -1 })),
  ]);
});
