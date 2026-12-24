import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeInspectorCommand } from "./describeInspectorCommand";

describe("describeInspectorCommand", (): void => {
  test("names a command's keys as they are printed", (): void => {
    const run = (): void => {};
    assert.equal(
      describeInspectorCommand({
        ...{ id: "a", label: "Play", run },
        keys: [{ key: " " }, { key: "k", ctrl: true, shift: true }, { key: "Home" }],
      }),
      "Play (Space or Ctrl+Shift+K or Home)",
    );
    assert.equal(
      describeInspectorCommand({ id: "a", label: "Play", keys: [], run }),
      "Play",
    );
  });
});
