import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { describeInspectorColors } from "./describeInspectorColors";
import { divideInspectorColors } from "./divideInspectorColors";

describe("divideInspectorColors", (): void => {
  test("gives each colour the same part of the field", (): void => {
    assert.equal(divideInspectorColors([]), undefined);
    assert.deepEqual(divideInspectorColors([0xbc0000]), {
      background: "#bc0000",
    });
    assert.deepEqual(divideInspectorColors([0xff0000, 0]), {
      background: "linear-gradient(to right, #ff0000 0% 50%, #000000 50% 100%)",
    });
  });

  test("says in words what the field shows", (): void => {
    assert.equal(
      describeInspectorColors({ colors: [0xff], textured: true }),
      "#0000ff, textured",
    );
    assert.equal(
      describeInspectorColors({ colors: [1, 2, 3], textured: false }),
      "3 colours",
    );
  });
});
