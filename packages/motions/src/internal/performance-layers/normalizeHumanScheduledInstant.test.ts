import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { normalizeHumanScheduledInstant } from "./normalizeHumanScheduledInstant";

test("reads a bare number as a film second", () => {
  assert.deepEqual(normalizeHumanScheduledInstant(2.5), { type: "film", time: 2.5 });
});

test("tags a saved reference and keeps a tagged source as given", () => {
  assert.deepEqual(normalizeHumanScheduledInstant({ of: "wave", event: "peak" }), {
    of: "wave",
    event: "peak",
    type: "reference",
  });
  const tagged = { type: "reference" as const, of: "wave" };
  assert.equal(normalizeHumanScheduledInstant(tagged), tagged);
  const film = { type: "film" as const, time: 1 };
  assert.equal(normalizeHumanScheduledInstant(film), film);
});
