import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createHumanDialogueCues } from "./createHumanDialogueCues";

test("cues each line's start, accents, phrase ends and end in time order", () => {
  assert.deepEqual(
    createHumanDialogueCues([
      { start: 3, end: 5, accents: [4] },
      { start: 0, end: 2, accents: [1.5, 0.5], phrases: [1] },
    ]),
    [
      { name: "lineStart", time: 0 },
      { name: "accent", time: 0.5 },
      { name: "phraseEnd", time: 1 },
      { name: "accent", time: 1.5 },
      { name: "lineEnd", time: 2 },
      { name: "lineStart", time: 3 },
      { name: "accent", time: 4 },
      { name: "lineEnd", time: 5 },
    ],
  );
});

test("keeps a line's own order where two cues share a second", () => {
  assert.deepEqual(
    createHumanDialogueCues([{ start: 1, end: 1, accents: [1] }]).map(({ name }) => name),
    ["lineStart", "accent", "lineEnd"],
  );
});

test("refuses a line ending before it starts and an accent or phrase end outside its line", () => {
  assert.throws(() => createHumanDialogueCues([{ start: 2, end: 1 }]));
  assert.throws(() => createHumanDialogueCues([{ start: 0, end: 1, accents: [1.5] }]));
  assert.throws(() => createHumanDialogueCues([{ start: 0, end: 1, phrases: [-0.5] }]));
});
