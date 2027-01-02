import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryEnvironment,
} from "@automovie/geometry";
import type { IAutoMovieEnvironmentRouteGraph, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsFluidWaves } from "../fluid/AutoMoviePhysicsFluidWaves";
import { prepareInfluences } from "../internal/influence/prepareInfluences";
import { readFlowPoints } from "../internal/influence/readFlowPoints";
import { AutoMoviePhysicsInfluenceMeasuring } from "./AutoMoviePhysicsInfluenceMeasuring";
import { AutoMoviePhysicsInfluencePreparing } from "./AutoMoviePhysicsInfluencePreparing";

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

  type WaveLaw = NonNullable<Parameters<typeof AutoMovieGeometryEnvironment.prepareWaterQuery>[0]["prepareWaves"]>;
  /** The waves as Geometry asks for them, under standard gravity and about the level that Geometry places. */
  const prepareWaves: WaveLaw = (waves) => {
    const prepared = AutoMoviePhysicsFluidWaves.prepare({ ...waves, level: 0 }, 9.80665);
    if (!prepared.success) return { ...prepared, value: null };
    const { ground, spectrum } = prepared.value;
    return { ...prepared, value: { height: (second) => ground(second).height, spectrum } };
  };

  test("laws share body bounds and the poses of a linear cubic without sharing their grips", (): void => {
    for (const count of [4, 8]) {
      let bounds: number = 0;
      let poses: number = 0;
      const place = curve("place", [0, 0, 0], [1, 0, 0]);
      const root = { attitude, place: { ...place, get coefficients() {
        ++poses;
        return place.coefficients;
      } } };
      const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
        bodies: [{ body: 0, links: [{
          mass: 4, centre: zero, flow: null, moves: null,
          solids: [{ kind: "sphere", id: "ball", material: "wood", transform: { position: zero, rotation: still },
            get radius() {
              ++bounds;
              return 0.1;
            } }],
        }] }],
        roots: [root],
        laws: Array.from({ length: count }, (_, k): AutoMoviePhysicsInfluencePreparing.ILaw => ({
          ...base, statement: k, type: "force", in: world, moment: null, force: { x: 0, y: 2, z: 0 },
          at: { type: "link", body: 0, link: 0, at: { position: { x: k, y: 0, z: 0 }, rotation: still } },
        })),
        gravity: { x: 0, y: -9.81, z: 0 }, interval, tolerance: 0.001,
      });
      assert.ok(measured.success);
      assert.deepEqual(measured.value.applied.map(({ moment }) => moment.coefficients[8]), Array.from({ length: count }, (_, k) => 2 * k));
      assert.deepEqual({ bounds, poses }, { bounds: 1, poses: 5 });
    }
  });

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

  test("the curves stay within the tolerance along a dive", (): void => {
    // A ball is thrown, falls into water and turns. The same law is read at 500 seconds.
    const fall: AutoMoviePhysicsInfluencePreparing.IMove = {
      place: { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 3, 0, 0, 1, 1, -4.9, 1.5, 0, 0, 0, 0) },
      attitude,
    };
    const water: AutoMoviePhysicsInfluencePreparing.ILaw = { ...base, type: "fluid", on: [0], surface: world, bounded: true, density: 1000, viscosity: 0.001, flow: zero };
    const link: AutoMoviePhysicsInfluencePreparing.ILink = {
      mass: 4, centre: zero, flow: null, moves: null, solids: [{ kind: "sphere", id: "ball", material: "wood", radius: 0.1, transform: { position: zero, rotation: still } }],
    };
    const given = { laws: [water], gravity: { x: 0, y: -9.81, z: 0 }, interval };
    const depth = { tolerance: 0.001 };
    for (const tolerance of [0.01, 0.0001]) {
      const measured = AutoMoviePhysicsInfluenceMeasuring.measure({ ...given, bodies: [{ body: 0, links: [link] }], roots: [fall], tolerance });
      const reader = AutoMoviePhysicsInfluencePreparing.prepare({ ...given, ...depth, body: { body: 0, links: [link] } });
      assert.ok(measured.success, measured.success ? "" : measured.errors[0].reason);
      assert.ok(reader.success, reader.success ? "" : reader.errors[0].reason);
      const { applied: [{ force }], entered, assumed } = measured.value;
      for (let k: number = 0; k < 500; ++k) {
        const second = (k + 0.5) / 250;
        const [value, rate, actual, written] = [new Float64Array(3), new Float64Array(3), new Float64Array(6), new Float64Array(3)];
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(fall.place, second, "right", value, rate);
        reader.value.read(second, Float64Array.of(...value, 0, 0, 0, 1, ...rate, 0, 0, 0), actual);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, second, "right", written);
        const error = Math.sqrt(written.reduce((sum, one, axis) => sum + (one - actual[axis]) ** 2, 0));
        assert.ok(error <= tolerance * 4 * 9.80665, `${error} at ${second}`);
      }
      // The first touch: the middle of the ball is one radius above the water.
      assert.equal(entered.length, 1);
      const height = new Float64Array(3);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(fall.place, entered[0].second, "right", height);
      assert.ok(Math.abs(height[1] - 0.1) < 1e-12);
      // Its rig states nothing about a stream, so its push is named as assumed.
      assert.equal(assumed[0].error, 1);
    }
  });

  test("a force outside its time is 0, and a jump stands at a knot", (): void => {
    const { applied: [{ force }] } = measure({ ...base, during: { start: 0.5, end: 1.25 }, type: "force", at: end, in: world, force: { x: 0, y: 10, z: 0 }, moment: null }, 0);
    assert.deepEqual([...force.times], [0, 0.5, 1.25, 2]);
    assert.deepEqual([0, 1, 2].map((piece) => force.coefficients[12 * piece + 4]), [0, 10, 0]);
  });

  test("a tie between two bodies pulls both alike and names its parting once", (): void => {
    const other: AutoMoviePhysicsInfluencePreparing.IFrame = { ...end, body: 4 };
    const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
      bodies: [0, 4].map((body) => ({ body, links: [{ mass: 2, centre: zero, solids: [], flow: null, moves: null }] })),
      roots: [0, 1].map((speed) => ({ place: curve("place", [0, 0, 0], [speed, 0, 0]), attitude })),
      laws: [{ ...base, type: "tie", a: end, over: [], b: other, length: curve("scalar", [1]), stretch: 100, damping: 0, breaks: 50 }],
      gravity: zero, interval, tolerance: 0.001,
    });
    assert.ok(measured.success);
    const { applied, parted } = measured.value;
    assert.equal(parted.length, 1);
    assert.ok(Math.abs(parted[0].second - 1.5) < 1e-9);
    assert.deepEqual(applied.map(({ body }) => body), [0, 4]);
    const [one, two] = applied.map(({ force }) => { const out = new Float64Array(3); AutoMovieGeometryCubicPieceOperations.readStagedCurve(force, 1.25, "right", out); return out[0]; });
    assert.ok(Math.abs(one - 25) < 0.02 && Math.abs(one + two) < 1e-9);
  });

  test("volumes and even gusts are told beside the forces", (): void => {
    const ball = (radius: number, x: number = 0) => ({ kind: "sphere", id: "ball", material: "wood", radius, transform: { position: { x, y: 0, z: 0 }, rotation: still } }) as const;
    const wind: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = { ...base, type: "fluid", on: [0, 1], surface: world, bounded: false, density: 1.2, viscosity: 0, flow: { x: 5, y: 0, z: 0 } };
    const ask = (places: readonly (readonly number[])[], change: Partial<AutoMoviePhysicsInfluencePreparing.ILaw.IFluid> = {}): ReturnType<typeof AutoMoviePhysicsInfluenceMeasuring.measure> =>
      AutoMoviePhysicsInfluenceMeasuring.measure({
        // Two overlapping balls count twice.
        bodies: places.map((_, body) => ({ body, links: [{ mass: 4, centre: zero, solids: [ball(0.1), ball(0.1, 0.05)], flow: { drag: 1 }, moves: null }] })),
        roots: places.map((place) => ({ place: curve("place", place), attitude })), laws: [{ ...wind, ...change }], gravity: zero, interval, tolerance: 0.001,
      });
    const told = (measured: ReturnType<typeof ask>): readonly (readonly number[])[] => {
      assert.ok(measured.success);
      return (measured.warnings ?? []).map(({ value }) => value as readonly number[]);
    };
    const apart = ask([[0, 0, 0], [0, 0, 2]]);
    assert.deepEqual(told(apart), []);
    const volume = (8 / 3) * Math.PI * 0.001;
    for (const own of apart.value.borne) assert.ok(Math.abs(own.volume - volume) < 1e-12 && Math.abs(own.density! - 4 / volume) < 1e-9);
    assert.deepEqual(told(ask([[0, 0, 0], [0, 0, 2]], { gusts: { intensity: 0.2, length: 30, seed: "one" } })), [[7, 0.2]]);
    assert.deepEqual(told(ask([[0, 0, 0]], { on: [0], gusts: { intensity: 0.2, length: 30, seed: "one" } })), []);
  });

  test("a pull that lasts shorter than the seconds that are compared is found", (): void => {
    // The end is 1.01 - (t - 0.8)^2 metres away, so the tie is tight from 0.7 to 0.9 seconds.
    const way: AutoMoviePhysicsInfluencePreparing.IMove = {
      place: { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: Float64Array.of(-0.13, 1.6, -1, 0, 0, 0, 0, 0, 0, 0, 0, 0) }, attitude,
    };
    const ask = (breaks: number | null): AutoMoviePhysicsInfluenceMeasuring.IMeasured => {
      const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
        bodies: [{ body: 0, links: [{ mass: 4, centre: zero, solids: [], flow: null, moves: null }] }], roots: [way],
        laws: [{ ...base, type: "tie", a: world, over: [], b: end, length: curve("scalar", [1]), stretch: 100, damping: 0, breaks }],
        gravity: zero, interval, tolerance: 0.0001,
      });
      assert.ok(measured.success);
      return measured.value;
    };
    const pull = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(ask(null).applied[0].force, 0.8, "right", pull);
    assert.ok(Math.abs(pull[0] + 1) < 0.0001 * 4 * 9.80665);
    const { parted } = ask(0.5);
    assert.equal(parted.length, 1);
    assert.ok(Math.abs(parted[0].second - (0.8 - Math.sqrt(0.005))) < 1e-9);
  });

  test("a centre inside a link pulls what lies nearer, and a mass that nobody knows is told", (): void => {
    const ball = { kind: "sphere", id: "ball", material: "wood", radius: 0.1, transform: { position: zero, rotation: still } } as const;
    const ask = (mass: number | null, law: AutoMoviePhysicsInfluencePreparing.ILaw): AutoMoviePhysicsInfluenceMeasuring.IMeasured & { readonly told: ReturnType<typeof AutoMoviePhysicsInfluenceMeasuring.measure> } => {
      const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
        bodies: [{ body: 0, links: [{ mass, centre: zero, solids: [ball], flow: null, moves: null }] }],
        roots: [{ place: curve("place", [-1, 0.05, 0], [1, 0, 0]), attitude }], laws: [law], gravity: zero, interval, tolerance: 0.001,
      });
      return { ...measured.value, told: measured };
    };
    // It passes 0.05 m beside the centre, where an even ball is pulled by half of what its
    // surface is. Outside of it the law is that of a point.
    const field = ask(1, { ...base, type: "field", on: [0], in: world, even: null, central: 1 });
    assert.ok(field.told.success);
    assert.deepEqual(field.told.warnings ?? [], []);
    const pull = new Float64Array(3);
    for (const [second, expected] of [[1, 0.05 / 0.001], [0, 0.05 / Math.sqrt(1.0025) ** 3]] as const) {
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(field.applied[0].force, second, "right", pull);
      assert.ok(Math.abs(-pull[1] - expected) < 0.01, `${pull[1]} at ${second}`);
    }
    // Its mass is that of the same volume of water, and the force itself does not depend on it.
    const force = ask(null, { ...base, type: "force", at: end, in: world, force: { x: 0, y: 3, z: 0 }, moment: null });
    assert.ok(force.told.success);
    const [warning] = force.told.warnings ?? [];
    assert.equal(warning.kind, "missing");
    assert.ok(warning.reason.includes(`${(1000 * 4 * Math.PI * 0.1 * 0.1 * 0.1) / 3}`.slice(0, 8)));
    assert.equal(force.applied[0].force.coefficients[4], 3);
  });

  test("movements without a body and a tie to a body that is not given are left out", (): void => {
    const body = { body: 0, links: [{ mass: 4, centre: zero, solids: [], flow: null, moves: null }] };
    const root = { place: curve("place", [0, 0, 0]), attitude };
    const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
      bodies: [body], roots: [root, root], gravity: zero, interval: { start: 2, end: 0 }, tolerance: 0.001,
      laws: [
        { ...base, statement: 1, type: "tie", a: { ...end, body: 9 }, over: [], b: end, length: curve("scalar", [1]), stretch: 100, damping: 0, breaks: null },
        { ...base, statement: 2, type: "force", at: end, in: world, force: { x: 1, y: 0, z: 0 }, moment: null },
      ],
    });
    assert.ok(!measured.success);
    assert.deepEqual(measured.errors.map(({ kind }) => kind), ["range", "range", "reference"]);
    assert.deepEqual(measured.value.applied.map(({ statement }) => statement), [2]);
  });

  test("a push stands at its second and in no curve", (): void => {
    const { applied, pushes } = measure({ ...base, during: { start: 0.5, end: 0.5 }, type: "impulse", at: end, in: world, impulse: { x: 3, y: 0, z: 0 }, moment: null }, 0);
    assert.equal(applied.length, 0);
    assert.equal(pushes[0]?.second, 0.5);
    assert.equal(pushes[0]?.push.impulse.x, 3);
  });

  test("refuses a tolerance of zero or less with a range finding and rescales force/moment by units", (): void => {
    for (const badTol of [0, -0.01]) {
      const measured = AutoMoviePhysicsInfluenceMeasuring.measure({
        bodies: [{ body: 0, links: [{ mass: 4, centre: zero, solids: [], flow: null, moves: null }] }],
        roots: [{ place: curve("place", [0, 0, 0]), attitude }],
        laws: [{ ...base, type: "force", at: end, in: world, force: { x: 0, y: 10, z: 0 }, moment: null }],
        gravity: { x: 0, y: -9.81, z: 0 },
        interval,
        tolerance: badTol,
      });
      assert.equal(measured.success, false);
      assert.ok(measured.errors.some(({ kind }) => kind === "range"));
      assert.ok(Math.abs((measured.value.applied[0]?.force.coefficients[4] ?? 0) - 10) < 1e-9);
    }

    const sL: number = 2.5;
    const sM: number = 1.6;
    const sT: number = 1.25;
    const sF: number = (sM * sL) / (sT * sT);
    const scaledEnd: AutoMoviePhysicsInfluencePreparing.IFrame = {
      type: "link",
      body: 0,
      link: 0,
      at: { position: { x: 0.5 * sL, y: 0, z: 0 }, rotation: still },
    };
    const scaledInterval = { start: 0, end: 2 * sT };
    const scaledCurve = (kind: IAutoMovieStagedCurve["kind"], values: readonly number[]): IAutoMovieStagedCurve => ({
      kind,
      width: values.length as 1 | 3 | 4,
      times: Float64Array.of(0, 2 * sT),
      coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    });
    const scaledWorld: AutoMoviePhysicsInfluencePreparing.IFrame = {
      type: "moves",
      move: { place: scaledCurve("place", [0, 0, 0]), attitude: scaledCurve("attitude", [0, 0, 0, 1]) },
    };
    const scaled = AutoMoviePhysicsInfluenceMeasuring.measure({
      bodies: [{ body: 0, links: [{ mass: 4 * sM, centre: zero, solids: [], flow: null, moves: null }] }],
      roots: [{ place: scaledCurve("place", [0, 0, 0]), attitude: scaledCurve("attitude", [0, 0, 0, 1]) }],
      laws: [{ statement: 7, during: scaledInterval, size: null, type: "force", at: scaledEnd, in: scaledWorld, force: { x: 0, y: 10 * sF, z: 0 }, moment: null }],
      gravity: { x: 0, y: -9.81 * (sL / (sT * sT)), z: 0 },
      interval: scaledInterval,
      tolerance: 0.001,
    });
    assert.equal(scaled.success, true);
    assert.ok(Math.abs((scaled.value.applied[0]?.force.coefficients[4] ?? 0) / 10 - sF) < 1e-9);
    assert.ok(Math.abs((scaled.value.applied[0]?.moment.coefficients[8] ?? 0) / 5 - sF * sL) < 1e-9);
  });

  test("reads resolved fluid density, viscosity, flow, shear, and gusts only during preparation without per-sample getter re-reads", (): void => {
    const counts: Record<string, number> = {
      density: 0,
      viscosity: 0,
      flowX: 0,
      shearRef: 0,
      shearExp: 0,
      gustInt: 0,
      gustLen: 0,
    };
    const trackedFlow = {
      get x(): number {
        ++counts.flowX!;
        return 4;
      },
      y: 0,
      z: 0,
    };
    const trackedShear = {
      get reference(): number {
        ++counts.shearRef!;
        return 2;
      },
      get exponent(): number {
        ++counts.shearExp!;
        return 0.2;
      },
    };
    const trackedGusts = {
      get intensity(): number {
        ++counts.gustInt!;
        return 0.15;
      },
      get length(): number {
        ++counts.gustLen!;
        return 12;
      },
      seed: "fixed-seed",
    };
    const fluid: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = {
      ...base,
      type: "fluid",
      on: [0],
      surface: world,
      bounded: false,
      get density(): number {
        ++counts.density!;
        return 1.225;
      },
      get viscosity(): number {
        ++counts.viscosity!;
        return 0.000018;
      },
      flow: trackedFlow,
      shear: trackedShear,
      gusts: trackedGusts,
    };
    const link: AutoMoviePhysicsInfluencePreparing.ILink = {
      mass: 2,
      centre: zero,
      flow: { drag: 0.8 },
      moves: null,
      solids: [{ kind: "sphere", id: "ball", material: "wood", radius: 0.1, transform: { position: { x: 0, y: 1, z: 0 }, rotation: still } }],
    };
    const prepared = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [link] },
      laws: [fluid],
      gravity: zero,
      interval,
      tolerance: 0.001,
    });
    assert.ok(prepared.success);
    const afterPrep = { ...counts };
    assert.ok(afterPrep.density! >= 1 && afterPrep.density! <= 2);
    assert.ok(afterPrep.viscosity! >= 1 && afterPrep.viscosity! <= 2);
    assert.ok(afterPrep.shearRef! >= 1 && afterPrep.shearRef! <= 2);
    assert.ok(afterPrep.shearExp! >= 1 && afterPrep.shearExp! <= 2);
    assert.ok(afterPrep.gustInt! >= 1 && afterPrep.gustInt! <= 2);
    assert.ok(afterPrep.gustLen! >= 1 && afterPrep.gustLen! <= 2);

    const out: Float64Array = new Float64Array(6);
    const pose: Float64Array = Float64Array.of(0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    for (let k: number = 0; k < 20; ++k)
      prepared.value.read(k * 0.1, pose, out);
    assert.deepEqual(counts, afterPrep, "sampling prepared fluid law must not re-read resolved fluid properties");
  });

  test("time-varying fluid level shifts buoyancy depth, vertical damping speed, and jump knots (#8829)", (): void => {
    // Ball of radius 0.1 m sits still at y = 0.5 m. Water surface frame sits at y = 0 and its
    // level rises linearly from 0 m at t = 0 to 1 m at t = 2 s (levelRate = +0.5 m/s).
    const risingLevel: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(
        0, 0.5, 0, 0,
        0.5, 0.5, 0, 0,
      ),
    };
    const stepLevel: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(
        0, 0, 0, 0,
        0.5, 0, 0, 0,
      ),
    };
    const link: AutoMoviePhysicsInfluencePreparing.ILink = {
      mass: 4,
      centre: zero,
      flow: { drag: 0, settles: 0.5 },
      moves: null,
      solids: [
        {
          kind: "sphere",
          id: "buoy",
          material: "wood",
          radius: 0.1,
          transform: { position: zero, rotation: still },
        },
      ],
    };
    const risingFluid: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = {
      ...base,
      type: "fluid",
      on: [0],
      surface: world,
      level: risingLevel,
      bounded: true,
      density: 1000,
      viscosity: 0,
      flow: zero,
    };
    const staticAtHalf: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = {
      ...base,
      type: "fluid",
      on: [0],
      surface: {
        type: "moves",
        move: { place: curve("place", [0, 0.5, 0]), attitude },
      },
      bounded: true,
      density: 1000,
      viscosity: 0,
      flow: zero,
    };
    const movingFrameAtHalf: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = {
      ...base,
      type: "fluid",
      on: [0],
      surface: {
        type: "moves",
        move: { place: curve("place", [0, 0, 0], [0, 0.5, 0]), attitude },
      },
      bounded: true,
      density: 1000,
      viscosity: 0,
      flow: zero,
    };

    const g: { readonly x: number; readonly y: number; readonly z: number } = { x: 0, y: -9.81, z: 0 };
    const prepRising = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [link] },
      laws: [risingFluid],
      gravity: g,
      interval,
      tolerance: 0.001,
    });
    const prepMovingFrame = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [link] },
      laws: [movingFrameAtHalf],
      gravity: g,
      interval,
      tolerance: 0.001,
    });
    const prepStaticHalf = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [link] },
      laws: [staticAtHalf],
      gravity: g,
      interval,
      tolerance: 0.001,
    });
    assert.ok(prepRising.success && prepMovingFrame.success && prepStaticHalf.success);

    const pose: Float64Array = Float64Array.of(0, 0.5, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const outDry: Float64Array = new Float64Array(6);
    const outHalf: Float64Array = new Float64Array(6);
    const outMoving: Float64Array = new Float64Array(6);
    const outStatic: Float64Array = new Float64Array(6);
    const outFull: Float64Array = new Float64Array(6);

    // At t = 0.2 s, level = 0.1 m < 0.4 m (ball bottom): dry -> 0 force.
    prepRising.value.read(0.2, pose, outDry);
    assert.equal(outDry[1], 0);

    // At t = 1.0 s, level = 0.5 m with rate +0.5 m/s: matches moving surface frame identically,
    // and differs from static y = 0.5 m due to vertical damping against rising water!
    prepRising.value.read(1.0, pose, outHalf);
    prepMovingFrame.value.read(1.0, pose, outMoving);
    prepStaticHalf.value.read(1.0, pose, outStatic);
    for (let k: number = 0; k < 6; ++k)
      assert.ok(Math.abs(outHalf[k]! - outMoving[k]!) < 1e-12, `axis ${k}: ${outHalf[k]} vs ${outMoving[k]}`);
    assert.ok(outHalf[1]! > outStatic[1]! + 1e-3, `rising surface must add upward damping (${outHalf[1]} vs ${outStatic[1]})`);

    // At t = 1.8 s, level = 0.9 m > 0.6 m (ball top): fully submerged -> exact rho * V * g.
    prepRising.value.read(1.8, pose, outFull);
    const expectedFull: number = 1000 * ((4 / 3) * Math.PI * 0.001) * 9.81;
    assert.ok(Math.abs(outFull[1]! - expectedFull) < 1e-9, `full buoyancy ${outFull[1]} vs ${expectedFull}`);

    // Discontinuous level jump registers in IReader.jumps.
    const prepJump = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [link] },
      laws: [{ ...risingFluid, level: stepLevel }],
      gravity: g,
      interval,
      tolerance: 0.001,
    });
    assert.ok(prepJump.success);
    assert.ok(prepJump.value.jumps.includes(1), `expected jump at t=1, got [${prepJump.value.jumps.join(", ")}]`);

    // Shared Geometry water query (#8829): prepares waves once with zero fluid simulation,
    // agrees with Physics wave surface and buoyancy depth across dry/partial/submerged states,
    // and keeps heeled-corridor wet lines horizontal in world Y.
    const sharedWaves = {
      type: "gerstner" as const,
      level: 0,
      waves: [
        { direction: { x: 1, y: 0, z: 0 }, amplitude: 0.05, length: 2 * Math.PI, steepness: 0, phase: 0 },
      ],
    };
    let preparedWaterWaves: number = 0;
    const sharedWater = AutoMovieGeometryEnvironment.prepareWaterQuery({
      waters: [
        {
          id: "canal",
          path: ["site", "water", "canal"],
          frame: { position: zero, rotation: still },
          levelAnchor: zero,
          restLevel: 0,
          bedDepth: 2,
          regionSpaceId: null,
          unbounded: true,
          bounds: {
            min: { x: -Infinity, y: -2, z: -Infinity },
            max: { x: Infinity, y: 2, z: Infinity },
          },
          waves: sharedWaves,
          flow: zero,
        },
      ],
      levelOverrides: new Map([["canal", (t: number) => 0.5 * t]]),
      prepareWaves,
      onWavesPrepared: () => {
        ++preparedWaterWaves;
      },
    });
    // Nobody has read the water yet, so its waves are not prepared.
    assert.equal(sharedWater.wavesPreparedCount, 0);

    const gStd: number = 9.80665;
    const waveSurface = AutoMoviePhysicsFluidWaves.prepare(sharedWaves, gStd);
    assert.equal(waveSurface.success, true);
    for (const second of [0.2, 1.0, 1.8]) {
      const envSample = sharedWater.surfaceAt(0.4, 0, second);
      assert.ok(envSample !== null && envSample.visible && !envSample.covered);
      const physLevel: number = 0.5 * second + waveSurface.value.at(0.4, 0, second).height;
      assert.ok(
        Math.abs(envSample.level - physLevel) < 1e-12,
        `t=${second}: env ${envSample.level} vs physics ${physLevel}`,
      );
    }

    const prepShared = AutoMoviePhysicsInfluencePreparing.prepare({
      body: { body: 0, links: [link] },
      laws: [{ ...risingFluid, waves: sharedWaves }],
      gravity: { x: 0, y: -gStd, z: 0 },
      interval,
      tolerance: 0.001,
    });
    assert.ok(prepShared.success);
    const outSharedDry = new Float64Array(6);
    const outSharedMid = new Float64Array(6);
    const outSharedFull = new Float64Array(6);
    // At t = 0.2 s, shared surface <= 0.15 m < 0.4 m (ball bottom) -> dry (0 buoyancy).
    assert.ok(sharedWater.surfaceAt(0, 0, 0.2)!.level < 0.4);
    prepShared.value.read(0.2, pose, outSharedDry);
    assert.equal(outSharedDry[1], 0);
    // At t = 1.0 s, shared surface straddles the ball around y = 0.5 m -> positive partial buoyancy.
    const midLevel: number = sharedWater.surfaceAt(0, 0, 1.0)!.level;
    assert.ok(midLevel > 0.4 && midLevel < 0.6);
    prepShared.value.read(1.0, pose, outSharedMid);
    const fullStdBuoyancy: number = 1000 * ((4 / 3) * Math.PI * 0.001) * gStd;
    assert.ok(outSharedMid[1]! > 0 && outSharedMid[1]! < fullStdBuoyancy * 2);
    // At t = 1.8 s, shared surface >= 0.85 m > 0.6 m (ball top) -> full rho * V * g buoyancy.
    assert.ok(sharedWater.surfaceAt(0, 0, 1.8)!.level > 0.6);
    prepShared.value.read(1.8, pose, outSharedFull);
    assert.ok(Math.abs(outSharedFull[1]! - fullStdBuoyancy) < 1e-9);
    // In a heeled place (15 deg roll around Z), Geometry wet line stays horizontal in world Y
    // while Physics buoyancy stays strictly vertical along -gravity.
    const heelHalf: number = (15 * Math.PI) / 360;
    const heeledFrame = {
      position: zero,
      rotation: { x: 0, y: 0, z: Math.sin(heelHalf), w: Math.cos(heelHalf) },
    };
    const wetLeft = sharedWater.localWetLineY("canal", -1, 0, heeledFrame, 1.8);
    const wetRight = sharedWater.localWetLineY("canal", 1, 0, heeledFrame, 1.8);
    assert.ok(wetLeft !== null && wetRight !== null && wetLeft > wetRight);
    assert.ok(Math.abs(outSharedFull[0]!) < 1e-12 && Math.abs(outSharedFull[2]!) < 1e-12);
    assert.deepEqual([sharedWater.wavesPreparedCount, preparedWaterWaves], [1, 1]);
    assert.deepEqual(sharedWater.faults, []);
  });

  test("never admits a wet segment above its limit on a packed sea or displaced wave", () => {
    const frame = { position: zero, rotation: still };
    const differences: { field: string; level: number; second: number; physics: number; geometry: number }[] = [];
    const portals = ["a", "b"].map((id) => ({
      id, spaceId: id, frame, width: 1, height: null, kind: "path" as const,
    }));
    const direction = { x: 1, y: 0, z: 0 };
    for (const field of [
      { type: "sea", seed: "bay", wind: { x: 6, y: 0, z: 0 }, shortest: 1, count: 16, choppiness: 0.5 },
      { type: "gerstner", waves: [{ direction, length: 2, amplitude: 0.125, steepness: 0.5, phase: 180 }] },
    ] as const) {
      for (const level of [0, 0.375, 0]) {
        const waves = { ...field, level };
        const surface = AutoMoviePhysicsFluidWaves.prepareWater({
          id: "bay", height: 1, depth: 2, waves,
          outline: { type: "polygon", vertices: [
            { x: 0.9, z: -1 }, { x: 1.1, z: -1 }, { x: 1.1, z: 1 }, { x: 0.9, z: 1 },
          ] },
          grade: { cut: 0.5, fill: 0.5 }, finish: { color: "#1E6091", material: "water" },
        }, 9.80665);
        assert.ok(surface.success);
        const query = AutoMovieGeometryEnvironment.prepareWaterQuery({ waters: [{
          id: "bay", path: ["parcel", "bay"], frame, waves,
          levelAnchor: { x: 1, y: 1, z: 0 }, restLevel: 1, bedDepth: 2,
          regionSpaceId: null, unbounded: false,
          bounds: { min: { x: 0.9, y: -1, z: -1 }, max: { x: 1.1, y: 1, z: 1 } },
        }], prepareWaves });
        for (const second of [0, 0.625]) {
          // A single wet interior witness suffices to rule out passage. A
          // sampled peak is never used to certify the rest of the segment.
          const witness: number = surface.value.frame(second)(1, 0).height;
          const geometry: number = query.surfaceAt(1, 0, second)!.level;
          // Each Eulerian inverse has a height allowance of 5e-5 times
          // the sum of amplitudes, independent of the water's rest level.
          if (!(Math.abs(geometry - witness) <= 2 * 5e-5 * surface.value.crest))
            differences.push({ field: field.type, level, second, physics: witness, geometry });
          const maxWaterDepth: number = witness - 0.001;
          assert.ok(maxWaterDepth > 0);
          for (const xs of [[0, 4], [4, 0], [0, 1, 4]] as const) {
            const point = (x: number) => ({ x, y: 0, z: 0 });
            const link: IAutoMovieEnvironmentRouteGraph.ILink = {
              connectorId: "way", length: 4, from: "a", to: "b", fixtureId: null,
              sections: [{
                kind: "level", width: 1, height: null, availableStart: null,
                surfaceId: null, spaceId: "parcel",
                points: [point(xs[0]), point(xs[1]), ...xs.slice(2).map(point)],
              }],
            };
            const route = AutoMovieGeometryEnvironment.planLinkRoute({
              graph: { portals, links: [link] }, from: "a", to: "b",
              fluidDepth: (section, edge) => query.fluidDepth(section, edge, second),
              body: {
                shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
                slope: 0, step: 0, gap: 0, maxWaterDepth,
              },
            });
            assert.equal(route.success, false);
            assert.deepEqual(route.errors.map((e) => [e.kind, e.bound]), [["depth", maxWaterDepth]]);
          }
        }
        assert.equal(query.wavesPreparedCount, 1);
      }
    }
    assert.deepEqual(differences, []);
  });

  test("finite water clips lift and drag at the selected bank, island and fixed bed", () => {
    const rectangle = (a: number, b: number, c: number, d: number) => [
      { x: a, y: b }, { x: a, y: d }, { x: c, y: d }, { x: c, y: b },
    ];
    const volume = {
      bedY: -1, outline: rectangle(-1, -0.5, 1, 0.5),
      holes: [rectangle(0.25, -0.25, 0.625, 0.25)],
    };
    const body = { body: 0, links: [{
      mass: 1, centre: zero, flow: { drag: 1, settles: 0 }, moves: null,
      solids: [{ kind: "box" as const, id: "float", material: "wood",
        halfExtents: { x: 0.125, y: 0.125, z: 0.125 },
        transform: { position: zero, rotation: still } }],
    }] };
    const observations: number[][] = [];
    for (const yaw of [false, true, false]) {
      const fluid: AutoMoviePhysicsInfluencePreparing.ILaw.IFluid = {
        ...base, type: "fluid", on: [0], bounded: true, volume,
        density: 64, viscosity: 0, flow: { x: 1, y: 0, z: 0 },
        surface: { type: "moves", move: {
          place: curve("place", [4, 1, 2]),
          attitude: yaw ? curve("attitude", [0, Math.SQRT1_2, 0, Math.SQRT1_2]) : attitude,
        } },
      };
      const rigid = AutoMoviePhysicsInfluencePreparing.prepare({
        body, laws: [fluid], gravity: { x: 0, y: -10, z: 0 }, interval, tolerance: 0.001,
      });
      assert.ok(rigid.success);
      const lift = (x: number, y: number, z: number): number => {
        const wrench = new Float64Array(6);
        rigid.value.read(0, Float64Array.of(x, y, z, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0), wrench);
        if (wrench[1] === 0) assert.deepEqual([...wrench], [0, 0, 0, 0, 0, 0]);
        return wrench[1]!;
      };
      observations.push([lift(4, 0, 2), lift(4, -2, 2), lift(4, 0, 2.8),
        lift(4, -1, 2), lift(4.5, 0, 2), lift(4, 0, 2.5), lift(4, 2, 2)]);
    }
    const straight = [10, 0, 0, 5, 0, 5, 0];
    assert.deepEqual(observations, [straight, [10, 0, 10, 5, 5, 10, 0], straight]);
  });

  test("uses occurrence axes for displaced water, buoyancy and camera depth after a seed edit and undo", () => {
    const rotation = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const frame = { position: { x: 10, y: 2, z: 4 }, rotation };
    const medium = { scattering: 0.2, absorption: 0.3, anisotropy: 0.5 };
    const flow = { x: 1, y: 0, z: 0 };
    const sea = {
      type: "sea" as const, seed: "bay", wind: { x: 6, y: 0, z: 0 },
      shortest: 1, count: 16, choppiness: 0.5, level: 0.375,
    };
    const levels: number[] = [];
    const mismatches: string[] = [];
    for (const waves of [sea, { ...sea, seed: "inlet" }, sea, {
      type: "gerstner" as const, level: 0.375,
      waves: [{ direction: flow, amplitude: 0.125, length: 2 * Math.PI, steepness: 0.5 }],
    }]) {
      const prepared = AutoMoviePhysicsFluidWaves.prepare(waves, 9.80665);
      assert.ok(prepared.success);
      const localX: number = waves.type === "gerstner" ? Math.PI / 2 - 0.5 : 1;
      const worldZ: number = 4 - localX;
      const level: number = 3 + prepared.value.at(localX, 0, 0).height;
      // The particle at pi/2 shifts by -0.5 m and has no vertical rise.
      if (waves.type === "gerstner")
        assert.ok(Math.abs(level - 3.375) <= 5e-5 * prepared.value.crest);
      const query = AutoMovieGeometryEnvironment.prepareWaterQuery({ waters: [{
        id: "east/water/bay", path: ["east", "water", "bay"], frame, waves, flow, medium,
        levelAnchor: { x: 10, y: 3, z: 4 }, restLevel: 3, bedDepth: 2,
        regionSpaceId: null, unbounded: false,
        bounds: { min: { x: 9, y: 1, z: 0 }, max: { x: 11, y: 3, z: 4 } },
      }], prepareWaves });
      const sample = query.surfaceAt(10, worldZ, 0, { waterId: "east/water/bay" });
      assert.ok(sample && Math.abs(sample.flow.z + 1) < 1e-12);
      levels.push(sample.level);
      if (!(Math.abs(sample.level - level) <= 2 * 5e-5 * prepared.value.crest))
        mismatches.push(`height ${sample.level} vs ${level}`);
      const rigid = AutoMoviePhysicsInfluencePreparing.prepare({
        body: { body: 0, links: [{
          mass: 1, centre: zero, flow: { drag: 0, settles: 0 }, moves: null,
          solids: [{ kind: "sphere", id: "float", material: "wood", radius: 0.001,
            transform: { position: zero, rotation: still } }],
        }] },
        laws: [{
          ...base, type: "fluid", on: [0], waves, flow, bounded: true, density: 1000, viscosity: 0,
          surface: { type: "moves", move: {
            place: curve("place", [10, 3, 4]),
            attitude: curve("attitude", [0, rotation.y, 0, rotation.w]),
          } },
        }],
        gravity: { x: 0, y: -9.80665, z: 0 }, interval, tolerance: 0.0001,
      });
      assert.ok(rigid.success);
      for (const wet of [true, false]) {
        const y: number = level + (wet ? -0.01 : 0.01);
        const force = new Float64Array(6);
        rigid.value.read(0, Float64Array.of(10, y, worldZ, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0), force);
        assert.equal(force[1]! > 0, wet);
        if ((query.mediumAt({ x: 10, y, z: worldZ }) !== null) !== wet)
          mismatches.push(`medium at ${y}, wet=${wet}`);
      }
      assert.equal(query.mediumAt({ x: 10, y: 0.99, z: worldZ }), null);
      assert.equal(query.wavesPreparedCount, 1);
    }
    assert.equal(levels[0], levels[2]);
    assert.deepEqual(mismatches, []);
    assert.notEqual(levels[0], levels[1]);
  });

  test("propagates successful wind-limiting sea warnings from prepareWaveFrame into measured warnings", (): void => {
    const ball = { kind: "sphere", id: "float", material: "wood", radius: 0.1, transform: { position: zero, rotation: still } } as const;
    const sea = (choppiness: number): AutoMoviePhysicsInfluenceMeasuring.IProps => ({
        bodies: [{ body: 0, links: [{ mass: 2, centre: zero, solids: [ball], flow: { drag: 0.5, settles: 0.5 }, moves: null }] }],
        roots: [{ place: curve("place", [0, 0, 0]), attitude }],
        laws: [{
          ...base,
          type: "fluid",
          on: [0],
          surface: world,
          bounded: true,
          density: 1000,
          viscosity: 0.001,
          flow: zero,
          waves: {
            type: "sea",
            seed: "wind-warn",
            level: 0,
            wind: { x: 0, y: 0, z: 12 },
            shortest: 0.3,
            count: 16,
            choppiness,
          },
        }],
        gravity: { x: 0, y: -9.80665, z: 0 },
        interval,
        tolerance: 0.001,
      });
    const limited = AutoMoviePhysicsInfluenceMeasuring.measure(sea(1));
    const calm = AutoMoviePhysicsInfluenceMeasuring.measure(sea(0.01));
    const findings: string = JSON.stringify([limited.warnings, calm.warnings]);
    assert.equal(limited.success, true);
    assert.equal(limited.warnings?.length, 1, findings);
    assert.equal(limited.warnings![0]!.severity, "warning");
    assert.ok(
      limited.warnings![0]!.reason.includes("Statement 7") &&
        limited.warnings![0]!.reason.includes("fold over"),
    );
    // Positive nonzero choppiness below the wind-limiting cap produces zero warnings.
    assert.equal(calm.success, true);
    assert.equal(calm.warnings?.length ?? 0, 0, findings);
    // Compare to direct readings of the law between cubic nodes. Neither
    // the fit nor the entry search supplies these readings.
    for (const [number, result] of [limited, calm].entries()) {
      const props = sea(number === 0 ? 1 : 0.01);
      const { law } = prepareInfluences("sea", props, [], 0, undefined, undefined,
        (error) => { throw error; }).influences[0]!;
      const links = [Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0)];
      const { force, moment } = result.value.applied[0]!;
      const fit = new Float64Array(3);
      const load = new Float64Array(6);
      const tolerance: number = props.tolerance * 2 * 9.80665;
      let above: boolean = law.entry!.read(0, links) > 0;
      let entered: boolean = false;
      for (let k: number = 0; k < 257; ++k) {
        const second: number = (2 * k + 1) / 257;
        load.fill(0);
        law.act(second, links, load);
        const height: number = law.entry!.read(second, links);
        if (above && height < 0) entered = true;
        above = height > 0;
        for (const [group, curve] of [force, moment].entries()) {
          AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", fit);
          let square: number = 0;
          for (let axis: number = 0; axis < 3; ++axis) {
            const error: number = fit[axis]! - load[3 * group + axis]!;
            square += error * error;
          }
          assert.ok(Math.sqrt(square) <= tolerance * (group === 0 ? 1 : ball.radius), `group ${group} at ${second}`);
        }
      }
      assert.equal(result.value.entered.length > 0, entered);
    }
  });

  test("skips carrier copies on wave-free flow points and skips link placement when no influence acts (IF2, IF5)", (): void => {
    // IF2: wave-free readFlowPoints shares the read-only carrier plane across all 8 corners
    // (0 carrier copies) while matching a waved reader with zero perturbation bit-for-bit.
    const frames: Float64Array = Float64Array.of(
      0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0,
    );
    const carrier: Float64Array = Float64Array.of(
      0, 0.05, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0,
    );
    const solid = {
      link: 0,
      centre: zero,
      axes: [
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 1, z: 0 },
        { x: 0, y: 0, z: 1 },
      ] as const,
      half: [0.1, 0.1, 0.1] as const,
      shown: [0.04, 0.04, 0.04] as const,
      volume: 0.008,
    };
    const noopRead = (): null => null;
    const plainPoints = readFlowPoints(solid, frames, 0, carrier, { read: noopRead, wave: null }, 0);
    const wavedPoints = readFlowPoints(solid, frames, 0, carrier, { read: noopRead, wave: () => undefined }, 0);
    assert.equal(plainPoints.length, 8);
    for (let i: number = 0; i < 8; ++i) {
      assert.equal(plainPoints[i]!.surface, carrier);
      assert.notEqual(wavedPoints[i]!.surface, carrier);
      assert.equal(plainPoints[i]!.height, wavedPoints[i]!.height);
      assert.equal(plainPoints[i]!.share, wavedPoints[i]!.share);
      assert.equal(plainPoints[i]!.span, wavedPoints[i]!.span);
    }

    // Reusing caller-provided scratch eliminates Float64Array allocations on waved flow reads.
    const scratch: ReturnType<typeof readFlowPoints>[number][] = [];
    readFlowPoints(solid, frames, 0, carrier, { read: noopRead, wave: () => undefined }, 0, scratch);
    const OrigF64 = Float64Array;
    let scratchAllocs = 0;
    try {
      globalThis.Float64Array = new Proxy(OrigF64, {
        construct(target, args) {
          ++scratchAllocs;
          return Reflect.construct(target, args);
        },
      });
      const reused = readFlowPoints(solid, frames, 0, carrier, { read: noopRead, wave: () => undefined }, 0, scratch);
      for (let i: number = 0; i < 8; ++i) {
        assert.equal(reused[i]!.height, wavedPoints[i]!.height);
        assert.equal(reused[i]!.share, wavedPoints[i]!.share);
        assert.equal(reused[i]!.span, wavedPoints[i]!.span);
      }
    } finally {
      globalThis.Float64Array = OrigF64;
    }
    assert.equal(scratchAllocs, 0);

    // Shared IFrameTold frames in measure() are read once per probe when referenced by both at and in.
    let sharedToldCalls = 0;
    let distinctToldCalls = 0;
    const makeTold = (bump: () => void): AutoMoviePhysicsInfluencePreparing.IFrameTold => ({
      type: "told",
      read: (_, out) => {
        bump();
        out.fill(0);
        out[3] = out[7] = out[11] = 1;
      },
    });
    const sharedTold = makeTold(() => ++sharedToldCalls);
    const sharedAt: AutoMoviePhysicsInfluencePreparing.IFrameMade = {
      type: "made",
      at: { position: zero, rotation: still },
      members: [{ frame: end, weight: 0.5 }, { frame: sharedTold, weight: 0.5 }],
    };
    const distinctAt: AutoMoviePhysicsInfluencePreparing.IFrameMade = {
      type: "made",
      at: { position: zero, rotation: still },
      members: [{ frame: end, weight: 0.5 }, { frame: makeTold(() => ++distinctToldCalls), weight: 0.5 }],
    };
    measure({ ...base, type: "force", at: sharedAt, in: sharedTold, force: { x: 2, y: 0, z: 0 }, moment: null }, 0);
    measure({
      ...base, type: "force",
      at: distinctAt,
      in: makeTold(() => ++distinctToldCalls),
      force: { x: 2, y: 0, z: 0 }, moment: null,
    }, 0);
    assert.ok(sharedToldCalls > 0);
    assert.equal(distinctToldCalls, 2 * sharedToldCalls);

    // IF5: createReader.read skips root/link placement on inactive seconds at N = 8 and N = 16 links.
    const pose: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0);
    const out: Float64Array = new Float64Array(6);
    for (const linkCount of [8, 16]) {
      let moveReads: number = 0;
      const basePlace = curve("place", [0, 0, 0]);
      const links: AutoMoviePhysicsInfluencePreparing.ILink[] = Array.from(
        { length: linkCount },
        (_, idx) => ({
          mass: 1,
          centre: zero,
          solids: [],
          flow: null,
          moves: idx === 0
            ? null
            : {
                place: Object.defineProperty({ ...basePlace }, "coefficients", {
                  get: () => {
                    ++moveReads;
                    return basePlace.coefficients;
                  },
                }),
                attitude,
              },
        }),
      );
      const prep = AutoMoviePhysicsInfluencePreparing.prepare({
        body: { body: 0, links },
        laws: [
          {
            statement: 11,
            during: { start: 1, end: 2 },
            size: null,
            type: "field",
            on: [0],
            in: world,
            even: { x: 2, y: 0, z: 0 },
            central: 0,
          },
        ],
        gravity: { x: 0, y: -9.81, z: 0 },
        interval,
        tolerance: 0.001,
      });
      assert.ok(prep.success);
      moveReads = 0;
      out.fill(99);
      prep.value.read(0.5, pose, out);
      assert.deepEqual([...out], [0, 0, 0, 0, 0, 0]);
      assert.equal(moveReads, 0, `linkCount=${linkCount}: inactive read must place 0 links, got ${moveReads}`);
      prep.value.read(1.5, pose, out);
      assert.ok(Math.abs(out[0]! - 2 * linkCount) < 1e-12);
      assert.ok(moveReads >= linkCount - 1, `linkCount=${linkCount}: active read must place moving links`);
    }
  });
});
