import type { IAutoMovieResolvedRig, IAutoMovieRigLooseCord, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsLooseFollowing } from "../../services/AutoMoviePhysicsLooseFollowing";

type IProps = AutoMoviePhysicsLooseFollowing.IProps;

describe("Closed-form cubic followLoose and stationary span skipping", (): void => {
  const zero = { x: 0, y: 0, z: 0 };

  function curve(kind: IAutoMovieStagedCurve["kind"], rows: readonly (readonly number[])[]): IAutoMovieStagedCurve {
    return {
      kind,
      width: rows.length as 1 | 3 | 4,
      times: Float64Array.of(0, 10),
      coefficients: Float64Array.from(rows.flatMap((row) => [0, 1, 2, 3].map((k) => row[k] ?? 0))),
    };
  }

  function makeProps(
    place: readonly (readonly number[])[],
    more: Partial<IAutoMovieRigLooseCord> = {},
    gravity = { x: 0, y: -9.81, z: 0 },
  ): IProps {
    const cord: IAutoMovieRigLooseCord = {
      type: "cord",
      id: "cord",
      closed: false,
      radius: 0.004,
      density: 0.1,
      stretch: null,
      bend: 0,
      twist: 0,
      material: "hemp",
      rest: Float64Array.from([0, 1, 2, 3, 4].flatMap((k) => [0, -k / 4, 0])),
      fixed: [{ link: "root", points: Uint32Array.of(0) }],
      ...more,
    };
    const rig: IAutoMovieResolvedRig = {
      rig: {
        type: "rig",
        id: "one",
        links: [{ id: "root", mass: null, solids: [] }],
        materials: [{ id: "hemp" }],
        loose: [cord],
      },
      digest: "one",
      links: [{ id: "root", parent: -1, last: 0, joint: -1, first: -1, count: 0 }],
      coordinates: [],
      sites: [],
      shares: [],
      couplings: [],
      ends: [],
      carriers: [],
      symmetries: [],
      mass: null,
    };
    return {
      bodies: [
        {
          body: 0,
          rig,
          loose: [0],
          pieces: {
            body: 0,
            interval: { start: 0, end: 10 },
            holder: -1,
            place: curve("place", place),
            attitude: curve("attitude", [[0], [0], [0], [1]]),
            coordinates: [],
            still: new Float64Array(0),
          },
        },
      ],
      led: [],
      contacts: [],
      laws: [],
      changes: [],
      gravity,
      tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
      interval: { start: 0, end: 5 },
      start: "settled",
    };
  }

  test("skips a stationary 5-second span in one step without 60 Hz polling", (): void => {
    const result = AutoMoviePhysicsLooseFollowing.follow(makeProps([[0], [0], [0]]));
    assert.ok(result.success);
    // O(1) stationary skip spans [0, 5] in a single 5-second step instead of 1/60s frames.
    assert.ok(result.value.step >= 4.9, `expected single 5 s stationary jump, got step=${result.value.step}`);
    const tip = result.value.end[0]!.places.slice(-3);
    assert.ok(Math.abs(tip[0]!) < 1e-9 && Math.abs(tip[1]! + 1) < 1e-9 && Math.abs(tip[2]!) < 1e-9);
  });

  test("matches exact closed-form cubic-input critically-damped steady lag", (): void => {
    // u(t) = (j0 / 6) * t^3 with stated lag = 0.5 s (rate = 4 rad/s at tip), zero gravity.
    // Steady lag x(t) - u(t) = -(a(t)) / r^2 + 2 * j0 / r^3 = -(j0 * t) / r^2 + 2 * j0 / r^3.
    const j0: number = 0.24;
    const lag: number = 0.5;
    const rate: number = 2 / lag;
    const result = AutoMoviePhysicsLooseFollowing.follow(
      makeProps([[0, 0, 0, j0 / 6], [0], [0]], { lag }, zero),
    );
    assert.ok(result.success);
    const tipX: number = result.value.end[0]!.places[12]!;
    const u5: number = (j0 / 6) * 125;
    const expectedOffset: number = -(j0 * 5) / (rate * rate) + (2 * j0) / (rate * rate * rate);
    // KeepWays projects onto arc length, slightly shortening x when |offset| is small compared to 1 m.
    assert.ok(
      Math.abs((tipX - u5) - expectedOffset) < 0.015,
      `cubic lag offset ${tipX - u5} vs ${expectedOffset}`,
    );
  });

  // Halving the steps, with each step reading its own seconds, takes 142, 194 and 476 readings.
  test.each([[1e-2, 120], [1e-3, 150], [1e-4, 400]] as const)("a cord on a turning hand is followed to %d m with at most %d readings of the hand", (distance, most): void => {
    const follow = (tolerance: number) => {
      let reads: number = 0;
      const props = makeProps([[0, 0, 0.6, -0.2], [0, 0.3, -0.1], [0, 0, 0.2]], { lag: 0.4 });
      const place = curve("place", [[0, 0, 0.6, -0.2], [0, 0.3, -0.1], [0, 0, 0.2]]);
      const { coefficients } = place;
      const counted: IAutoMovieStagedCurve = Object.defineProperty({ ...place }, "coefficients", { get: () => { ++reads; return coefficients; } });
      const [body] = props.bodies;
      const result = AutoMoviePhysicsLooseFollowing.follow({
        ...props,
        interval: { start: 0, end: 2 },
        tolerance: { distance: tolerance, angle: 0.1, time: 0.0001 },
        bodies: [{ ...body!, pieces: { ...body!.pieces!, interval: { start: 0, end: 2 }, place: counted, attitude: curve("attitude", [[0, 0.3], [0], [0, 0.9, -0.3], [1]]) } }],
      });
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      return { reads, places: result.value.end[0]!.places };
    };
    const [found, exact] = [follow(distance), follow(1e-6)];
    const off: number = Math.max(...found.places.map((value, k) => Math.abs(value - exact.places[k]!)));
    assert.ok(off <= distance, `${off} m off`);
    assert.ok(found.reads <= most, `${found.reads} readings`);
  });

  test("does not skip a multi-piece curve whose endpoints and thirds return to zero", (): void => {
    // Piece 0 ([0, 1]): moves from 0 to 1 and back; Piece 1 ([1, 2]): stays at 0.
    // Even if sampled coarsely at [0, 2], piece knots split at t = 1 and isQuiet returns false.
    const multiPlace: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(
        // piece 0: x(t) = 4 t (1 - t) = 4t - 4t^2, y = 0, z = 0
        0, 4, -4, 0,  0, 0, 0, 0,  0, 0, 0, 0,
        // piece 1: x = 0, y = 0, z = 0
        0, 0, 0, 0,   0, 0, 0, 0,  0, 0, 0, 0,
      ),
    };
    const props = makeProps([[0], [0], [0]]);
    const custom: IProps = {
      ...props,
      interval: { start: 0, end: 2 },
      bodies: [
        {
          ...props.bodies[0]!,
          pieces: {
            ...props.bodies[0]!.pieces,
            interval: { start: 0, end: 2 },
            place: multiPlace,
          },
        },
      ],
    };
    const result = AutoMoviePhysicsLooseFollowing.follow(custom);
    assert.ok(result.success);
    assert.ok(result.value.step < 1.5, `must not skip active multi-piece span in one 2 s jump, got step=${result.value.step}`);
  });
});
