import type { IAutoMovieCoordinateReference, IAutoMovieStagingGroup, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertJoined } from "../../../internal/test/staging/assertJoined";
import { assertMovingCut } from "../../../internal/test/staging/assertMovingCut";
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
  test.each([0.45, 0.5])("a moving leader carries on when the trail is cut, bar length %s", (length) => {
    const played = playActs({
      seconds: 2, gravity: 0, bodies: [placeReacher({ id: "arm", length, at: ORIGIN })],
      statements: [
        { type: "instant", id: "cut", at: { type: "second", second: 0.6 } },
        AutoMovieMotionPosture.play({
          id: "raises", from: STAGE_START, body: "arm", pace: { type: "eased" },
          keys: [{ when: 0, values: [{ of: "lift", value: 40 }] }, { when: 1, values: [{ of: "lift", value: 80 }] }],
        }),
        AutoMovieMotionTrail.trail({
          id: "follows", from: STAGE_START, until: { type: "instant", id: "cut" },
          chain: [{ body: "arm", of: "lift" }, { body: "arm", of: "bend" }],
          delay: 0.2, factor: 0.5, ramp: 0.1, lasts: 1.5,
        }),
      ],
    });
    assertMovingCut(played, "arm", "tip", 0.6);
    const lag = played.value("arm", "lift", 0.2) - played.value("arm", "lift", 0.4);
    assertNear(played.value("arm", "bend", 0.4), -80 + 0.5 * lag, "lag before cut", 0.01);
    assertNear(played.value("arm", "bend", 0.8), -80, "lag ends at the cut", 0.01);
    assertNear(played.value("arm", "lift", 1), 80, "leader finishes");
    assertNear(played.second("follows/end"), 1.5, "original clock");
  });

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

  test.each([2, null])("chained type: lag compiles and trails a moving leader coordinate at runtime without missed statements, lasts %s", (lasts): void => {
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
          lasts,
        }),
      ],
    });
    const missed = played.report.statements.filter(({ answers }) => answers.some(({ outcome }) => outcome.type !== "met"));
    assert.deepEqual(missed, []);
    assertJoined(played, "arm", [null, "tip"], lasts === null ? ["trails/begin"] : ["trails/begin", "trails/end"]);
    assert.equal(played.motion.instants.some(({ statement }) => statement.path.join("/") === "trails/end"), lasts !== null);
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
    const full = run(0.8, 0);
    const faded = run(0.3, 0.2);
    for (const [plain, ramped, factor] of [[small, faded, 0.3], [full, large, 0.8]] as const) {
      for (const played of [plain, ramped]) {
        assertJoined(played, "arm", [null, "tip"], ["chain/begin", "chain/end"]);
        // At half the ramp the follower takes half the lag. The leader was at rest before the start.
        for (const time of [0.1, 0.3, 0.6, 1.15]) {
          const past = played.value("arm", "turn", Math.max(0, time - 0.15));
          const lag = past - played.value("arm", "turn", time);
          const scale = played === ramped && time === 0.1 ? 0.5 : 1;
          assertNear(played.value("arm", "lift", time), 40 + scale * factor * lag, `lift at ${time}, factor ${factor}, scale ${scale}`, 0.01);
        }
        const lag = played.value("arm", "lift", 0.9) - played.value("arm", "lift", 1.15);
        assertNear(played.value("arm", "bend", 1.15), -80 + factor * 0.5 * lag, "third link uses the second link's history", 0.01);
      }
    }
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
