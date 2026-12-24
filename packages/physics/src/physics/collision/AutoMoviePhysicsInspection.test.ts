import type { IAutoMovieRigSolid, IAutoMovieVector3, IAutoMovieSweptCollision as Sweep } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsInspection as inspection } from "./AutoMoviePhysicsInspection";

const zero = { x: 0, y: 0, z: 0 };

test("a cut excludes a step", () => {
  assert.equal(inspection.continuity({ kind: "step", boundary: "cut", path: "foot" }).value.type, "excluded");
});

test("a holder that is not allowed is told, an allowed one is not, and an unseen one is not judged", () => {
  const holds = (allowed: readonly (string | null)[], holder?: string | null) =>
    inspection.continuity({ kind: "custody", path: "prop", allowed, ...(holder === undefined ? {} : { holder }) });
  const found = (allowed: readonly (string | null)[], holder: string | null): number => {
    const { value } = holds(allowed, holder);
    assert.ok(value.type === "checked");
    return value.violations.length;
  };
  assert.equal(found([null], "a"), 1);
  assert.equal(found(["a"], null), 1);
  assert.equal(found(["a", null], "a"), 0);
  assert.equal(found(["a", null], null), 0);
  assert.equal(holds(["a"]).value.type, "unsupported");
});

test("the tightest whole-part allowance is half open and unordered", () => {
  const row = { first: "b", second: "a", startSeconds: 1, endSeconds: 2, maxPenetration: 0.2 };
  const rows = [row, { ...row, first: "a", second: "b", maxPenetration: 0.1 },
    { ...row, firstJoints: ["hand"], maxPenetration: 0 }];
  assert.equal(inspection.allowances(rows, 1).get("a")?.get("b"), 0.1);
  assert.equal(inspection.allowances(rows, 2).size, 0);
  assert.equal(inspection.classify("proxy", 0.1, 0, 0.2), "proxy");
  assert.equal(inspection.classify("displayed", 0.1, 0, 0.2), "permitted");
});

describe("The sweep of two bodies", () => {
  const still = { x: 0, y: 0, z: 0, w: 1 };
  const at = (x: number, y: number = 0): IAutoMovieVector3 => ({ x, y, z: 0 });
  const sphere = (radius: number, place: IAutoMovieVector3 = zero): IAutoMovieRigSolid =>
    ({ kind: "sphere", id: "ball", material: "stone", radius, transform: { position: place, rotation: still } });
  /** A bar along the x axis whose middle stands at `x` of its body. */
  const bar = (half: number, x: number): IAutoMovieRigSolid => ({
    kind: "capsule", id: "bar", material: "stone", radius: 0.05, halfLength: half,
    transform: { position: at(x), rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 } },
  });
  const body = (
    solid: IAutoMovieRigSolid, position: IAutoMovieVector3,
    shift: IAutoMovieVector3 = zero, angle: number = 0,
  ): Sweep.IBody => ({
    solids: [solid], place: { position, rotation: still }, shift, turn: { x: 0, y: 0, z: angle }, basis: "displayed",
  });
  const request = { startSeconds: 4, endSeconds: 6, maxPenetration: 0, tolerance: 0.001, maxIntervals: 1000 };

  test("a slider, a wheel and a knee that touch only between the two ends are found by one record", () => {
    const pairs: readonly (readonly [string, Sweep.IBody, Sweep.IBody])[] = [
      ["slider", body(sphere(0.25), at(-1), at(2)), body(sphere(0.25), zero)],
      // The knob of the wheel passes the stop at each half of its one turn.
      ["wheel", body(sphere(0.1, at(1)), zero, zero, 2 * Math.PI), body(sphere(0.1), at(-1))],
      ["knee", body(bar(0.2, 0.25), zero, zero, Math.PI / 2), body(sphere(0.05), at(0.3, 0.3))],
    ];
    for (const [name, first, second] of pairs) {
      const result = inspection.sweep({ ...request, first, second });
      assert.ok(result.success && result.value.type === "confirmed", name);
      const { seconds, startSeconds, endSeconds, separation, compared } = result.value;
      assert.ok(startSeconds >= 4 && startSeconds <= seconds && seconds <= endSeconds && endSeconds <= 6, name);
      assert.ok(separation < 0 && compared <= 1000, name);
      assert.equal(inspection.sweep({ ...request, first, second: { ...second, shift: { ...zero, z: 9 }, place: { ...second.place, position: at(0, 9) } } }).value.type, "clear", name);
    }
  });

  test("a depth passes within the allowance and is told beyond it", () => {
    // They are 0.1 deep in each other all the time.
    const [first, second] = [body(sphere(0.25), zero, at(3)), body(sphere(0.25), at(0.4), at(3))];
    assert.equal(inspection.sweep({ ...request, first, second }).value.type, "confirmed");
    assert.equal(inspection.sweep({ ...request, first, second, maxPenetration: 0.11 }).value.type, "clear");
  });

  test("a proxy is named, and what cannot be told is deferred with its reason", () => {
    const [first, second] = [body(sphere(0.25), at(-1), at(2)), body(sphere(0.25), zero)];
    assert.equal(inspection.sweep({ ...request, first: { ...first, basis: "proxy" }, second }).value.type, "proxy");
    const reasonOf = (changed: Partial<Sweep.IProps>): string | null => {
      const { value } = inspection.sweep({ ...request, first, second, ...changed });
      return value.type === "deferred" ? value.reason : null;
    };
    assert.equal(reasonOf({ maxIntervals: 0 }), "budget");
    assert.equal(reasonOf({ maxIntervals: 1 }), "budget");
    assert.equal(reasonOf({ first: null }), "unsupported-motion");
    assert.equal(reasonOf({ first: { ...first, solids: [] } }), "unsupported-motion");
    assert.equal(reasonOf({ first: { ...first, shift: at(NaN) } }), "unsupported-motion");
  });
});
