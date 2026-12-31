import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "./at";
import { during } from "./during";
import { labelled } from "./labelled";
import { sum } from "./sum";

const { keeping } = labelled("Meeting");

test("a stay of a literal 0 s is its moment, and a stay worked out to 0 s keeps both of its ends", (): void => {
  const [arrival, end] = [at("@Meeting/met"), at("@Meeting/end")];
  const zero = sum(0.3, { value: 0.3, factor: -1 });
  const table = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0 }, { at: 1, value: 0.2 }] };
  assert.deepEqual(keeping("met", 0, end), arrival);
  assert.deepEqual(keeping("met", 0.2, end), during(arrival, end));
  for (const stays of [zero, table])
    assert.deepEqual(keeping("met", stays, end), { type: "interval", from: arrival, to: end, atCoincidence: "moment" });
  assert.deepEqual(keeping("met", null, null), during(arrival, null));
});
