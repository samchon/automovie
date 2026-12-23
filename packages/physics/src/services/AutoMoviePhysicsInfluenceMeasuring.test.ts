import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsInfluenceMeasuring } from "./AutoMoviePhysicsInfluenceMeasuring";
import type { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

describe("Forces along a known movement", (): void => {
  const still = { x: 0, y: 0, z: 0, w: 1 }, zero = { x: 0, y: 0, z: 0 };
  const interval = { start: 0, end: 2 };
  const curve = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[], rates: readonly number[] = []): IAutoMovieStagedCurve => ({
    kind, width: values.length as 1 | 3 | 4, times: Float64Array.of(0, 2), coefficients: Float64Array.from(values.flatMap((value, index) => [value, rates[index] ?? 0, 0, 0])),
  });
  const attitude = curve("attitude", [0, 0, 0, 1]);
  const world: AutoMoviePhysicsInfluencePreparing.IFrame = { type: "moves", move: { place: curve("place", [0, 0, 0]), attitude } };
  const end: AutoMoviePhysicsInfluencePreparing.IFrame = { type: "link", body: 0, link: 0, at: { position: { x: 0.5, y: 0, z: 0 }, rotation: still } };
  const base = { statement: 7, during: interval, size: null };
  const measure = (law: AutoMoviePhysicsInfluencePreparing.ILaw, speed: number): AutoMoviePhysicsInfluenceMeasuring.IMeasured => {
    const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
      bodies: [{ body: 0, links: [{ mass: 4, centre: zero, solids: [], flow: null, moves: null }] }],
      roots: [{ place: curve("place", [0, 0, 0], [speed, 0, 0]), attitude }],
      laws: [law], gravity: { x: 0, y: -9.81, z: 0 }, interval, tolerance: 0.001,
    });
    assert.ok(measured.success);
    return measured.value;
  };

  test("a force at the end of a lever turns it", (): void => {
    const { applied: [first] } = measure({ ...base, type: "force", at: end, in: world, force: { x: 0, y: 10, z: 0 }, moment: null }, 0);
    assert.ok(first);
    assert.equal(first.statement, 7);
    assert.ok(Math.abs((first.force.coefficients[4] ?? 0) - 10) < 1e-9);
    assert.ok(Math.abs((first.moment.coefficients[8] ?? 0) - 5) < 1e-9);
  });

  test("a tie parts when it is pulled too hard", (): void => {
    // Its end leaves with 1 metre per second, so at 1.5 seconds it is 1 metre too long.
    const { parted } = measure({
      ...base, type: "tie", a: world, over: [], b: end, length: curve("scalar", [1]), stretch: 100, damping: 0, breaks: 100,
    }, 1);
    assert.equal(parted.length, 1);
    assert.ok(Math.abs((parted[0]?.second ?? 0) - 1.5) < 1e-3);
  });

  test("a push stands at its second and in no curve", (): void => {
    const { applied, pushes } = measure({ ...base, during: { start: 0.5, end: 0.5 }, type: "impulse", at: end, in: world, impulse: { x: 3, y: 0, z: 0 }, moment: null }, 0);
    assert.equal(applied.length, 0);
    assert.equal(pushes[0]?.second, 0.5);
    assert.equal(pushes[0]?.push.impulse.x, 3);
  });
});
