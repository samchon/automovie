import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { START } from "../../internal/test/staging/armedPistol";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

describe("Pistol highReady declaration", (): void => {
  test("highReady carriage declares for either hand", (): void => {
    const how = AutoMovieMotionPistol.READY_CARRIAGES.highReady;
    for (const side of ["left", "right"] as const) {
      const act = AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how });
      assert.equal(act.type, "group");
      assert.equal(act.id, "raises");
      assert.ok(act.statements.length > 0);
    }
  });
});
