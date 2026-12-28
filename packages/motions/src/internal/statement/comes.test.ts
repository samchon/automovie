import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { at } from "./at";
import { comes } from "./comes";
import { labelled } from "./labelled";

describe("When a moment comes after another one", (): void => {
  test("no time makes both one moment, and any other time is a wish", (): void => {
    const begin = at("begin");
    assert.deepEqual(comes("met", begin, 0).bounds, [{ after: begin, least: 0, most: 0 }]);
    assert.deepEqual(comes("met", begin, 0.3).bounds, [{ after: begin, least: 0, prefers: 0.3 }]);
    assert.deepEqual(labelled("Meeting").lasts("met", 0).moments, [comes("end", at("@Meeting/met"), 0)]);
  });
});
