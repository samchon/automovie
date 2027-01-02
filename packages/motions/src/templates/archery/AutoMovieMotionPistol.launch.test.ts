import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../internal/statement/onPart";
import { shifted } from "../../internal/statement/shifted";
import { KICK, START } from "../../internal/test/staging/armedPistol";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

describe("Pistol shot declaration", (): void => {
  test("fire accepts a shot grip and muzzle release declaration", (): void => {
    const act = AutoMovieMotionPistol.fire({
      ...START, id: "fires", side: "right", travel: 0.012, lock: 0.02, breaks: 0.3, recovers: 0.32, stays: 0.1,
      trigger: { meets: 0.1, releases: 0.15 }, kick: KICK,
      shots: [{
        grip: {
          a: shifted(onPart("gun", "mouth"), { y: -0.008 }), b: onPart("bullet", "middle"), lead: 1,
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          end: { over: 0, speed: 20, speedTolerance: 0.5 },
        },
        thing: onPart("bullet", "middle"),
        leaves: null,
      }],
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "fires");
    assert.ok(act.statements.length > 0);
  });
});
