import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { LEVEL } from "../../../internal/statement/LEVEL";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { assertCutDeclaration } from "../../../internal/test/staging/assertCutDeclaration";
import { assertNear } from "../../../internal/test/staging/assertNear";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { keyedWalk } from "../../../internal/test/staging/keyedWalk";
import { playActs } from "../../../internal/test/staging/playActs";
import { secondsOf } from "../../../internal/test/staging/secondsOf";
import { AutoMovieMotionWalk } from "./AutoMovieMotionWalk";

test("flat walk keeps joint aliases and independent rise and descent times", () => {
  const place = { position: { x: 0, y: 0, z: 0 }, rotation: LEVEL };
  const act = AutoMovieMotionWalk.flat({
    id: "lift", from: STAGE_START,
    body: { id: "robot", names: { rightLowerLeg: "hinge" } },
    steps: [{ side: "right", off: place, mid: place, land: place, seconds: { off: 0.125, mid: 0.25, land: 0.5 } }],
    settle: { seconds: 0.125, place },
  });
  const at = secondsOf(act);
  assert.equal(at("mid1"), 0.375);
  assert.equal(at("land1"), 0.875);
  assert.equal(at("end"), 1);
  const base = findStatement(act, "way/poses", "base");
  assert.equal(base.body, "robot");
  assert.deepEqual(base.keys.map(({ values }) => values.find(({ of }) => of === "hinge")?.value), [0, 0, 60, 0, 0]);
});

test("flat walk reuses both swings from either lead foot and closes on the authored clock", () => {
  for (const [first, other, half, origin] of [
    ["left", "right", 0.25, 0],
    ["right", "left", 0.375, 2],
  ] as const) {
    const reference = keyedWalk(2 * half, origin);
    // Each straight leg reaches 0.84 m from hip to ankle. The split lowers the hips.
    const reach = 0.84 * AutoMovieGeometryMath.sin(Math.PI / 12);
    const lowered = 0.84 * (AutoMovieGeometryMath.cos(Math.PI / 12) - 1);
    const root = (n: number, y = 0) => ({ position: { x: 0, y, z: n * reach }, rotation: LEVEL });
    const seconds = { off: 0.125, mid: half, land: half };
    const step = (side: typeof first, n: number): AutoMovieMotionWalk.IFlat.IStep => ({
      side, seconds, off: root(n - 1, lowered), mid: root(n), land: root(n + 1, lowered),
    });
    const props: AutoMovieMotionWalk.IFlat = {
      id: "walk", from: STAGE_START, body: "walker",
      steps: [
        { side: first, seconds: { ...seconds, off: 0.25 }, off: root(0), mid: root(0), land: root(1, lowered) },
        step(other, 2), step(first, 4), step(other, 6), step(first, 8),
        { side: other, seconds, off: root(9, lowered), mid: root(10), land: root(10) },
      ],
      settle: { seconds: 0.25, place: root(10) },
    };
    const act = assertCutDeclaration(AutoMovieMotionWalk.flat, props);
    const base = findStatement(act, "way/poses", "base");
    const expected = findStatement(reference.statements[0]!, "way/poses", "base");
    assert.equal(base.keys.length, expected.keys.length);
    if (first === "left") assert.deepEqual(base.keys, expected.keys);
    const played = playActs({ bodies: reference.bodies, statements: [act] });
    const at = (name: string) => played.second("walk/" + name);
    assertNear(at("off1"), 0.25, "launch", 1e-9);
    assertNear(at("end"), origin === 0 ? 4.125 : 5.625, "finish", 1e-9);
    for (const [n, moving, supporting] of [
      [1, first, other], [2, other, first], [3, first, other],
      [4, other, first], [5, first, other], [6, other, first],
    ] as const) {
      const mid = at("mid" + n);
      assertNear(mid - at("off" + n), half, "rise", 1e-9);
      assertNear(at("land" + n) - mid, half, "descent", 1e-9);
      for (const side of ["left", "right"] as const) {
        assertNear(played.value("walker", moving + "LowerLeg", mid, "flexion", side), 60, "swing knee", 1e-9);
        assertNear(played.value("walker", supporting + "LowerLeg", mid, "flexion", side), 0, "stance knee", 1e-9);
        const sole = played.frame("walker", supporting + "Sole", mid, side).position;
        assertNear(sole.y, 0, "support height");
        assertNear(sole.z, origin + (n - 1) * 2 * reach + 0.03, "support position");
        const land = at("land" + n);
        assertNear(played.value("walker", moving + "UpperLeg", land, "flexion", side), n === 6 ? 0 : 15, "landing", 1e-9);
      }
    }
    for (const foot of [first, other]) {
      const sole = played.frame("walker", foot + "Sole", at("settled")).position;
      assertNear(sole.z, origin + 10 * reach + 0.03, "closed stance");
      assertNear(sole.y, 0, "settled height");
    }
  }
});

test("plays a keyed flat walk through two strides, a closing step and rest", () => {
  for (const [swing, origin, finish] of [[0.5, 0, 4.125], [0.75, 2, 5.625]] as const) {
    const input = keyedWalk(swing, origin);
    const base = findStatement(input.statements[0]!, "way/poses", "base");
    assert.equal(base.keys.length, 20);
    assert.equal(base.root?.keys.length, 20);
    const played = playActs(input);
    const moment = (id: string): number => played.second("walk/" + id);
    assertNear(moment("end"), finish, "end", 1e-9);
    assertNear(moment("settled") - moment("land6"), 0.25, "settling", 1e-9);
    // Two straight 0.42 m links on each side of a 30-degree split.
    const stride = 1.68 * AutoMovieGeometryMath.sin(Math.PI / 12);
    for (const second of [moment("end"), moment("begin")]) {
      const z = second === moment("end") ? origin + 5 * stride : origin;
      assertNear(played.frame("walker", null, second).position.z, z, "standing root");
      for (const side of ["left", "right"]) {
        const sole = played.frame("walker", side + "Sole", second).position;
        assertNear(sole.y, 0, "sole on floor");
        assertNear(sole.z, z + 0.03, "feet together");
      }
    }
    for (const step of [1, 2, 3, 4, 5, 6]) {
      const off = moment("off" + step);
      const mid = moment("mid" + step);
      const land = moment("land" + step);
      const last = step === 1 ? moment("begin") : moment("land" + (step - 1));
      assertNear(off - last, step === 1 ? 0.25 : 0.125, "double stance", 1e-9);
      assertNear(mid - off, swing / 2, "lift", 1e-9);
      assertNear(land - mid, swing / 2, "lower", 1e-9);
      const [moving, still] = step % 2 ? ["left", "right"] as const : ["right", "left"] as const;
      assertNear(played.value("walker", moving + "LowerLeg", mid, "flexion"), 60, "knee", 1e-9);
      assert.ok(played.frame("walker", moving + "Sole", mid).position.y > 0.1);
      for (const time of [off, mid, land]) {
        const sole = played.frame("walker", still + "Sole", time).position;
        assertNear(sole.y, 0, "support height at key");
        assertNear(sole.z, origin + (step - 1) * stride + 0.03, "support place at key");
      }
    }
    // The second right swing starts after the first complete right-left pair.
    const seam = moment("land3");
    const sample = (side: "left" | "right") => {
      const body = played.reader.read({ second: seam, side, rates: true }).bodies[0]!;
      assert.ok(body.type === "present" && body.velocities && body.rates);
      return [body.frames, body.velocities, body.values, body.rates] as const;
    };
    const left = sample("left");
    const right = sample("right");
    for (const [i, values] of left.entries()) {
      assert.equal(values.length, right[i]!.length);
      values.forEach((value, j) => assertNear(value, right[i]!.length ? right[i]![j]! : value, "stride seam", 1e-9));
    }
  }
});

test("flat travel walk lowers directly to Posture.phase with zero physics or balance declarations", () => {
  const act = AutoMovieMotionWalk.flat({
    id: "walk", from: STAGE_START, body: { id: "a", names: { leftSole: "soleL" } },
    distance: 1.5, steps: 4, duration: 2.2, first: "right", lift: 0.09,
    support: { type: "body", body: "deck", frame: "top" },
  });
  assert.ok(act.phasePose !== undefined);
  assert.equal(act.phasePose.body, "a");
  assert.equal(act.phasePose.duration, 2.2);
  assert.equal(act.phasePose.travel, 1.5);
  assert.deepEqual(act.phasePose.support, { type: "body", body: "deck", frame: "top" });
  assert.equal(act.phasePose.repeat.count, 4);
  assert.equal(act.phasePose.chains?.length, 2);
  assert.deepEqual(act.phasePose.chains?.[0]?.sites, ["soleL"]);
  assert.equal(act.phasePose.settle?.keys[0]?.name, "settled");
});
