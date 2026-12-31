import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "./at";
import { during } from "./during";
import { labelled } from "./labelled";
import { sum } from "./sum";

const { leading } = labelled("Meeting");

test("a base leads on the way to a meeting, and a way worked out to 0 s leaves it for the time of the meeting", (): void => {
  const [begin, met, end] = [at("@Meeting/begin"), at("@Meeting/met"), at("@Meeting/end")];
  const zero = sum(0.3, { value: 0.3, factor: -1 });
  const table = { type: "table" as const, by: "skill", rows: [{ at: 0, value: 0 }, { at: 1, value: 0.2 }] };
  for (const arrives of [undefined, 0]) assert.deepEqual(leading("met", arrives, end), during(met, end));
  assert.deepEqual(leading("met", 0.4, end), during(begin, met));
  for (const arrives of [zero, table])
    assert.deepEqual(leading("met", arrives, end), { ...during(begin, met), atCoincidence: { to: end } });
});
