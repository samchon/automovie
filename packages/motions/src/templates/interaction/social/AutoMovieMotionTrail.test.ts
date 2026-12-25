import type { IAutoMovieCoordinateReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { placeReacher } from "../../../internal/test/staging/placeReacher";
import { playActs } from "../../../internal/test/staging/playActs";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { AutoMovieMotionAttention } from "./AutoMovieMotionAttention";
import { AutoMovieMotionTrail } from "./AutoMovieMotionTrail";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";

useStageCompiler();

/** Finds a nested statement by id along a chain of groups. */
function findStatement(group: IAutoMovieStagingGroup, ...path: readonly string[]): IAutoMovieStagingStatement {
  let current: IAutoMovieStagingStatement = group;
  for (const id of path) {
    assert.ok(current.type === "group", `expected group before ${id}`);
    const next: IAutoMovieStagingStatement | undefined = current.statements.find((statement) => statement.id === id);
    assert.ok(next !== undefined, `missing statement ${id}`);
    current = next;
  }
  return current;
}

describe("Follow-through along coordinate chains", (): void => {
  test("emits chained type: lag additions along any rig-agnostic coordinate chain", (): void => {
    const boom: IAutoMovieCoordinateReference = { body: "excavator", of: "boom", axis: "flexion" };
    const stick: IAutoMovieCoordinateReference = { body: "excavator", of: "stick", axis: "flexion" };
    const bucket: IAutoMovieCoordinateReference = { body: "excavator", of: "bucket", axis: "flexion" };

    const group = AutoMovieMotionTrail.trail({
      id: "digTrail",
      from: STAGE_START,
      chain: [boom, stick, { coordinate: bucket, delay: 0.18, factor: 0.6 }],
      delay: 0.1,
      factor: 0.4,
      ramp: 0.05,
      lasts: 2,
    });

    const lag0 = findStatement(group, "way", "lag0", "way", "lies");
    assert.ok(lag0.type === "addition");
    assert.deepEqual(lag0.law, { type: "lag", of: boom, delay: 0.1 });
    assert.deepEqual(lag0.on, [{ type: "coordinate", coordinate: stick, factor: 0.4 }]);
    assert.equal(lag0.ramp, 0.05);

    const lag1 = findStatement(group, "way", "lag1", "way", "lies");
    assert.ok(lag1.type === "addition");
    assert.deepEqual(lag1.law, { type: "lag", of: stick, delay: 0.18 });
    assert.deepEqual(lag1.on, [{ type: "coordinate", coordinate: bucket, factor: 0.6 }]);
    assert.equal(lag1.ramp, 0.05);
  });

  test("attend cascades eyes -> head -> upper carrier via type: lag only when carrier is requested", (): void => {
    const plain = AutoMovieMotionAttention.attend({
      id: "looks",
      from: STAGE_START,
      body: "a",
      toward: onPart("b", "head"),
      arrives: 0.3,
      follows: 0.2,
      lasts: 1,
    });
    const plainWay = findStatement(plain, "way");
    assert.ok(plainWay.type === "group");
    assert.equal(plainWay.statements.some((statement) => statement.id.startsWith("carrier_")), false);

    const body = { id: "horse", names: { head: "skull", chest: "withers" } } as const;
    const withCarrier = AutoMovieMotionAttention.attend({
      id: "attends",
      from: STAGE_START,
      body,
      toward: onPart("target"),
      arrives: 0.3,
      follows: 0.2,
      lasts: 1,
      carrier: { delay: 0.15, factor: 0.4, ramp: 0.08, part: "chest" },
    });
    for (const axis of ["twist", "flexion"] as const) {
      const addition = findStatement(withCarrier, "way", `carrier_${axis}`, "way", "lag0", "way", "lies");
      assert.ok(addition.type === "addition");
      assert.deepEqual(addition.law, { type: "lag", of: { body: "horse", of: "skull", axis }, delay: 0.15 });
      assert.deepEqual(addition.on, [{ type: "coordinate", coordinate: { body: "horse", of: "withers", axis }, factor: 0.4 }]);
      assert.equal(addition.ramp, 0.08);
    }
  });

  test("chained type: lag compiles and trails a moving leader coordinate at runtime without missed statements", (): void => {
    const played = playActs({
      seconds: 2,
      gravity: 0,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionPosture.play({
          id: "lifts",
          from: STAGE_START,
          body: "arm",
          pace: { type: "keyed" },
          keys: [
            { when: 0, values: [{ of: "lift", value: 40 }] },
            { when: 1, values: [{ of: "lift", value: 80 }] },
            { when: 1, values: [{ of: "lift", value: 80 }] },
          ],
        }),
        AutoMovieMotionTrail.trail({
          id: "trails",
          from: STAGE_START,
          chain: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }],
          delay: 0.2,
          factor: 0.5,
          ramp: 0,
          lasts: 2,
        }),
      ],
    });
    const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
    assert.deepEqual(missed, []);
    // While lift rises (t = 0.5), bend trails negatively below its -80 rest value, then settles back to -80 after delay.
    assert.ok(played.value("arm", "bend", 0.5) < -80.5, `expected trailing bend at 0.5 s, got ${played.value("arm", "bend", 0.5)}`);
    assertNear(played.value("arm", "bend", 1.5), -80, "settled bend after delay", 0.1);
  });

  test("trail covers factor, ramp, per-link delay/factor, finite lasts end, and a 3-link chain", (): void => {
    const run = (factor: number, ramp: number) => playActs({
      seconds: 2.2, gravity: 0,
      bodies: [placeReacher({ id: "arm", length: 0.5, at: ORIGIN })],
      statements: [
        AutoMovieMotionPosture.play({
          id: "drives", from: STAGE_START, body: "arm", pace: { type: "keyed" },
          keys: [{ when: 0, values: [{ of: "turn", value: 0 }] }, { when: 1, values: [{ of: "turn", value: 40 }] }, { when: 1, values: [{ of: "turn", value: 40 }] }],
        }),
        AutoMovieMotionTrail.trail({
          id: "chain", from: STAGE_START,
          chain: [
            { body: "arm", of: "turn" },
            { coordinate: { body: "arm", of: "lift" }, delay: 0.15, factor },
            { coordinate: { body: "arm", of: "bend" }, delay: 0.25, factor: factor * 0.5 },
          ],
          delay: 0.1, factor, ramp, lasts: 1.4,
        }),
      ],
    });
    const small = run(0.3, 0);
    const large = run(0.8, 0.2);
    assertNear(small.second("chain/end"), 1.4, "finite lasts end");
    assertNear(large.second("chain/end"), 1.4, "finite lasts end with ramp");
    // Larger factor yields larger trailing deflection on link 1 (lift) and cascades to link 2 (bend)
    // once lift itself changes (after turn finishes its ramp at t = 1.0 s).
    assert.ok(Math.abs(large.value("arm", "lift", 0.6) - 40) > Math.abs(small.value("arm", "lift", 0.6) - 40) + 0.5, "factor scales trailing amplitude");
    assert.ok(Math.abs(large.value("arm", "bend", 1.15) + 80) > 0.1, "3-link chain cascades lag to third coordinate");
    // Ramp attenuates trailing near start (t = 0.05) compared to ramp = 0.
    assert.ok(Math.abs(large.value("arm", "lift", 0.05) - 40) <= Math.abs(small.value("arm", "lift", 0.05) - 40) + 1, "ramp fades onset");
    // After finite lasts (1.4 s), both followers rest at their base values.
    assertNear(large.value("arm", "lift", 1.8), 40, "lift returns after finite lasts", 0.2);
    assertNear(large.value("arm", "bend", 1.8), -80, "bend returns after finite lasts", 0.2);
  });
});
