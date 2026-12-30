import { AutoMovieGeometryMath as Math3, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBodyParting } from "./AutoMoviePhysicsBodyParting";

describe("A body that comes apart", (): void => {
  function near(found: IAutoMovieVector3, wanted: IAutoMovieVector3): void {
    assert.ok(V.distance(found, wanted) <= 1e-9, `${JSON.stringify(found)} instead of ${JSON.stringify(wanted)}`);
  }
  /** An even bar along x. */
  function bar(mass: number, length: number, x: number): AutoMoviePhysicsBodyParting.IPiece {
    const across: number = (mass * length * length) / 12;
    return { mass, centre: V.create(x), inertia: Float64Array.of(0, across, across, 0, 0, 0), origin: V.create(x) };
  }
  const linear = V.create(1, 2, 3);
  const angular = V.create(0, 0, Math3.degrees(2));
  const { origin: _, ...even } = bar(3, 3, 0);
  const whole: AutoMoviePhysicsBodyParting.IWhole = { ...even, linear, angular };

  test("restores velocities, momenta and ordered findings after editing and undoing a piece", (): void => {
    const pieces = [bar(1, 1, -1), { ...bar(2, 2, 0.5), origin: V.create(1.5) }];
    const request = { whole, pieces };
    const initial = AutoMoviePhysicsBodyParting.part(request);
    assert.ok(initial.success);
    for (const [mass, centreX, badInertia] of [
      [1.5, 0.5, false],
      [2, 0.5, true],
      [2, 0.5, false],
    ] as const) {
      pieces[1] = {
        ...bar(mass, 2, centreX),
        origin: V.create(1.5),
        ...(badInertia ? { inertia: Float64Array.of(0, 0, 1, 0, 0, 0) } : {}),
      };
      const measured = AutoMoviePhysicsBodyParting.part(request);
      const fresh = AutoMoviePhysicsBodyParting.part({
        whole,
        pieces: pieces.map((piece) => ({ ...piece, centre: { ...piece.centre }, origin: { ...piece.origin }, inertia: piece.inertia.slice() })),
      });
      assert.deepEqual(measured, fresh);
      assert.equal(measured.success, !badInertia && mass === 2);
      if (!badInertia && mass === 2) assert.deepEqual(measured, initial);
    }
  });

  test.each([8, 16])("reads %i pieces once and refuses unrepresentable moments", (count) => {
    let reads = 0;
    const pieces = new Proxy(Array.from({ length: count }, () => bar(3 / count, 3, 0)), {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const result = AutoMoviePhysicsBodyParting.part({ whole, pieces });
    assert.ok(result.success);
    assert.equal(reads, count);
    const bad = Float64Array.of(Infinity, Infinity, Infinity, 0, 0, 0);
    const failure = AutoMoviePhysicsBodyParting.part({
      whole: { ...whole, inertia: bad }, pieces,
    });
    assert.ok(!failure.success);
    assert.equal(failure.errors[0]!.kind, "range");
  });

  test("its pieces go on as their places went, and keep both momenta", (): void => {
    const pieces = [bar(1, 1, -1), { ...bar(2, 2, 0.5), origin: V.create(1.5) }];
    const read = AutoMoviePhysicsBodyParting.part({ whole, pieces });
    assert.ok(read.success && !read.warnings);
    const [first, second] = read.value.pieces;
    near(first.linear, V.create(1, 0, 3));
    near(second.linear, V.create(1, 5, 3));
    near(first.angular, angular);
    near(V.add(first.momentum, second.momentum), V.scale(linear, 3));
    // What each has about its own centre, and what its way has about that of the whole.
    const moments = [first, second].map(({ moment, momentum }, k) => V.add(moment, V.cross(pieces[k].centre, momentum)));
    near(V.add(moments[0], moments[1]), V.create(0, 0, (2 * 3 * 9) / 12));
    near(read.value.moment, V.create());
    near(read.value.momentum, V.create());
  });

  test("a difference to the whole is told and is given to no piece", (): void => {
    const [light, aside, slack] = [[bar(1, 1, -1)], [bar(3, 3, 0.5)], [bar(3, 1, 0)]].map((pieces) => AutoMoviePhysicsBodyParting.part({ whole, pieces }));
    for (const read of [light, aside, slack]) {
      assert.ok(!read.success);
      assert.deepEqual([...new Set(read.errors.map(({ kind }) => kind))], ["missed"]);
    }
    assert.equal(light.value.mass, 2);
    near(light.value.pieces[0].linear, V.create(1, 0, 3));
    near(aside.value.pieces[0].linear, V.create(1, 3, 3));
    near(slack.value.moment, V.create(0, 0, 2 * (27 - 3) / 12));
  });

  test("honors caller tolerance, refuses a negative mass or tolerance, and rescales across tilted axes", (): void => {
    // Tight tolerance catches a 0.05% mass deficit that default 1/1000 allows.
    const almost = [bar(1, 1, -1), bar(1.9985, 2, 0.5)];
    const tight = AutoMoviePhysicsBodyParting.part({ whole, pieces: almost, tolerance: 1e-4 });
    assert.equal(tight.success, false);
    assert.ok(tight.errors.some(({ kind }) => kind === "missed"));

    // A piece of negative mass and a negative tolerance are both told.
    const broken = AutoMoviePhysicsBodyParting.part({
      whole,
      pieces: [{ ...bar(1, 1, -1), mass: -1 }],
      tolerance: -0.1,
    });
    assert.equal(broken.success, false);
    assert.ok(broken.errors.filter(({ kind }) => kind === "range").length >= 2);

    // Dimensional rescaling with a tilted rotation axis (1, 1, 1).
    const sL: number = 2.4;
    const sM: number = 1.7;
    const sT: number = 0.8;
    const scaledWhole: AutoMoviePhysicsBodyParting.IWhole = {
      mass: 3 * sM,
      centre: V.create(0, 0, 0),
      inertia: Float64Array.of(0, ((3 * sM) * (3 * sL) ** 2) / 12, ((3 * sM) * (3 * sL) ** 2) / 12, 0, 0, 0),
      linear: V.create(1 * (sL / sT), 2 * (sL / sT), 3 * (sL / sT)),
      angular: V.create(Math3.degrees(1 / sT), Math3.degrees(1 / sT), Math3.degrees(1 / sT)),
    };
    const scaledPieces = [
      bar(1 * sM, 1 * sL, -1 * sL),
      bar(2 * sM, 2 * sL, 0.5 * sL),
    ];
    const scaled = AutoMoviePhysicsBodyParting.part({ whole: scaledWhole, pieces: scaledPieces });
    assert.equal(scaled.success, true);
    near(scaled.value.momentum, V.create());
    near(scaled.value.moment, V.create());

    // Positive nonzero-residual control on tilted axis (1, 1, 1): omitting the right 2 kg piece
    // bar(2, 2, 0.5) from whole bar(3, 3, 0) leaves the omitted piece's exact linear and angular momentum.
    const tiltedWhole: AutoMoviePhysicsBodyParting.IWhole = {
      mass: 3,
      centre: V.create(0, 0, 0),
      inertia: Float64Array.of(0, 2.25, 2.25, 0, 0, 0),
      linear: V.create(1, 2, 3),
      angular: V.create(Math3.degrees(1), Math3.degrees(1), Math3.degrees(1)),
    };
    const partial = AutoMoviePhysicsBodyParting.part({ whole: tiltedWhole, pieces: [bar(1, 1, -1)] });
    assert.equal(partial.success, false);
    assert.ok(partial.value !== null);
    near(partial.value.momentum, V.create(2, 5, 5));
    near(partial.value.moment, V.create(0, -11 / 6, 19 / 6));
  });

  test("rejects non-PSD and triangle-inequality-violating inertia tensors on whole or pieces", (): void => {
    for (const badInertia of [
      // Eigenvalue -1 along (1, -1, 0) fails 2x2 minor even with identical whole and piece.
      Float64Array.of(1, 1, 1, 0, 0, 2),
      // Positive 2x2 minors (0.36) but negative 3x3 determinant (-1.944), eigenvalue -0.6 along (1, 1, -1).
      Float64Array.of(1, 1, 1, 0.8, 0.8, -0.8),
      // PSD diagonal but violates rigid-body triangle inequality I_x + I_y >= I_z.
      Float64Array.of(0, 0, 1, 0, 0, 0),
      // Zero zz with nonzero yz = 1e-8 gives exact minor -1e-16 < 0 (must not pass fixed eps).
      Float64Array.of(1, 1, 0, 1e-8, 0, 0),
      // Ambiguous tiny negative yz minor (1e-17 - 1e-16 = -9e-17) caught by exact dyadic fallback.
      Float64Array.of(1, 1, 1e-17, 1e-8, 0, 0),
      // Finding 7: yz = Number.MIN_VALUE underflows to 0 when divided by scale=3, but exact triangle tensor has negative yz minor.
      Float64Array.of(1, 2, 3, Number.MIN_VALUE, 0, 0.5),
      // #8323: raw tensor with negative stored minor -(0.48 + 2^-54) stays strictly refused under exact dyadic gate.
      Float64Array.of(0.64, 0.36, 1, 0, 0, Math3.adjacentFloat64(-0.48, false)),
    ]) {
      const invalidWhole: AutoMoviePhysicsBodyParting.IWhole = {
        mass: 2,
        centre: V.create(0, 0, 0),
        inertia: badInertia,
        linear,
        angular,
      };
      const invalidPiece: AutoMoviePhysicsBodyParting.IPiece = {
        mass: 2,
        centre: V.create(0, 0, 0),
        origin: V.create(0, 0, 0),
        inertia: badInertia,
      };
      const result = AutoMoviePhysicsBodyParting.part({
        whole: invalidWhole,
        pieces: [invalidPiece],
      });
      assert.equal(result.success, false);
      assert.ok(result.errors.filter(({ kind }) => kind === "range").length >= 2);
    }

    // Valid subnormal diagonal tensor (Number.MIN_VALUE) must pass direct-division scaling.
    const minDiag: Float64Array = Float64Array.of(
      Number.MIN_VALUE,
      Number.MIN_VALUE,
      Number.MIN_VALUE,
      0,
      0,
      0,
    );
    const subnormal = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: V.create(0, 0, 0), inertia: minDiag, linear, angular },
      pieces: [{ mass: 1, centre: V.create(0, 0, 0), origin: V.create(0, 0, 0), inertia: minDiag }],
    });
    assert.equal(subnormal.success, true);

    // Thin plate (Ixx + Iyy === Izz) and rod (Ixx === 0) validate on the fast path without exact dyadic fallback.
    const countReads = (raw: Float64Array): { readonly inertia: Float64Array; readonly count: () => number } => {
      let reads: number = 0;
      const inertia: Float64Array = new Proxy(raw, {
        get: (target, prop, _receiver) => {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++reads;
          const val: unknown = Reflect.get(target, prop, target);
          return typeof val === "function" ? val.bind(target) : val;
        },
      });
      return { inertia, count: () => reads };
    };
    const sphere = countReads(Float64Array.of(1, 1, 1, 0, 0, 0));
    const sphereRes = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: V.create(0, 0, 0), inertia: sphere.inertia, linear, angular },
      pieces: [{ mass: 1, centre: V.create(0, 0, 0), origin: V.create(0, 0, 0), inertia: Float64Array.of(1, 1, 1, 0, 0, 0) }],
    });
    assert.equal(sphereRes.success, true);

    const plate = countReads(Float64Array.of(1, 2, 3, 0, 0, 0.5));
    const plateRes = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: V.create(0, 0, 0), inertia: plate.inertia, linear, angular },
      pieces: [{ mass: 1, centre: V.create(0, 0, 0), origin: V.create(0, 0, 0), inertia: Float64Array.of(1, 2, 3, 0, 0, 0.5) }],
    });
    assert.equal(plateRes.success, true);
    // Thin plate must match the fast-path sphere read count (no exact dyadic BigInt fallback).
    assert.equal(plate.count(), sphere.count(), `thin plate reads ${plate.count()} != fast sphere reads ${sphere.count()}`);

    // Positive control: genuinely ambiguous minor (1e-17 - 1e-16) still enters exact dyadic fallback and rejects.
    const fastBad = countReads(Float64Array.of(1, 1, 1, 0, 0, 2));
    const fastBadRes = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: V.create(0, 0, 0), inertia: fastBad.inertia, linear, angular },
      pieces: [{ mass: 1, centre: V.create(0, 0, 0), origin: V.create(0, 0, 0), inertia: Float64Array.of(1, 1, 1, 0, 0, 2) }],
    });
    assert.equal(fastBadRes.success, false);
    const ambiguous = countReads(Float64Array.of(1, 1, 1e-17, 1e-8, 0, 0));
    const ambRes = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: V.create(0, 0, 0), inertia: ambiguous.inertia, linear, angular },
      pieces: [{ mass: 1, centre: V.create(0, 0, 0), origin: V.create(0, 0, 0), inertia: Float64Array.of(1, 1, 1e-17, 1e-8, 0, 0) }],
    });
    assert.equal(ambRes.success, false);
    assert.equal(ambiguous.count(), fastBad.count() + 6, `ambiguous minor must enter exact fallback (+6 reads)`);
  });

  test("reports missing piece mass independently even when whole or piece inertia fails validation (#8323/Finding 7)", (): void => {
    const badInertia: Float64Array = Float64Array.of(1, 2, 3, Number.MIN_VALUE, 0, 0.5);
    const validInertia: Float64Array = Float64Array.of(1, 1, 1, 0, 0, 0);
    for (const count of [1, 2]) {
      const pieces: AutoMoviePhysicsBodyParting.IPiece[] = Array.from({ length: count }, (_, i) => ({
        mass: 0.5,
        centre: V.create(i, 0, 0),
        origin: V.create(i, 0, 0),
        inertia: i === 0 ? badInertia : validInertia,
      }));
      // Whole has valid mass 3 kg but invalid inertia; pieces total 0.5 * count < 3 kg.
      const wholeBad = AutoMoviePhysicsBodyParting.part({
        whole: { mass: 3, centre: V.create(0, 0, 0), inertia: badInertia, linear, angular },
        pieces,
      });
      assert.equal(wholeBad.success, false);
      assert.ok(wholeBad.errors.some(({ kind }) => kind === "range"), "expected range finding for invalid inertia");
      assert.ok(wholeBad.errors.some(({ kind }) => kind === "missed"), "expected missed finding for missing mass despite bad whole inertia");
      assert.equal(wholeBad.value.mass, 3 - 0.5 * count);

      // Whole has valid mass and valid inertia; piece 0 has invalid inertia and total mass is short.
      const pieceBad = AutoMoviePhysicsBodyParting.part({
        whole: { mass: 3, centre: V.create(0, 0, 0), inertia: validInertia, linear, angular },
        pieces,
      });
      assert.equal(pieceBad.success, false);
      assert.ok(pieceBad.errors.some(({ kind }) => kind === "range"), "expected range finding for invalid piece inertia");
      assert.ok(pieceBad.errors.some(({ kind }) => kind === "missed"), "expected missed finding for missing mass despite bad piece inertia");
    }
  });
});
