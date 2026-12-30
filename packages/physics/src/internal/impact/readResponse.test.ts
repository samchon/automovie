import type { IAutoMovieRigMaterial } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";

const WOOD: IAutoMovieRigMaterial = { id: "wood", friction: 0.4, restitution: 0.5, compliance: 1e-6, maximumCompression: 0.001 };
const STEEL: IAutoMovieRigMaterial = { id: "steel", friction: 0.6, restitution: 0.7, compliance: 0 };

/** The answer of a pair with the kinds of what is told beside it. */
function respond(pair: AutoMoviePhysicsImpact.IPair): { readonly value: AutoMoviePhysicsImpact.IResponse; readonly kinds: readonly string[] } {
  const { value, ...answer } = AutoMoviePhysicsImpact.respond(pair);
  return { value, kinds: [...(answer.success ? [] : answer.errors), ...(answer.warnings ?? [])].map(({ kind }) => kind) };
}

describe("The answer of a pair", (): void => {
  test("matches a fresh material after changing and restoring a pair rule", () => {
    const rule = { with: "steel", restitution: 0.4 };
    const pair = { a: { ...WOOD, pairs: [rule] }, b: STEEL };
    const first = AutoMoviePhysicsImpact.respond(pair);
    for (const restitution of [0.25, 0, 0.4]) {
      rule.restitution = restitution;
      const actual = AutoMoviePhysicsImpact.respond(pair);
      assert.deepEqual(actual, AutoMoviePhysicsImpact.respond({
        a: { ...WOOD, pairs: [{ with: "steel", restitution }] }, b: { ...STEEL },
      }));
      assert.equal(actual.value.restitution, restitution);
      if (restitution === 0.4) assert.deepEqual(actual, first);
    }
  });

  test("a stated rebound needs no solver table from the measured layer", () => {
    let reads = 0;
    const pressed = {
      area: 1, greatest: 1, keeps: 0.5,
      rows: [{ get force() { ++reads; return 1; }, depth: 1 }],
    };
    const { value } = respond({ a: { ...WOOD, pressed }, b: STEEL, rebound: 0.8 });
    assert.equal(value.restitution, 0.8);
    assert.equal(value.pressed, pressed);
    assert.equal(reads, 0);
  });

  test("two materials give their mean, and both give way", (): void => {
    const { value, kinds } = respond({ a: WOOD, b: STEEL });
    assert.deepEqual([value.friction, value.stated, value.compliance, kinds], [0.5, false, 1e-6, []]);
    assert.ok(Math.abs(value.restitution - 0.6) < 1e-12);
  });

  test("what one says of the other counts before the mean", (): void => {
    const { value, kinds } = respond({ a: { ...WOOD, pairs: [{ with: "steel", friction: 0.2, restitution: 0.1 }] }, b: STEEL });
    assert.deepEqual([value.friction, value.restitution, kinds], [0.2, 0.1, []]);
  });

  test("the author comes before both, and only a stated rebound is reached exactly", (): void => {
    const rebound = respond({ a: WOOD, b: STEEL, rebound: 0.9 }).value;
    assert.deepEqual([rebound.restitution, rebound.stated, rebound.friction], [0.9, true, 0.5]);
    const friction = respond({ a: WOOD, b: STEEL, friction: 0 }).value;
    assert.deepEqual([friction.friction, friction.stated], [0, false]);
  });

  test("a number that nobody tells is assumed and named", (): void => {
    const { value, kinds } = respond({ a: null, b: null });
    assert.deepEqual([value.friction > 0, value.restitution, kinds], [true, 0, ["missing", "missing"]]);
    assert.deepEqual(respond({ a: null, b: null, friction: 0.3, rebound: 0 }).kinds, []);
  });

  test("two that contradict each other are named", (): void => {
    const { value, kinds } = respond({ a: { ...WOOD, pairs: [{ with: "steel", restitution: 0.1 }] }, b: { ...STEEL, pairs: [{ with: "wood", restitution: 0.3 }] } });
    assert.deepEqual([value.restitution, kinds], [0.1, ["conflict"]]);
  });

  test("two layered press materials return pressed null with a warning", (): void => {
    const layered: IAutoMovieRigMaterial = {
      ...WOOD,
      pressed: { area: 0.01, rows: [{ force: 100, depth: 0.01 }], greatest: 0.05 },
    };
    const res = AutoMoviePhysicsImpact.respond({ a: layered, b: { ...layered, id: "sand" } });
    assert.equal(res.success, true);
    assert.equal(res.value.pressed, null);
    assert.ok(res.warnings?.some(({ kind }) => kind === "missing"));
  });

  test("compliant contact with restitution below 1/32 reports the linear-dashpot floor warning", (): void => {
    const soft: IAutoMovieRigMaterial = { ...WOOD, restitution: 0 };
    const res = AutoMoviePhysicsImpact.respond({ a: soft, b: { ...STEEL, restitution: 0 } });
    assert.equal(res.success, true);
    assert.equal(res.value.restitution, 0);
    assert.ok(res.warnings?.some(({ kind, reason }) => kind === "missing" && reason.includes("1/32")));
  });
});
