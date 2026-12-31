import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBodyParting } from "./AutoMoviePhysicsBodyParting";

describe("A body that comes apart", (): void => {
  function near(found: IAutoMovieVector3, wanted: IAutoMovieVector3): void {
    assert.ok(AutoMovieGeometryVector3.distance(found, wanted) <= 1e-9, `${JSON.stringify(found)} instead of ${JSON.stringify(wanted)}`);
  }
  /** An even bar along x. */
  function bar(mass: number, length: number, x: number): AutoMoviePhysicsBodyParting.IPiece {
    const across: number = (mass * length * length) / 12;
    return { mass, centre: AutoMovieGeometryVector3.create(x), inertia: Float64Array.of(0, across, across, 0, 0, 0), origin: AutoMovieGeometryVector3.create(x) };
  }
  const linear = AutoMovieGeometryVector3.create(1, 2, 3);
  const angular = AutoMovieGeometryVector3.create(0, 0, AutoMovieGeometryMath.degrees(2));
  const { origin: _, ...even } = bar(3, 3, 0);
  const whole: AutoMoviePhysicsBodyParting.IWhole = { ...even, linear, angular };

  test("restores velocities, momenta and ordered findings after editing and undoing a piece", (): void => {
    const pieces = [bar(1, 1, -1), { ...bar(2, 2, 0.5), origin: AutoMovieGeometryVector3.create(1.5) }];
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
        origin: AutoMovieGeometryVector3.create(1.5),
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
    const pieces = [bar(1, 1, -1), { ...bar(2, 2, 0.5), origin: AutoMovieGeometryVector3.create(1.5) }];
    const read = AutoMoviePhysicsBodyParting.part({ whole, pieces });
    assert.ok(read.success && !read.warnings);
    const [first, second] = read.value.pieces;
    near(first.linear, AutoMovieGeometryVector3.create(1, 0, 3));
    near(second.linear, AutoMovieGeometryVector3.create(1, 5, 3));
    near(first.angular, angular);
    near(AutoMovieGeometryVector3.add(first.momentum, second.momentum), AutoMovieGeometryVector3.scale(linear, 3));
    // What each has about its own centre, and what its way has about that of the whole.
    const moments = [first, second].map(({ moment, momentum }, k) => AutoMovieGeometryVector3.add(moment, AutoMovieGeometryVector3.cross(pieces[k].centre, momentum)));
    near(AutoMovieGeometryVector3.add(moments[0], moments[1]), AutoMovieGeometryVector3.create(0, 0, (2 * 3 * 9) / 12));
    near(read.value.moment, AutoMovieGeometryVector3.create());
    near(read.value.momentum, AutoMovieGeometryVector3.create());
  });

  test("a difference to the whole is told and is given to no piece", (): void => {
    const [light, aside, slack] = [[bar(1, 1, -1)], [bar(3, 3, 0.5)], [bar(3, 1, 0)]].map((pieces) => AutoMoviePhysicsBodyParting.part({ whole, pieces }));
    for (const read of [light, aside, slack]) {
      assert.ok(!read.success);
      assert.deepEqual([...new Set(read.errors.map(({ kind }) => kind))], ["missed"]);
    }
    assert.equal(light.value.mass, 2);
    near(light.value.pieces[0].linear, AutoMovieGeometryVector3.create(1, 0, 3));
    near(aside.value.pieces[0].linear, AutoMovieGeometryVector3.create(1, 3, 3));
    near(slack.value.moment, AutoMovieGeometryVector3.create(0, 0, 2 * (27 - 3) / 12));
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
      centre: AutoMovieGeometryVector3.create(0, 0, 0),
      inertia: Float64Array.of(0, ((3 * sM) * (3 * sL) ** 2) / 12, ((3 * sM) * (3 * sL) ** 2) / 12, 0, 0, 0),
      linear: AutoMovieGeometryVector3.create(1 * (sL / sT), 2 * (sL / sT), 3 * (sL / sT)),
      angular: AutoMovieGeometryVector3.create(AutoMovieGeometryMath.degrees(1 / sT), AutoMovieGeometryMath.degrees(1 / sT), AutoMovieGeometryMath.degrees(1 / sT)),
    };
    const scaledPieces = [
      bar(1 * sM, 1 * sL, -1 * sL),
      bar(2 * sM, 2 * sL, 0.5 * sL),
    ];
    const scaled = AutoMoviePhysicsBodyParting.part({ whole: scaledWhole, pieces: scaledPieces });
    assert.equal(scaled.success, true);
    near(scaled.value.momentum, AutoMovieGeometryVector3.create());
    near(scaled.value.moment, AutoMovieGeometryVector3.create());

    // Positive nonzero-residual control on tilted axis (1, 1, 1): omitting the right 2 kg piece
    // bar(2, 2, 0.5) from whole bar(3, 3, 0) leaves the omitted piece's exact linear and angular momentum.
    const tiltedWhole: AutoMoviePhysicsBodyParting.IWhole = {
      mass: 3,
      centre: AutoMovieGeometryVector3.create(0, 0, 0),
      inertia: Float64Array.of(0, 2.25, 2.25, 0, 0, 0),
      linear: AutoMovieGeometryVector3.create(1, 2, 3),
      angular: AutoMovieGeometryVector3.create(AutoMovieGeometryMath.degrees(1), AutoMovieGeometryMath.degrees(1), AutoMovieGeometryMath.degrees(1)),
    };
    const partial = AutoMoviePhysicsBodyParting.part({ whole: tiltedWhole, pieces: [bar(1, 1, -1)] });
    assert.equal(partial.success, false);
    assert.ok(partial.value !== null);
    near(partial.value.momentum, AutoMovieGeometryVector3.create(2, 5, 5));
    near(partial.value.moment, AutoMovieGeometryVector3.create(0, -11 / 6, 19 / 6));
  });

  test("rejects non-PSD and triangle-inequality-violating inertia tensors on whole or pieces", (): void => {
    for (const badInertia of [
      // Eigenvalue -1 along (1, -1, 0) fails 2x2 minor even with identical whole and piece.
      Float64Array.of(1, 1, 1, 0, 0, 2),
      // Positive 2x2 minors (0.36) but negative 3x3 determinant (-1.944), eigenvalue -0.6 along (1, 1, -1).
      Float64Array.of(1, 1, 1, 0.8, 0.8, -0.8),
      // PSD diagonal but violates rigid-body triangle inequality I_x + I_y >= I_z.
      Float64Array.of(0, 0, 1, 0, 0, 0),
      // Zero zz with yz = 1e-3 has the principal moment -1e-6, far beyond the rounding of its entries.
      Float64Array.of(1, 1, 0, 1e-3, 0, 0),
    ]) {
      const invalidWhole: AutoMoviePhysicsBodyParting.IWhole = {
        mass: 2,
        centre: AutoMovieGeometryVector3.create(0, 0, 0),
        inertia: badInertia,
        linear,
        angular,
      };
      const invalidPiece: AutoMoviePhysicsBodyParting.IPiece = {
        mass: 2,
        centre: AutoMovieGeometryVector3.create(0, 0, 0),
        origin: AutoMovieGeometryVector3.create(0, 0, 0),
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
      whole: { mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), inertia: minDiag, linear, angular },
      pieces: [{ mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), origin: AutoMovieGeometryVector3.create(0, 0, 0), inertia: minDiag }],
    });
    assert.equal(subnormal.success, true);

    // Each entry is read once, whether the tensor is clear, on the boundary or barely impossible.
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
      whole: { mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), inertia: sphere.inertia, linear, angular },
      pieces: [{ mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), origin: AutoMovieGeometryVector3.create(0, 0, 0), inertia: Float64Array.of(1, 1, 1, 0, 0, 0) }],
    });
    assert.equal(sphereRes.success, true);

    const plate = countReads(Float64Array.of(1, 2, 3, 0, 0, 0.5));
    const plateRes = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), inertia: plate.inertia, linear, angular },
      pieces: [{ mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), origin: AutoMovieGeometryVector3.create(0, 0, 0), inertia: Float64Array.of(1, 2, 3, 0, 0, 0.5) }],
    });
    assert.equal(plateRes.success, true);
    assert.equal(plate.count(), sphere.count(), `thin plate reads ${plate.count()} != sphere reads ${sphere.count()}`);

    const fastBad = countReads(Float64Array.of(1, 1, 1, 0, 0, 2));
    const fastBadRes = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), inertia: fastBad.inertia, linear, angular },
      pieces: [{ mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), origin: AutoMovieGeometryVector3.create(0, 0, 0), inertia: Float64Array.of(1, 1, 1, 0, 0, 2) }],
    });
    assert.equal(fastBadRes.success, false);
    const nearBad = countReads(Float64Array.of(1, 1, 0, 1e-3, 0, 0));
    const nearBadRes = AutoMoviePhysicsBodyParting.part({
      whole: { mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), inertia: nearBad.inertia, linear, angular },
      pieces: [{ mass: 1, centre: AutoMovieGeometryVector3.create(0, 0, 0), origin: AutoMovieGeometryVector3.create(0, 0, 0), inertia: Float64Array.of(1, 1, 0, 1e-3, 0, 0) }],
    });
    assert.equal(nearBadRes.success, false);
    assert.equal(nearBad.count(), fastBad.count(), `barely impossible tensor reads ${nearBad.count()} != clear one ${fastBad.count()}`);
  });

  test("admits a turned rod and a turned plate whose stored tensors are rounded, and refuses a real violation (#8323)", (): void => {
    const compared = (inertia: Float64Array) => AutoMoviePhysicsBodyParting.part({
      whole: { mass: 2, centre: AutoMovieGeometryVector3.create(), inertia, linear, angular },
      pieces: [{ mass: 2, centre: AutoMovieGeometryVector3.create(), origin: AutoMovieGeometryVector3.create(), inertia }],
    });
    // With the unit direction u, E - u uT is a rod along u and E + u uT is a flat plate across it.
    for (const [x, y, z, length] of [[3, 4, 0, 5], [1, 2, 2, 3], [2, 3, 6, 7], [1, 1, 1, Math.sqrt(3)]] as const)
      for (const size of [1e-9, 1, 1e9])
        for (const sign of [-1, 1])
          for (const excess of [0, 1e-6]) {
            const u: readonly number[] = [x / length, y / length, z / length];
            // The excess makes the moment along the rod negative, and that across the plate more than the sum of the others.
            const entry = (i: number, j: number): number => size * ((i === j ? 1 : 0) + sign * (1 + excess) * u[i]! * u[j]!);
            const read = compared(Float64Array.of(entry(0, 0), entry(1, 1), entry(2, 2), entry(1, 2), entry(2, 0), entry(0, 1)));
            assert.equal(read.success, excess === 0, `${sign < 0 ? "rod" : "plate"} along ${u.join()} of ${size} with ${excess}`);
            if (!read.success) assert.deepEqual(read.errors.map(({ kind }) => kind), ["range", "range"]);
          }
    // Violations no larger than the rounding of the entries: at most 1e-16 of the greatest one.
    for (const inertia of [
      Float64Array.of(1, 1, 0, 1e-8, 0, 0),
      Float64Array.of(1, 1, 1e-17, 1e-8, 0, 0),
      Float64Array.of(1, 2, 3, Number.MIN_VALUE, 0, 0.5),
      Float64Array.of(0.64, 0.36, 1, 0, 0, AutoMovieGeometryMath.adjacentFloat64(-0.48, false)),
    ])
      assert.equal(compared(inertia).success, true, inertia.join());
  });

  test("a tolerance of 0 takes pieces that agree exactly and no others", (): void => {
    const point = (mass: number, x: number): AutoMoviePhysicsBodyParting.IPiece => ({
      mass, centre: AutoMovieGeometryVector3.create(x), inertia: new Float64Array(6), origin: AutoMovieGeometryVector3.create(x),
    });
    // Two points of 1 kg at 1 m from the middle have 2 kg m² across their line.
    const pair: AutoMoviePhysicsBodyParting.IWhole = {
      mass: 2, centre: AutoMovieGeometryVector3.create(), inertia: Float64Array.of(0, 2, 2, 0, 0, 0), linear, angular,
    };
    const exact = AutoMoviePhysicsBodyParting.part({ whole: pair, pieces: [point(1, -1), point(1, 1)], tolerance: 0 });
    assert.ok(exact.success && !exact.warnings);
    for (const other of [point(1 + Number.EPSILON, 1), point(1, 1 + 1e-6)]) {
      const pieces = [point(1, -1), other];
      const strict = AutoMoviePhysicsBodyParting.part({ whole: pair, pieces, tolerance: 0 });
      assert.ok(!strict.success);
      assert.deepEqual([...new Set(strict.errors.map(({ kind }) => kind))], ["missed"]);
      assert.equal(AutoMoviePhysicsBodyParting.part({ whole: pair, pieces }).success, true);
    }
  });

  test("compare tells what part tells of the pieces, reads each once and reads no movement", (): void => {
    function refuse(): never {
      throw new Error("A movement was read.");
    }
    const still = ({ mass, centre, inertia }: AutoMoviePhysicsBodyParting.IMass): AutoMoviePhysicsBodyParting.IMass =>
      Object.defineProperties({ mass, centre, inertia }, {
        origin: { get: refuse }, linear: { get: refuse }, angular: { get: refuse },
      });
    const equal = [bar(1, 1, -1), bar(2, 2, 0.5)];
    type Case = readonly [
      pieces: readonly AutoMoviePhysicsBodyParting.IPiece[], missing: number, kinds: readonly string[],
    ];
    // The first and the last pieces are alike, as after an edit and its undo.
    const cases: readonly Case[] = [
      [equal, 0, []],
      // The mass, the centre and the inertia differ.
      [[bar(1, 1, -1)], 2, ["missed", "missed", "missed"]],
      // The centre and the inertia differ.
      [[bar(3, 3, 0.5)], 0, ["missed", "missed"]],
      [[{ ...bar(3, 3, 0), inertia: Float64Array.of(1, 1, 1, 0, 0, 2) }], 0, ["range"]],
      [equal, 0, []],
    ];
    for (const [pieces, missing, kinds] of cases) {
      let reads: number = 0;
      const compared = AutoMoviePhysicsBodyParting.compare({
        whole: still(whole),
        pieces: new Proxy(pieces.map(still), {
          get(target, key, receiver): unknown {
            if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
            return Reflect.get(target, key, receiver);
          },
        }),
      });
      const parted = AutoMoviePhysicsBodyParting.part({ whole, pieces });
      assert.equal(reads, pieces.length);
      assert.equal(compared.value, missing);
      assert.equal(parted.value.mass, missing);
      assert.equal(compared.success, kinds.length === 0);
      const told = compared.success ? [] : compared.errors;
      assert.deepEqual(told.map(({ kind }) => kind), kinds);
      // Only the name of the operation that was asked differs.
      const unnamed = (one: object): object => ({ ...one, producer: "" });
      assert.deepEqual(told.map(unnamed), (parted.success ? [] : parted.errors).map(unnamed));
    }
  });

  test("reports missing piece mass independently even when whole or piece inertia fails validation (#8323/Finding 7)", (): void => {
    // A principal moment of -1 along (1, -1, 0).
    const badInertia: Float64Array = Float64Array.of(1, 1, 1, 0, 0, 2);
    const validInertia: Float64Array = Float64Array.of(1, 1, 1, 0, 0, 0);
    for (const count of [1, 2]) {
      const pieces: AutoMoviePhysicsBodyParting.IPiece[] = Array.from({ length: count }, (_, i) => ({
        mass: 0.5,
        centre: AutoMovieGeometryVector3.create(i, 0, 0),
        origin: AutoMovieGeometryVector3.create(i, 0, 0),
        inertia: i === 0 ? badInertia : validInertia,
      }));
      // Whole has valid mass 3 kg but invalid inertia; pieces total 0.5 * count < 3 kg.
      const wholeBad = AutoMoviePhysicsBodyParting.part({
        whole: { mass: 3, centre: AutoMovieGeometryVector3.create(0, 0, 0), inertia: badInertia, linear, angular },
        pieces,
      });
      assert.equal(wholeBad.success, false);
      assert.ok(wholeBad.errors.some(({ kind }) => kind === "range"), "expected range finding for invalid inertia");
      assert.ok(wholeBad.errors.some(({ kind }) => kind === "missed"), "expected missed finding for missing mass despite bad whole inertia");
      assert.equal(wholeBad.value.mass, 3 - 0.5 * count);

      // Whole has valid mass and valid inertia; piece 0 has invalid inertia and total mass is short.
      const pieceBad = AutoMoviePhysicsBodyParting.part({
        whole: { mass: 3, centre: AutoMovieGeometryVector3.create(0, 0, 0), inertia: validInertia, linear, angular },
        pieces,
      });
      assert.equal(pieceBad.success, false);
      assert.ok(pieceBad.errors.some(({ kind }) => kind === "range"), "expected range finding for invalid piece inertia");
      assert.ok(pieceBad.errors.some(({ kind }) => kind === "missed"), "expected missed finding for missing mass despite bad piece inertia");
    }
  });
});
