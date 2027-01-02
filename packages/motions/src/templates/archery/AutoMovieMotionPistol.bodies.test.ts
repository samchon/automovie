import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { KICK, START } from "../../internal/test/staging/armedPistol";
import { worldAt } from "../../internal/test/staging/worldAt";
import { AutoMovieMotionPistol } from "./AutoMovieMotionPistol";

describe("Pistol declarations", (): void => {
  test.each(["aim", "lowReady"] as const)("carry declares %s for either hand", (how): void => {
    const carriage: AutoMovieMotionPistol.Carriage = how === "aim" ? "aim" : AutoMovieMotionPistol.READY_CARRIAGES[how];
    for (const side of ["left", "right"] as const) {
      const act = AutoMovieMotionPistol.carry({ ...START, id: "raises", side, how: carriage });
      assert.equal(act.type, "group");
      assert.equal(act.id, "raises");
      assert.ok(act.statements.length > 0);
    }
  });

  test("carry accepts an explicit world target and reach", (): void => {
    const act = AutoMovieMotionPistol.carry({
      ...START, id: "raises", side: "right", how: "aim", toward: worldAt({ x: 0.2, y: 1.5, z: 5 }), reach: 0.45, arrives: 0.5,
    });
    assert.equal(act.type, "group");
    assert.ok(act.statements.length > 0);
  });

  test("fire declares aim, trigger break, launch and recovery", (): void => {
    const act = AutoMovieMotionPistol.fire({
      ...START, id: "fires", side: "right", travel: 0.012, lock: 0.01, breaks: 0.3, recovers: 0.32, stays: 0.1,
      trigger: { meets: 0.1, releases: 0.15 }, kick: KICK, shots: [],
    });
    assert.equal(act.type, "group");
    assert.equal(act.id, "fires");
    assert.ok(act.statements.length > 0);
  });
});
