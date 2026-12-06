import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { sameWindow } from "./sameWindow";

describe("sameWindow", () => {
  const window = { start: 0.2, end: 0.9, through: 0.5 };

  test("matches a window with every second equal", () => {
    assert.equal(sameWindow({ ...window }, window), true);
  });

  test("differs from an absent window or any other second", () => {
    assert.equal(sameWindow(undefined, window), false);
    assert.equal(sameWindow({ ...window, start: 0.25 }, window), false);
    assert.equal(sameWindow({ ...window, end: 1 }, window), false);
    assert.equal(sameWindow({ ...window, through: 0.6 }, window), false);
  });
});
