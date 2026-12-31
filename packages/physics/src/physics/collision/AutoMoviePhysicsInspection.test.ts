import type { IAutoMovieRigSolid, IAutoMovieVector3, IAutoMovieSweptCollision } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsInspection } from "./AutoMoviePhysicsInspection";

const zero = { x: 0, y: 0, z: 0 };

test("physical inspection leaves placed continuity to the compiler", () => {
  assert.equal("continuity" in AutoMoviePhysicsInspection, false);
});

test("the tightest whole-part allowance is half open and unordered", () => {
  const row = { first: "b", second: "a", startSeconds: 1, endSeconds: 2, maxPenetration: 0.2 };
  const rows = [row, { ...row, first: "a", second: "b", maxPenetration: 0.1 },
    { ...row, firstJoints: ["hand"], maxPenetration: 0 }];
  assert.equal(AutoMoviePhysicsInspection.allowances(rows, 1).get("a")?.get("b"), 0.1);
  assert.equal(AutoMoviePhysicsInspection.allowances(rows, 2).size, 0);
  assert.equal(AutoMoviePhysicsInspection.classify("proxy", 0.1, 0, 0.2), "proxy");
  assert.equal(AutoMoviePhysicsInspection.classify("displayed", 0.1, 0, 0.2), "permitted");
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
  ): IAutoMovieSweptCollision.IBody => ({
    solids: [solid], place: { position, rotation: still }, shift, turn: { x: 0, y: 0, z: angle }, basis: "displayed",
  });
  const request = { startSeconds: 4, endSeconds: 6, maxPenetration: 0, tolerance: 0.001, maxIntervals: 1000 };

  test("a slider, a wheel and a knee that touch only between the two ends are found by one record", () => {
    const pairs: readonly (readonly [string, IAutoMovieSweptCollision.IBody, IAutoMovieSweptCollision.IBody])[] = [
      ["slider", body(sphere(0.25), at(-1), at(2)), body(sphere(0.25), zero)],
      // The knob of the wheel passes the stop at each half of its one turn.
      ["wheel", body(sphere(0.1, at(1)), zero, zero, 2 * Math.PI), body(sphere(0.1), at(-1))],
      ["knee", body(bar(0.2, 0.25), zero, zero, Math.PI / 2), body(sphere(0.05), at(0.3, 0.3))],
    ];
    for (const [name, first, second] of pairs) {
      const result = AutoMoviePhysicsInspection.sweep({ ...request, first, second });
      assert.ok(result.success && result.value.type === "confirmed", name);
      const { seconds, startSeconds, endSeconds, separation, compared } = result.value;
      assert.ok(startSeconds >= 4 && startSeconds <= seconds && seconds <= endSeconds && endSeconds <= 6, name);
      assert.ok(separation < 0 && compared <= 1000, name);
      assert.equal(AutoMoviePhysicsInspection.sweep({ ...request, first, second: { ...second, shift: { ...zero, z: 9 }, place: { ...second.place, position: at(0, 9) } } }).value.type, "clear", name);
    }
  });

  test("a depth passes within the allowance and is told beyond it", () => {
    // They are 0.1 deep in each other all the time.
    const [first, second] = [body(sphere(0.25), zero, at(3)), body(sphere(0.25), at(0.4), at(3))];
    assert.equal(AutoMoviePhysicsInspection.sweep({ ...request, first, second }).value.type, "confirmed");
    assert.equal(AutoMoviePhysicsInspection.sweep({ ...request, first, second, maxPenetration: 0.11 }).value.type, "clear");
  });

  test("a proxy is named, and what cannot be told is deferred with its reason", () => {
    const [first, second] = [body(sphere(0.25), at(-1), at(2)), body(sphere(0.25), zero)];
    assert.equal(AutoMoviePhysicsInspection.sweep({ ...request, first: { ...first, basis: "proxy" }, second }).value.type, "proxy");
    const reasonOf = (changed: Partial<IAutoMovieSweptCollision.IProps>): string | null => {
      const { value } = AutoMoviePhysicsInspection.sweep({ ...request, first, second, ...changed });
      return value.type === "deferred" ? value.reason : null;
    };
    assert.equal(reasonOf({ maxIntervals: 0 }), "budget");
    assert.equal(reasonOf({ maxIntervals: 1 }), "budget");
    assert.equal(reasonOf({ first: null }), "unsupported-motion");
    assert.equal(reasonOf({ first: { ...first, solids: [] } }), "unsupported-motion");
  });

  test("preserves all typed input causes on deferred sweeps while keeping confirmed overlap, proxy witness and clean sweep intact", () => {
    // 1. Two negative-size solids produce separate located errors on both bodies instead of collapsing into one generic deferral.
    const badFirst = body({ ...sphere(-0.1), id: "badA" }, at(-1), at(2));
    const badSecond = body({ ...sphere(-0.2), id: "badB" }, zero);
    const twoBad = AutoMoviePhysicsInspection.sweep({ ...request, first: badFirst, second: badSecond });
    assert.equal(twoBad.success, false);
    assert.deepEqual(twoBad.value, { type: "deferred", reason: "unsupported-motion", compared: 0 });
    assert.equal(twoBad.errors.length, 2, `expected 2 separate input errors, got ${JSON.stringify(twoBad.errors)}`);
    assert.deepEqual(twoBad.errors.map(({ path, kind }) => [path, kind]), [
      ["first.solids.0", "unsupported-motion"],
      ["second.solids.0", "unsupported-motion"],
    ]);
    assert.match(twoBad.errors[0]!.reason, /badA.*-0\.1/);
    assert.match(twoBad.errors[1]!.reason, /badB.*-0\.2/);

    // 2. One unsupported solid pair (open mesh vs box) defers with its specific unsupported-motion reason.
    const openMesh: IAutoMovieRigSolid = {
      kind: "mesh",
      id: "openShell",
      material: "stone",
      closed: false,
      transform: { position: zero, rotation: still },
      positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
      indices: Uint32Array.of(0, 1, 2),
    };
    const boxSolid: IAutoMovieRigSolid = {
      kind: "box",
      id: "cube",
      material: "stone",
      halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
      transform: { position: zero, rotation: still },
    };
    const unsupported = AutoMoviePhysicsInspection.sweep({
      ...request,
      first: body(openMesh, zero),
      second: body(boxSolid, at(0.5)),
    });
    assert.equal(unsupported.success, false);
    assert.equal(unsupported.value.type, "deferred");
    assert.equal(unsupported.value.reason, "unsupported-motion");
    assert.equal(unsupported.errors.length, 1);
    assert.match(unsupported.errors[0]!.reason, /openShell/);

    // 3. Clean sweep and penetration (both displayed and proxy) remain valid query answers.
    const clean = AutoMoviePhysicsInspection.sweep({ ...request, first: body(sphere(0.1), at(-2)), second: body(sphere(0.1), at(2)) });
    assert.ok(clean.success && clean.value.type === "clear" && clean.value.basis === "displayed");

    const penDisplayed = AutoMoviePhysicsInspection.sweep({ ...request, first: body(sphere(0.25), zero), second: body(sphere(0.25), at(0.3)) });
    assert.ok(penDisplayed.success && penDisplayed.value.type === "confirmed" && penDisplayed.value.separation < 0);

    const penProxy = AutoMoviePhysicsInspection.sweep({
      ...request,
      first: { ...body(sphere(0.25), zero), basis: "proxy" },
      second: body(sphere(0.25), at(0.3)),
    });
    assert.ok(penProxy.success && penProxy.value.type === "proxy" && penProxy.value.separation < 0);
  });
});
