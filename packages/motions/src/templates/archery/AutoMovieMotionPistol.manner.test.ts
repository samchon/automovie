import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { KICK, START } from "../../internal/test/staging/armedPistol";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

const draw = (key: string, mean: number) =>
  ({ type: "drawn" as const, law: "even" as const, key, mean, deviation: mean / 8, per: "occurrence" as const });

describe("Pistol declarations under a manner", (): void => {
  test("fire accepts drawn aim, break, lock and recovery durations", (): void => {
    const act = AutoMovieMotionPistol.fire({
      ...START, id: "fires", side: "right", travel: 0.012,
      arrives: draw("arrives", 0.6), breaks: draw("breaks", 0.3), lock: draw("lock", 0.02), recovers: draw("recovers", 0.32),
      stays: 0.1, trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "fires");
    assert.ok(act.statements.length > 0);
  });
});
