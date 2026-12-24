import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { differsBeyondInspectorTrails } from "./differsBeyondInspectorTrails";
import { readInspectorAddress } from "./readInspectorAddress";

describe("differsBeyondInspectorTrails", (): void => {
  const differs = (one: string, other: string): boolean =>
    differsBeyondInspectorTrails(
      readInspectorAddress(one),
      readInspectorAddress(other),
    );

  test("does not see another trail, reach or tick count", (): void => {
    assert.equal(differs("at=1&trail=hero&reach=.5&ticks=2", "at=1"), false);
    assert.equal(
      differs("at=1&trail=hero&reach=.5", "at=1&trail=prop&reach=2&ticks=8"),
      false,
    );
  });

  test("sees anything else the inspection asks for", (): void => {
    assert.equal(differs("at=1&trail=hero&hide=prop", "at=1&trail=hero"), true);
    assert.equal(differs("at=1&hide=prop", "at=1&trail=hero"), true);
    assert.equal(differs("at=1&hide=prop&trail=hero", "at=1&hide=prop"), false);
  });
});
