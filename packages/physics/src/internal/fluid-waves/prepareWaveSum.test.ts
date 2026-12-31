import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const directed = vi.hoisted(() => {
  const state = { calls: 0 };
  const geometry = import("@automovie/geometry");
  const wrap = <Args extends readonly unknown[], Result>(
    fn: (...args: Args) => Result,
  ): (...args: Args) => Result => (...args: Args): Result => {
    ++state.calls;
    return fn(...args);
  };
  return { state, geometry, wrap };
});
vi.mock("../clearance/lowerSum", async () => {
  const { AutoMovieGeometryBinary64Operations: operations } = await directed.geometry;
  return { lowerSum: directed.wrap(operations.lowerSum) };
});
vi.mock("../clearance/upperSum", async () => {
  const { AutoMovieGeometryBinary64Operations: operations } = await directed.geometry;
  return { upperSum: directed.wrap(operations.upperSum) };
});
vi.mock("../clearance/upperProduct", async () => {
  const { AutoMovieGeometryBinary64Operations: operations } = await directed.geometry;
  return { upperProduct: directed.wrap(operations.upperProduct) };
});
vi.mock("../clearance/upperDiv", async () => {
  const { AutoMovieGeometryBinary64Operations: operations } = await directed.geometry;
  return { upperDiv: directed.wrap(operations.upperDiv) };
});
vi.mock("./lowerProduct", async () => {
  const { AutoMovieGeometryBinary64Operations: operations } = await directed.geometry;
  return { lowerProduct: directed.wrap(operations.lowerProduct) };
});
vi.mock("./lowerDiv", async () => {
  const { AutoMovieGeometryBinary64Operations: operations } = await directed.geometry;
  return { lowerDiv: directed.wrap(operations.lowerDiv) };
});

import { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import type { IPackedWaveTable } from "./IPackedWaveTable";
import { encloseTrigError } from "./encloseTrigError";
import { prepareWaveSum } from "./prepareWaveSum";
import { screenTrigCosineError } from "./screenTrigCosineError";

/** One row of a wave table. */
interface IWave {
  readonly amplitude: number;
  readonly kx: number;
  readonly kz: number;
  readonly phase: number;
  readonly frequency: number;
  readonly shiftX: number;
  readonly shiftZ: number;
  readonly slopeX: number;
  readonly slopeZ: number;
  readonly riseRate: number;
  readonly travelX: number;
  readonly travelZ: number;
}

function wave(partial: Partial<IWave>): IWave {
  return {
    amplitude: 0,
    kx: 0,
    kz: 0,
    phase: 0,
    frequency: 0,
    shiftX: 0,
    shiftZ: 0,
    slopeX: 0,
    slopeZ: 0,
    riseRate: 0,
    travelX: 0,
    travelZ: 0,
    ...partial,
  };
}

/** A new table of the waves, since a surface owns the one it is given and scales its slopes. */
function pack(...waves: readonly IWave[]): IPackedWaveTable {
  const column = (key: keyof IWave): Float64Array => Float64Array.from(waves, (one) => one[key]);
  return {
    count: waves.length,
    ampArr: column("amplitude"),
    kxArr: column("kx"),
    kzArr: column("kz"),
    phaseArr: column("phase"),
    freqArr: column("frequency"),
    shiftXArr: column("shiftX"),
    shiftZArr: column("shiftZ"),
    slopeXArr: column("slopeX"),
    slopeZArr: column("slopeZ"),
    riseRateArr: column("riseRate"),
    travelXArr: column("travelX"),
    travelZArr: column("travelZ"),
  };
}

/** The same column, which tells each read or write of one of its numbers. */
function watch(column: Float64Array, touch: { readonly read?: () => void; readonly write?: () => void }): Float64Array {
  const isPlace = (key: string | symbol): boolean => typeof key === "string" && /^\d+$/.test(key);
  return new Proxy(column, {
    get(target, key) {
      if (isPlace(key)) touch.read?.();
      return Reflect.get(target, key, target);
    },
    set(target, key, value) {
      if (isPlace(key)) touch.write?.();
      return Reflect.set(target, key, value, target);
    },
  });
}

function close(actual: number, expected: number, tolerance: number): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected}`);
}

function closeVector(actual: IAutoMovieVector3, expected: IAutoMovieVector3, tolerance: number): void {
  close(actual.x, expected.x, tolerance);
  close(actual.y, expected.y, tolerance);
  close(actual.z, expected.z, tolerance);
}

/** h = 0.5 + cos(x - 2t): a = 1, k = 1 along +X, ω = 2, no displacement. */
const flat: IWave = wave({ amplitude: 1, kx: 1, frequency: 2, slopeX: 1, riseRate: 2 });

test.each([8, 16])("reads the shifts of %i waves once for reach, displacement and all readers", (count): void => {
  let reads = 0;
  const shifts = (): Float64Array => watch(new Float64Array(count), { read: () => { ++reads; } });
  const table = (): IPackedWaveTable => ({
    ...pack(...Array.from({ length: count }, () => flat)), shiftXArr: shifts(), shiftZArr: shifts(),
  });
  const surface = prepareWaveSum(0, count, 0, 1, table());
  const fixed = prepareWaveSum(0, count, 0, 1, table(), 0);
  const position = new Float64Array(3);
  const plan = surface.lagrangian([0, 0]);
  for (const t of [0, 0.25]) {
    assert.deepEqual(surface.particle(0, 0, t), fixed.particle(0, 0, t));
    plan(t).sampleInto(0, position);
    assert.equal(position[1], surface.ground(t).height(0, 0));
  }
  assert.equal(surface.reach, 0);
  assert.equal(reads, 4 * count);
  for (const t of [0, 0.25]) assert.deepEqual(surface.at(0, 0, t), fixed.at(0, 0, t));
});

test.each([8, 16])("forward reads skip %i flat shift pairs but retain signed zero and exact replay", (count): void => {
  let reads: number = 0;
  const column = (value: number): Float64Array => new Float64Array(count).fill(value);
  const shifts = (value: number): Float64Array => watch(column(value), { read: () => { ++reads; } });
  const sea = (level: number, displacement: number): AutoMoviePhysicsFluidWaves.IPrepared => {
    const table: IPackedWaveTable = {
      count,
      ampArr: column(1 / count),
      kxArr: column(1),
      kzArr: column(0),
      phaseArr: column(0),
      freqArr: column(1),
      shiftXArr: shifts(displacement / count),
      shiftZArr: shifts(0),
      slopeXArr: column(1 / count),
      slopeZArr: column(0),
      riseRateArr: column(1 / count),
      travelXArr: column(displacement / count),
      travelZArr: column(0),
    };
    return prepareWaveSum(level, 1, displacement, 1, table);
  };
  for (const displacement of [0, 0.25]) {
    reads = 0;
    const surface = sea(0, displacement);
    assert.equal(reads, 2 * count);
    const x: number = Math.PI / 2;
    const frame = surface.lagrangian([x, 2])(0);
    const position: Float64Array = new Float64Array(3);
    const normal: Float64Array = new Float64Array(3);
    reads = 0;
    const point = surface.particle(x, 2, 0);
    closeVector(point, { x: x - displacement, y: 0, z: 2 }, 1e-14);
    frame.sampleInto(0, position);
    assert.deepEqual([...position], [point.x, point.y, point.z]);
    frame.sampleInto(0, position, 0, normal);
    assert.deepEqual([...position], [point.x, point.y, point.z]);
    close(normal[0]!, Math.SQRT1_2, 1e-14);
    close(normal[1]!, Math.SQRT1_2, 1e-14);
    close(normal[2]!, 0, 1e-14);
    if (displacement === 0) assert.equal(reads, 0);
    else assert.ok(reads > 0 && reads <= 6 * count);
    assert.deepEqual(surface.particle(x, 2, 0), point);
  }
  const flatSea = sea(0, 0);
  assert.ok(Object.is(flatSea.particle(-0, 2, 0).x, -0));
  assert.ok(Object.is(flatSea.particle(-0, 2, Math.PI / 2).x, 0));
  const high = sea(18_014_398_509_481_984, 0);
  const position: Float64Array = Float64Array.of(1, 2, 3);
  const frame = high.lagrangian([0, 2])(0);
  reads = 0;
  assert.throws(() => high.particle(0, 2, 0), RangeError);
  assert.throws(() => frame.sampleInto(0, position), RangeError);
  assert.deepEqual([...position], [1, 2, 3]);
  assert.ok(reads > 0);
});

test("still ground refuses unrepresentable heights for independent normal reads too", () => {
  for (const level of [Infinity, -Infinity]) {
    const ground = prepareWaveSum(level, 0, 0, 0, null).ground(0);
    assert.throws(() => ground.height(1, 2), RangeError);
    assert.throws(() => ground.sample!(1, 2), RangeError);
    assert.throws(() => ground.normal!(1, 2), RangeError);
  }
  assert.deepEqual(prepareWaveSum(3, 0, 0, 0, null).ground(0).normal!(1, 2), { x: 0, y: 1, z: 0 });
});

test("reads an undisplaced wave in closed form", () => {
  const surface = prepareWaveSum(0.5, 1, 0, 1, pack(flat));
  assert.equal(surface.crest, 1);
  assert.deepEqual(surface.at(0, 0, 0), {
    height: 1.5,
    normal: { x: 0, y: 1, z: 0 },
    velocity: { x: 0, y: 0, z: 0 },
  });
  // At kx = π/2: dh/dx = -1, so the normal is (1, 1, 0) / √2; ∂h/∂t = 2.
  const quarter = surface.at(Math.PI / 2, 0, 0);
  close(quarter.height, 0.5, 1e-15);
  closeVector(quarter.normal, { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }, 1e-15);
  closeVector(quarter.velocity, { x: 0, y: 2, z: 0 }, 1e-15);
  // At t = π/4 the phase is -π/2 at the origin: the slope and rise flip.
  const later = surface.at(0, 0, Math.PI / 4);
  closeVector(later.normal, { x: -Math.SQRT1_2, y: Math.SQRT1_2, z: 0 }, 1e-15);
  closeVector(later.velocity, { x: 0, y: -2, z: 0 }, 1e-15);
});

test("follows an undisplaced particle straight up and down", () => {
  const surface = prepareWaveSum(0.5, 1, 0, 1, pack(flat));
  closeVector(surface.particle(3, -2, 0), { x: 3, y: 0.5 + AutoMovieGeometryMath.cos(3), z: -2 }, 1e-15);
});

/** A trochoid with steepness 0.5, k = 1, a = 0.25 along +X, ω = 1. */
const trochoid: IWave = wave({
  amplitude: 0.25,
  kx: 1,
  frequency: 1,
  shiftX: 0.5,
  slopeX: 0.25,
  riseRate: 0.25,
  travelX: 0.5,
});

test("inverts the displacement to read the surface above a moved particle", () => {
  const surface = prepareWaveSum(0, 0.25, 0.5, 1, pack(trochoid));
  // The particle at rest x0 = π/3 sits at X = π/3 - √3/4, height a/2.
  const particle = surface.particle(Math.PI / 3, 0, 0);
  closeVector(particle, { x: Math.PI / 3 - Math.sqrt(3) / 4, y: 0.125, z: 0 }, 1e-15);
  // Tangent (1 - s cos θ, -a sin θ) gives slope -(√3/8) / 0.75 there.
  const slope: number = -(Math.sqrt(3) / 8) / 0.75;
  const norm: number = AutoMovieGeometryMath.hypot(slope, 1);
  // The inverse resolves rest x to 0.5 * 0.001 m, so a·k·5e-4 bounds the height.
  const sample = surface.at(particle.x, 0, 0);
  close(sample.height, 0.125, 1.25e-4);
  closeVector(sample.normal, { x: -slope / norm, y: 1 / norm, z: 0 }, 1e-3);
  const ground = surface.ground(0);
  close(ground.height(particle.x, 0), 0.125, 1.25e-4);
  assert.ok(ground.sample !== undefined && ground.normal !== undefined);
  assert.deepEqual(ground.sample(particle.x, 0), { height: sample.height, normal: sample.normal });
  assert.deepEqual(ground.normal(particle.x, 0), sample.normal);
});

/** The X of the trochoid particle at rest `x0` and second `t`, beside its exact height `0.25 cos(x0 - t)`. */
function trochoidAt(x0: number, t: number): { readonly x: number; readonly height: number } {
  return { x: x0 - 0.5 * Math.sin(x0 - t), height: 0.25 * Math.cos(x0 - t) };
}

test("series reads a declared path as `at` does, in any declared order", () => {
  const surface = prepareWaveSum(0, 0.25, 0.5, 1, pack(trochoid));
  // Close places, a repeated one, an abrupt jump of several radians and another second.
  const stated: readonly (readonly [number, number])[] = [
    [1.5, 0], [1.501, 0], [1.501, 0], [1.502, 0], [6.2, 0], [1.5, 0.001], [1.5, 2.5],
  ];
  const triples = (order: readonly number[]): number[] =>
    order.flatMap((k) => [trochoidAt(...stated[k]!).x, 0, stated[k]![1]]);
  const forward: number[] = stated.map((_, k) => k);
  const shuffled: readonly number[] = [4, 2, 6, 0, 5, 3, 1];
  const samples = surface.series(triples(forward));
  const reordered = surface.series(triples(shuffled));
  assert.equal(samples.length, stated.length);
  shuffled.forEach((k, place) => assert.deepEqual(reordered[place], samples[k]));
  stated.forEach(([x0, t], k) => {
    const truth = trochoidAt(x0, t);
    const single = surface.at(truth.x, 0, t);
    // Each read resolves rest x to 5e-4 m, so a·k·5e-4 bounds its height.
    close(samples[k]!.height, truth.height, 1.25e-4);
    close(samples[k]!.height, single.height, 2.5e-4);
    closeVector(samples[k]!.normal, single.normal, 2e-3);
  });
  // A path of one place is the single read itself.
  const lone = trochoidAt(2, 0.5);
  assert.deepEqual(surface.series([lone.x, 0, 0.5]), [surface.at(lone.x, 0, 0.5)]);
  assert.deepEqual(surface.series([]), []);
  assert.throws(() => surface.series([0, 0]), RangeError);
});

test("series restarts near a singular map and still meets the surface", () => {
  // shiftX * kx = 0.99 leaves J_xx = 0.01 at the crest, where a predicted start is poorly scaled.
  const sharp: IWave = wave({ amplitude: 0.25, kx: 1, frequency: 1, shiftX: 0.99, slopeX: 0.25, riseRate: 0.25, travelX: 0.99 });
  const surface = prepareWaveSum(0, 0.25, 0.99, 1, pack(sharp));
  const rests: readonly number[] = [-0.3, -0.05, 0, 0.05, 0.3, 1.2];
  const path: number[] = rests.flatMap((x0) => [x0 - 0.99 * Math.sin(x0), 0, 0]);
  const samples = surface.series(path);
  rests.forEach((_, k) => {
    const single = surface.at(path[3 * k]!, 0, 0);
    close(samples[k]!.height, single.height, 2.5e-4);
    closeVector(samples[k]!.normal, single.normal, 0.02);
  });
});

test.each([32, 64])("series turns the waves fewer times than %i separate reads of a smooth path", (count): void => {
  let reads = 0;
  const table: IPackedWaveTable = {
    ...pack(trochoid),
    shiftXArr: watch(Float64Array.of(0.5), { read: () => { ++reads; } }),
  };
  const surface = prepareWaveSum(0, 0.25, 0.5, 1, table);
  const xs: readonly number[] = Array.from({ length: count }, (_, k) => trochoidAt(1.5 + 0.002 * k, 0).x);
  reads = 0;
  for (const x of xs) surface.at(x, 0, 0);
  const separate: number = reads;
  reads = 0;
  surface.series(xs.flatMap((x) => [x, 0, 0]));
  // Each read after the first turns once to predict and once per evaluation.
  assert.ok(reads < separate, `${reads} of ${separate}`);
});

test("still water answers a declared path and refuses a partial place", () => {
  const still = prepareWaveSum(2, 0, 0, 0, null);
  assert.deepEqual(still.series([0, 0, 0, 5, 5, 1]), [still.at(0, 0, 0), still.at(5, 5, 1)]);
  assert.throws(() => still.series([0, 0]), RangeError);
});

test("throws on an unrepresentable phase, particle, normal or inverse", () => {
  assert.throws(() => prepareWaveSum(0, 1, 0, 1, pack(flat)).at(0, 0, Number.MAX_VALUE), {
    message: "The fluid wave phase is unrepresentable.",
  });
  // sin(π/2) = 1 shifts -1e308 by another -1e308.
  const pushed = wave({ phase: Math.PI / 2, shiftX: 1e308 });
  assert.throws(() => prepareWaveSum(0, 0, 0, 1, pack(pushed)).particle(-1e308, 0, 0), {
    message: "The fluid particle position is unrepresentable.",
  });
  // At the crest J_xx = 1 - shiftX * kx * cos 0 = 1 - 2 < 0 turns the normal downward.
  const folded = wave({ shiftX: 1, kx: 2 });
  assert.throws(() => prepareWaveSum(0, 0, 0, 2, pack(folded)).at(0, 0, 0), {
    message: "The upward fluid surface normal is unrepresentable.",
  });
  // A residual sin(π/4) with determinant 1 - 4 cos(π/4) < 0 stops the Newton search.
  const singular = wave({ phase: Math.PI / 4, shiftX: 1, kx: 4 });
  assert.throws(() => prepareWaveSum(0, 0, 0, 4, pack(singular)).at(0, 0, 0), {
    message:
      "The fluid surface inverse could not resolve the rest coordinates and the wave phase.",
  });
});

test("writes a point that its buffer can hold and nothing of any other", () => {
  // 1e40 metres lie within binary64 and beyond the 3.4e38 of binary32, along either plan axis and in height.
  const stillWater = wave({ amplitude: 0 });
  const cases: [number, number, number][] = [[1e40, 0, 0], [0, 1e40, 0], [0, 0, 1e40]];
  for (const [x, level, z] of cases) {
    const { sampleInto } = prepareWaveSum(level, 0, 0, 1, pack(stillWater)).lagrangian([x, z])(0);
    for (const normals of [false, true]) {
      const wide = new Float64Array(3);
      sampleInto(0, wide, 0, normals ? new Float64Array(3) : null);
      assert.deepEqual([...wide], [x, level, z]);
      const narrow = new Float32Array(3).fill(7);
      const normal = new Float32Array(3).fill(7);
      assert.throws(() => sampleInto(0, narrow, 0, normals ? normal : null), {
        message: "The fluid particle position is unrepresentable.",
      });
      assert.deepEqual([...narrow, ...normal], [7, 7, 7, 7, 7, 7]);
    }
  }
  // When level = 1e40 erases a 1 m wave amplitude (loss 1 m >> 0.005 m), binary64 also refuses atomically.
  const unitWave = wave({ amplitude: 1 });
  const { sampleInto: lostHeight } = prepareWaveSum(1e40, 1, 0, 1, pack(unitWave)).lagrangian([0, 0])(0);
  const wideSentinel = new Float64Array(3).fill(7);
  assert.throws(() => lostHeight(0, wideSentinel, 0, null), {
    message: "The fluid particle position is unrepresentable.",
  });
  assert.deepEqual([...wideSentinel], [7, 7, 7]);
});

test("lagrangian(plan)(t).sampleInto matches particle position, analytical surface normal, and reach bound", () => {
  const surface = prepareWaveSum(0, 0.25, 0.5, 1, pack(trochoid), 0.5);
  assert.equal(surface.reach, 0.5);
  const pos = new Float64Array(6);
  const norm = new Float64Array(6);
  const x0: number = Math.PI / 3;
  const z0: number = -0.7;
  surface.lagrangian([2, 5, x0, z0])(0.4).sampleInto(1, pos, 3, norm, 3);
  const expectedPt = surface.particle(x0, z0, 0.4);
  close(pos[3]!, expectedPt.x, 1e-15);
  close(pos[4]!, expectedPt.y, 1e-15);
  close(pos[5]!, expectedPt.z, 1e-15);
  const eulerian = surface.at(expectedPt.x, expectedPt.z, 0.4);
  closeVector({ x: norm[3]!, y: norm[4]!, z: norm[5]! }, eulerian.normal, 1e-3);

  // Wind sea prepared through the public AutoMoviePhysicsFluidWaves API exposes reach and lagrangian().
  const sea = AutoMoviePhysicsFluidWaves.prepare(
    {
      type: "sea",
      level: 0.2,
      wind: { x: 6, y: 0, z: 2 },
      shortest: 0.5,
      count: 16,
      choppiness: 0.6,
      seed: "wave-test",
    },
    9.81,
  );
  assert.ok(sea.success);
  assert.ok(sea.value.reach > 0 && sea.value.crest > 0);
  const seaPos = new Float32Array(3);
  const seaNorm = new Float32Array(3);
  sea.value.lagrangian([1.5, -2.0])(1.25).sampleInto(0, seaPos, 0, seaNorm, 0);
  const seaPt = sea.value.particle(1.5, -2.0, 1.25);
  close(seaPos[0]!, seaPt.x, 1e-5);
  close(seaPos[1]!, seaPt.y, 1e-5);
  close(seaPos[2]!, seaPt.z, 1e-5);
  assert.ok(seaNorm[1]! > 0 && Math.abs(AutoMovieGeometryMath.hypot(seaNorm[0]!, seaNorm[1]!, seaNorm[2]!) - 1) < 1e-5);
});

test("turns the angle of a wave at a rest place once, however many seconds are drawn", () => {
  let phases = 0;
  let frequencies = 0;
  const table = pack(flat, trochoid, wave({ amplitude: 0.1, kz: 2, frequency: 3, slopeZ: 0.2 }));
  const plan = Array.from({ length: 40 }, (_, i): number => 0.3 * i);
  const surface = prepareWaveSum(0, 1.35, 0.5, 2, {
    ...table,
    phaseArr: watch(table.phaseArr, { read: () => { ++phases; } }),
    freqArr: watch(table.freqArr, { read: () => { ++frequencies; } }),
  });
  phases = frequencies = 0;
  const at = surface.lagrangian(plan);
  // The angle of a place takes the phase of the wave, and that of a second its frequency.
  assert.deepEqual([phases, frequencies], [20 * 3, 0]);
  const position = new Float64Array(3);
  const normal = new Float64Array(3);
  const { sin, cos, hypot } = AutoMovieGeometryMath;
  for (const second of [1.5, 0, 1, 0.5]) {
    phases = frequencies = 0;
    const frame = at(second);
    assert.deepEqual([phases, frequencies], [0, 3]);
    for (let place = 0; place < 20; ++place) {
      const x = plan[2 * place]!;
      const z = plan[2 * place + 1]!;
      const a = x - 2 * second;
      const b = x - second;
      const c = 2 * z - 3 * second;
      frame.sampleInto(place, position, 0, normal, 0);
      close(position[0]!, x - 0.5 * sin(b), 2e-15);
      close(position[1]!, cos(a) + 0.25 * cos(b) + 0.1 * cos(c), 2e-15);
      close(position[2]!, z, 0);
      // The trochoid compresses X by dX/dx. Z remains a world coordinate.
      const nx = (sin(a) + 0.25 * sin(b)) / (1 - 0.5 * cos(b));
      const nz = 0.2 * sin(c);
      const length = hypot(nx, 1, nz);
      closeVector({ x: normal[0]!, y: normal[1]!, z: normal[2]! },
        { x: nx / length, y: 1 / length, z: nz / length }, 2e-15);
    }
    // At second 0 the crest above the first place is proved from the phases themselves.
    if (second !== 0) assert.deepEqual([phases, frequencies], [0, 3]);
    // The same places as single particles turn the angle of every wave again.
    phases = 0;
    for (let place = 0; place < 20; ++place)
      surface.particle(plan[2 * place]!, plan[2 * place + 1]!, second);
    assert.ok(phases >= 20 * 3);
  }
  plan[0] = Math.PI / 2;
  surface.lagrangian(plan)(0).sampleInto(0, position);
  close(position[0]!, Math.PI / 2 - 0.5, 1e-15);
  at(0).sampleInto(0, position);
  assert.equal(position[0], 0);
});

test("combined sine-cosine evaluation preserves Object.is bit identity across flat, displaced, particle and lagrangian reads", () => {
  const { sin, cos, hypot } = AutoMovieGeometryMath;
  const level: number = 0.3;
  // 1. Flat (sampleFlat) + particle bit identity.
  const flatWave: IWave = wave({
    amplitude: 0.4,
    kx: 1.3,
    kz: -0.7,
    phase: 0.25,
    frequency: 1.8,
    slopeX: 0.52,
    slopeZ: -0.28,
    riseRate: 0.72,
    travelX: 0.3,
    travelZ: -0.15,
  });
  const flatSurface = prepareWaveSum(level, 0.4, 0, 1.5, pack(flatWave));
  const fx: number = 1.7;
  const fz: number = -2.3;
  const ft: number = 0.65;
  const flatSample = flatSurface.at(fx, fz, ft);
  const fAngle: number = flatWave.kx * fx + flatWave.kz * fz + (flatWave.phase - flatWave.frequency * ft);
  const fSin: number = sin(fAngle);
  const fCos: number = cos(fAngle);
  assert.ok(Object.is(flatSample.height, level + flatWave.amplitude * fCos));
  assert.ok(Object.is(flatSample.velocity.x, flatWave.travelX * fCos));
  assert.ok(Object.is(flatSample.velocity.y, flatWave.riseRate * fSin));
  assert.ok(Object.is(flatSample.velocity.z, flatWave.travelZ * fCos));

  const flatParticle = flatSurface.particle(fx, fz, ft);
  assert.ok(Object.is(flatParticle.x, fx));
  assert.ok(Object.is(flatParticle.y, level + flatWave.amplitude * fCos));
  assert.ok(Object.is(flatParticle.z, fz));

  // 2. Mixed displaced + flat (horizontal, sample, particle, lagrangian rest & time loops).
  const mixedSurface = prepareWaveSum(level, 0.65, 0.5, 1.5, pack(trochoid, flatWave));
  const pt = mixedSurface.particle(fx, fz, ft);
  const tAngle: number = trochoid.kx * fx + trochoid.kz * fz + (trochoid.phase - trochoid.frequency * ft);
  const expPx: number = fx - trochoid.shiftX * sin(tAngle) - flatWave.shiftX * fSin;
  const expPy: number = level + trochoid.amplitude * cos(tAngle) + flatWave.amplitude * fCos;
  const expPz: number = fz - trochoid.shiftZ * sin(tAngle) - flatWave.shiftZ * fSin;
  assert.ok(Object.is(pt.x, expPx));
  assert.ok(Object.is(pt.y, expPy));
  assert.ok(Object.is(pt.z, expPz));

  // Lagrangian position-only and position+normal bit identity against sin/cos angle-difference identity.
  const posOnly = new Float64Array(3);
  const posWithNorm = new Float64Array(3);
  const normOut = new Float64Array(3);
  const frame = mixedSurface.lagrangian([fx, fz])(ft);
  frame.sampleInto(0, posOnly, 0, null);
  frame.sampleInto(0, posWithNorm, 0, normOut, 0);
  const r0: number = trochoid.kx * fx + trochoid.kz * fz + trochoid.phase;
  const t0: number = trochoid.frequency * ft;
  const s0: number = sin(r0) * cos(t0) - cos(r0) * sin(t0);
  const c0: number = cos(r0) * cos(t0) + sin(r0) * sin(t0);
  const r1: number = flatWave.kx * fx + flatWave.kz * fz + flatWave.phase;
  const t1: number = flatWave.frequency * ft;
  const s1: number = sin(r1) * cos(t1) - cos(r1) * sin(t1);
  const c1: number = cos(r1) * cos(t1) + sin(r1) * sin(t1);
  assert.ok(Object.is(posOnly[0], fx - trochoid.shiftX * s0 - flatWave.shiftX * s1));
  assert.ok(Object.is(posOnly[1], level + trochoid.amplitude * c0 + flatWave.amplitude * c1));
  assert.ok(Object.is(posOnly[2], fz - trochoid.shiftZ * s0 - flatWave.shiftZ * s1));
  assert.ok(Object.is(posWithNorm[0], posOnly[0]));
  assert.ok(Object.is(posWithNorm[1], posOnly[1]));
  assert.ok(Object.is(posWithNorm[2], posOnly[2]));
  const hx: number = -trochoid.slopeX * s0 - flatWave.slopeX * s1;
  const hz: number = -trochoid.slopeZ * s0 - flatWave.slopeZ * s1;
  const xx: number = 1 - trochoid.shiftX * trochoid.kx * c0 - flatWave.shiftX * flatWave.kx * c1;
  const xz: number = -trochoid.shiftX * trochoid.kz * c0 - flatWave.shiftX * flatWave.kz * c1;
  const zz: number = 1 - trochoid.shiftZ * trochoid.kz * c0 - flatWave.shiftZ * flatWave.kz * c1;
  const scale: number = Math.max(1, Math.abs(hx), Math.abs(hz));
  const nx: number = xz * (hz / scale) - zz * (hx / scale);
  const ny: number = (xx * zz - xz * xz) / scale;
  const nz: number = xz * (hx / scale) - xx * (hz / scale);
  const normLen: number = hypot(nx, ny, nz);
  assert.ok(Object.is(normOut[0], nx / normLen));
  assert.ok(Object.is(normOut[1], ny / normLen));
  assert.ok(Object.is(normOut[2], nz / normLen));
});

test("scales a greatest slope next to a power of two without losing the normal", () => {
  // Where the slope of a wave is s, the normal is (-s, 1, 0) over the root of 1 + s².
  for (const power of [0, 1, 10, 40])
    for (const side of [-1, 0, 1])
      for (const count of [1, 2]) {
        const whole: number = 2 ** power;
        const slope: number = side === 0 ? whole : AutoMovieGeometryMath.adjacentFloat64(whole, side > 0);
        const one: IWave = wave({ amplitude: slope, kx: 1, phase: -Math.PI / 2, slopeX: slope });
        const surface = prepareWaveSum(0, count * slope, 0, 1, pack(...Array.from({ length: count }, () => one)));
        const steep: number = count * slope;
        const length: number = AutoMovieGeometryMath.hypot(1, steep);
        const expected = { x: -steep / length, y: 1 / length, z: 0 };
        closeVector(surface.at(0, 0, 0).normal, expected, 1e-14);
        closeVector(surface.ground(0).normal!(0, 0)!, expected, 1e-14);
        const normal = new Float64Array(3);
        surface.lagrangian([0, 0])(0).sampleInto(0, new Float64Array(3), 0, normal);
        closeVector({ x: normal[0]!, y: normal[1]!, z: normal[2]! }, expected, 1e-14);
      }
});

test("bounds the rise of a displaced sea between any two places, and names no bound without a certified share", () => {
  const spectrum = (steepness: number) => {
    const waves = [{ direction: { x: 1, y: 0, z: 0 }, amplitude: 0.75, length: 2 * Math.PI, steepness }];
    const sea = AutoMoviePhysicsFluidWaves.prepare({ type: "gerstner", level: 0, waves }, 9.80665);
    assert.ok(sea.success);
    return { surface: sea.value, ...sea.value.spectrum() };
  };
  // Over rest places the rise is at most a k, and the map keeps at least 1 - s of a distance.
  const { surface, displaced, slope, error, waves } = spectrum(0.5);
  assert.deepEqual([displaced, waves.length], [true, 1]);
  close(slope, 1.5, 1e-12);
  assert.ok(slope >= 1.5 && error > 0);
  // The steepest place of a trochoid rises by a k over the root of 1 - s².
  const steepest: number = 0.75 / Math.sqrt(0.75);
  const ground = surface.ground(0);
  const step: number = Math.PI / 1000;
  let greatest: number = 0;
  let before: number = ground.height(0, 0);
  for (let i: number = 1; i <= 2000; ++i) {
    const height: number = ground.height(i * step, 0);
    const rise: number = Math.abs(height - before);
    assert.ok(rise <= slope * step + 2 * error);
    greatest = Math.max(greatest, rise / step);
    before = height;
  }
  // Two heights, each within the error, are one step apart.
  close(greatest, steepest, 2 * error / step + 1e-3);

  const plain = spectrum(0);
  assert.deepEqual([plain.displaced, plain.residual], [false, 0]);
  close(plain.slope, 0.75, 1e-12);
  assert.deepEqual(prepareWaveSum(2, 0, 0, 0, null).spectrum(), { displaced: false, slope: 0, error: 0, residual: 0, waves: [] });
  // Without a share by which the map shrinks a distance at the least, nothing bounds the rise over the world.
  const { displaced: moves, slope: unbounded } = prepareWaveSum(0, 0.75, 0.5, 1, pack({ ...trochoid, amplitude: 0.75 }), 0.5, 0).spectrum();
  assert.deepEqual([moves, unbounded], [true, Infinity]);
});

test("finds the water within the stated residual of the place that is asked", () => {
  const sea = AutoMoviePhysicsFluidWaves.prepare(
    { type: "gerstner", level: 0, waves: [{ direction: { x: 1, y: 0, z: 0 }, amplitude: 0.75, length: 2 * Math.PI, steepness: 0.5 }] },
    9.80665,
  );
  assert.ok(sea.success);
  const { residual } = sea.value.spectrum();
  assert.ok(residual > 0 && residual < 0.01);
  // The water of the rest place u stands at u - s sin(u) with the height a cos(u), so a height names its own rest place.
  for (let u: number = 0.5; u <= 2.6; u += 0.07) {
    const x: number = u - 0.5 * Math.sin(u);
    const found: number = Math.acos(sea.value.at(x, 0, 0).height / 0.75);
    assert.ok(Math.abs(found - 0.5 * Math.sin(found) - x) <= residual + 1e-14);
  }
});

test("#8336: mixed displaced and flat waves reuse horizontal Jacobian and ground skips velocity calculations", () => {
  const mixed = [
    trochoid,
    flat,
    wave({ amplitude: 0.15, kx: 0.5, kz: 1.2, frequency: 2.2, slopeX: 0.075, slopeZ: 0.18, riseRate: 0.33, travelX: 0.04, travelZ: 0.09 }),
  ];
  const surface = prepareWaveSum(0.2, 1.4, 0.5, 1.3, pack(...mixed));
  const ground = surface.ground(0.75);
  assert.ok(ground.sample !== undefined && ground.normal !== undefined);
  for (const [x, z] of [[0, 0], [0.4, -0.3], [1.7, 2.1], [-2.5, 0.9]] as const) {
    const full = surface.at(x, z, 0.75);
    const gSample = ground.sample(x, z);
    const gNormal = ground.normal(x, z);
    const gHeight = ground.height(x, z);
    assert.ok(gSample.normal !== null && gNormal !== null);
    assert.ok(Object.is(gSample.height, full.height));
    assert.ok(Object.is(gHeight, full.height));
    assert.ok(Object.is(gSample.normal.x, full.normal.x));
    assert.ok(Object.is(gSample.normal.y, full.normal.y));
    assert.ok(Object.is(gSample.normal.z, full.normal.z));
    assert.ok(Object.is(gNormal.x, full.normal.x));
    assert.ok(Object.is(gNormal.y, full.normal.y));
    assert.ok(Object.is(gNormal.z, full.normal.z));
  }
});

test("#8152: public wave preparation keeps independent order-invariant inverse reads, exact analytic truth, edits, and minimal work at N and 2N", () => {
  const G: number = 9.80665;
  type IWaveSpec = {
    readonly dx: number;
    readonly dz: number;
    readonly amplitude: number;
    readonly length: number;
    readonly steepness: number;
    readonly phaseDeg: number;
  };
  const toGerstner = (level: number, specs: readonly IWaveSpec[]) => ({
    type: "gerstner" as const,
    level,
    waves: specs.map((w) => ({
      direction: { x: w.dx, y: 0, z: w.dz },
      amplitude: w.amplitude,
      length: w.length,
      steepness: w.steepness,
      phase: w.phaseDeg,
    })),
  });
  // Independent forward Gerstner oracle from known rest coordinates (u, v) at second t:
  // computes world (X, Z), exact height Y, normalized tangent cross product (dP/dv x dP/du),
  // and exact material velocity dP/dt without calling Physics helpers.
  const analyticAtRest = (
    level: number,
    specs: readonly IWaveSpec[],
    gravity: number,
    u: number,
    v: number,
    t: number,
  ) => {
    let px: number = u;
    let py: number = level;
    let pz: number = v;
    let dXu: number = 1;
    let dXv: number = 0;
    let dZu: number = 0;
    let dZv: number = 1;
    let dYu: number = 0;
    let dYv: number = 0;
    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    for (const w of specs) {
      const normD: number = AutoMovieGeometryMath.hypot(w.dx, w.dz);
      const dx: number = w.dx / normD;
      const dz: number = w.dz / normD;
      const k: number = (2 * Math.PI) / w.length;
      const omega: number = Math.sqrt(gravity * k);
      const reach: number = w.steepness / k;
      const phase: number = ((w.phaseDeg % 360) * Math.PI) / 180;
      const theta: number = k * (dx * u + dz * v) - omega * t + phase;
      const s: number = AutoMovieGeometryMath.sin(theta);
      const c: number = AutoMovieGeometryMath.cos(theta);
      px -= reach * dx * s;
      pz -= reach * dz * s;
      py += w.amplitude * c;
      dXu -= w.steepness * dx * dx * c;
      dXv -= w.steepness * dx * dz * c;
      dZu -= w.steepness * dz * dx * c;
      dZv -= w.steepness * dz * dz * c;
      dYu -= w.amplitude * k * dx * s;
      dYv -= w.amplitude * k * dz * s;
      vx += reach * omega * dx * c;
      vy += w.amplitude * omega * s;
      vz += reach * omega * dz * c;
    }
    // Upward normal = (dP/dv) x (dP/du) normalized.
    const nx: number = dYv * dZu - dZv * dYu;
    const ny: number = dZv * dXu - dXv * dZu;
    const nz: number = dXv * dYu - dYv * dXu;
    const nLen: number = AutoMovieGeometryMath.hypot(nx, ny, nz);
    return {
      worldX: px,
      worldZ: pz,
      height: py,
      normal: { x: nx / nLen, y: ny / nLen, z: nz / nLen },
      velocity: { x: vx, y: vy, z: vz },
    };
  };
  const assertBitEqual = (
    a: AutoMoviePhysicsFluidWaves.ISample,
    b: AutoMoviePhysicsFluidWaves.ISample,
  ): void => {
    assert.ok(Object.is(a.height, b.height));
    assert.ok(Object.is(a.normal.x, b.normal.x));
    assert.ok(Object.is(a.normal.y, b.normal.y));
    assert.ok(Object.is(a.normal.z, b.normal.z));
    assert.ok(Object.is(a.velocity.x, b.velocity.x));
    assert.ok(Object.is(a.velocity.y, b.velocity.y));
    assert.ok(Object.is(a.velocity.z, b.velocity.z));
  };

  // 1. Single, mixed (displaced + flat), crossing (oblique/orthogonal), and flat seas via public prepare.
  const singleSpecs: readonly IWaveSpec[] = [
    { dx: 1, dz: 0, amplitude: 0.75, length: 2 * Math.PI, steepness: 0.85, phaseDeg: 0 },
  ];
  const mixedSpecs: readonly IWaveSpec[] = [
    { dx: 3, dz: 4, amplitude: 0.4, length: 2 * Math.PI, steepness: 0.55, phaseDeg: 25 },
    { dx: -4, dz: 3, amplitude: 0.2, length: 4, steepness: 0, phaseDeg: 70 },
  ];
  const crossingSpecs: readonly IWaveSpec[] = [
    { dx: 1, dz: 0, amplitude: 0.3, length: 5, steepness: 0.35, phaseDeg: 15 },
    { dx: 0.6, dz: 0.8, amplitude: 0.25, length: 3.5, steepness: 0.35, phaseDeg: 110 },
  ];
  const flatSpecs: readonly IWaveSpec[] = [
    { dx: 1, dz: 0, amplitude: 0.4, length: 6, steepness: 0, phaseDeg: 10 },
    { dx: 0, dz: 1, amplitude: 0.25, length: 4.5, steepness: 0, phaseDeg: 55 },
  ];

  for (const specs of [singleSpecs, mixedSpecs, crossingSpecs, flatSpecs]) {
    const prep = AutoMoviePhysicsFluidWaves.prepare(toGerstner(1.25, specs), G);
    assert.equal(prep.success, true);
    const surface = prep.value;
    if (specs === flatSpecs) assert.equal(surface.reach, 0);

    // Independent analytic verification + N=8 and 2N=16 nearby, far, repeated, and shuffled parity.
    for (const count of [8, 16]) {
      const restPts: (readonly [number, number])[] = Array.from({ length: count }, (_, i) => {
        if (i % 4 === 0) return [0.05 * i, -0.02 * i]; // nearby cluster
        if (i % 4 === 1) return [50 + 3.7 * i, -42 + 1.9 * i]; // far jump
        if (i % 4 === 2) return [0.05 * (i - 2), -0.02 * (i - 2)]; // repeat
        return [-80 - 2.3 * i, 61 + 1.1 * i]; // opposite far jump
      });
      const expected = restPts.map(([u, v]) => analyticAtRest(1.25, specs, G, u, v, 0.45));
      const worldPts = expected.map((e) => [e.worldX, e.worldZ] as const);

      const forward = worldPts.map(([x, z]) => surface.at(x, z, 0.45));
      const shuffledIdx: number[] = Array.from({ length: count }, (_, i) => (i * 5 + 3) % count);
      const shuffled = shuffledIdx.map((idx) => surface.at(worldPts[idx]![0], worldPts[idx]![1], 0.45));

      // Two independently retained frames interleaved across the same points.
      const f0 = surface.frame(0.45);
      const f1 = surface.frame(1.35);
      const g0 = surface.ground(0.45);
      const lag = surface.lagrangian(Float64Array.from(restPts.flatMap(([u, v]) => [u, v])))(0.45);
      const posBuf = new Float64Array(3);
      const normBuf = new Float64Array(3);

      for (let i: number = 0; i < count; ++i) {
        const s = forward[i]!;
        const ref = expected[i]!;
        close(s.height, ref.height, 2e-4);
        closeVector(s.normal, ref.normal, 2e-4);
        closeVector(s.velocity, ref.velocity, 5e-4);

        // Interleave f1 between f0 queries; f0 must stay bit-identical to standalone at().
        const alt = f1(worldPts[count - 1 - i]![0], worldPts[count - 1 - i]![1]);
        assert.ok(alt.normal.y > 0);
        assertBitEqual(f0(worldPts[i]![0], worldPts[i]![1]), s);

        // Ground skips velocity computation while preserving bit-identical height & normal.
        const gSample = g0.sample!(worldPts[i]![0], worldPts[i]![1]);
        assert.ok(Object.is(gSample.height, s.height));
        assert.ok(Object.is(g0.height(worldPts[i]![0], worldPts[i]![1]), s.height));
        assert.ok(gSample.normal !== null);
        assert.ok(Object.is(gSample.normal.x, s.normal.x));
        assert.ok(Object.is(gSample.normal.y, s.normal.y));
        assert.ok(Object.is(gSample.normal.z, s.normal.z));

        // Forward Lagrangian plan needs zero inversions and matches analytic particle/normal.
        lag.sampleInto(i, posBuf, 0, normBuf, 0);
        close(posBuf[0]!, ref.worldX, 1e-12);
        close(posBuf[1]!, ref.height, 1e-12);
        close(posBuf[2]!, ref.worldZ, 1e-12);
        closeVector({ x: normBuf[0]!, y: normBuf[1]!, z: normBuf[2]! }, ref.normal, 1e-12);
      }
      for (let k: number = 0; k < count; ++k)
        assertBitEqual(shuffled[k]!, forward[shuffledIdx[k]!]!);
    }
  }

  // 2. Last-call shortcut counterexample at k = 1, phase = 0:
  // two close targets near the crest must give bit-identical independent answers in either order,
  // and at(0, 0, 0) stays at the exact crest without drift from the preceding nearby read.
  const crestPrep = AutoMoviePhysicsFluidWaves.prepare(toGerstner(1.0, singleSpecs), G);
  assert.equal(crestPrep.success, true);
  const nearA = crestPrep.value.at(0, 0, 0);
  const nearB = crestPrep.value.at(1e-4, 0, 0);
  const nearBFirst = crestPrep.value.at(1e-4, 0, 0);
  const nearASecond = crestPrep.value.at(0, 0, 0);
  assertBitEqual(nearA, nearASecond);
  assertBitEqual(nearB, nearBFirst);
  assert.equal(nearA.height, 1.75);
  assert.deepEqual(nearA.normal, { x: 0, y: 1, z: 0 });
  assert.notEqual(nearA.normal.x, nearB.normal.x);

  // 3. Steepness edit -> undo -> failed edit parity and ordered findings.
  const orig = AutoMoviePhysicsFluidWaves.prepare(toGerstner(1.25, crossingSpecs), G);
  const edited = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(1.25, [crossingSpecs[0]!, { ...crossingSpecs[1]!, steepness: 0.55 }]),
    G,
  );
  const undone = AutoMoviePhysicsFluidWaves.prepare(toGerstner(1.25, crossingSpecs), G);
  const failed = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(1.25, [crossingSpecs[0]!, { ...crossingSpecs[1]!, steepness: 0.65 }]),
    G,
  );
  assert.equal(orig.success, true);
  assert.equal(edited.success, true);
  assert.equal(undone.success, true);
  assert.equal(failed.success, false);
  assert.equal(failed.errors[0]!.axis, "waves[1].steepness");
  assert.equal(failed.value.crest, 0);
  assert.equal(failed.value.at(0.4, -0.2, 0.3).height, 1.25);
  assert.notEqual(orig.value.at(0.4, -0.2, 0.3).height, edited.value.at(0.4, -0.2, 0.3).height);
  assertBitEqual(orig.value.at(0.4, -0.2, 0.3), undone.value.at(0.4, -0.2, 0.3));

  // 4. Unit rescaling, live phase overflow, wind limiting, and public dyadic near-unit control.
  const sL: number = 4;
  const sT: number = 2;
  const scaledSpecs: readonly IWaveSpec[] = crossingSpecs.map((w) => ({
    ...w,
    amplitude: w.amplitude * sL,
    length: w.length * sL,
  }));
  const scaledPrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(1.25 * sL, scaledSpecs),
    G * sL / (sT * sT),
  );
  assert.equal(scaledPrep.success, true);
  const baseSample = orig.value.at(0.7, -0.4, 0.3);
  const scaledSample = scaledPrep.value.at(0.7 * sL, -0.4 * sL, 0.3 * sT);
  close(scaledSample.height, baseSample.height * sL, 1e-4 * sL);
  closeVector(scaledSample.normal, baseSample.normal, 1e-4);
  closeVector(
    scaledSample.velocity,
    {
      x: baseSample.velocity.x * (sL / sT),
      y: baseSample.velocity.y * (sL / sT),
      z: baseSample.velocity.z * (sL / sT),
    },
    1e-4 * (sL / sT),
  );
  assert.throws(() => orig.value.at(0, 0, Number.MAX_VALUE), RangeError);

  const windLimited = AutoMoviePhysicsFluidWaves.prepare(
    { type: "sea", seed: "wind-8152", shortest: 0.3, level: 0, wind: { x: 0, y: 0, z: 12 }, count: 16, choppiness: 1 },
    G,
  );
  assert.equal(windLimited.success, true);
  assert.equal(windLimited.warnings?.length, 1);
  assert.equal(windLimited.warnings![0]!.cause, "steepness");

  // Public dyadic near-unit control: 3 increments valid, 4th reaches 1, 5th exceeds at waves[4].
  const nearBase: number = 1 - Number.EPSILON / 2;
  const nearStep: number = Number.EPSILON / 8;
  const dyadic = (extras: number) =>
    AutoMoviePhysicsFluidWaves.prepare(
      toGerstner(0, [
        { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: nearBase, phaseDeg: 0 },
        ...Array.from({ length: extras }, () => ({
          dx: 1,
          dz: 0,
          amplitude: 1,
          length: 2 * Math.PI,
          steepness: nearStep,
          phaseDeg: 0,
        })),
      ]),
      G,
    );
  const dyadic3 = dyadic(3);
  const dyadic4 = dyadic(4);
  const dyadic5 = dyadic(5);
  assert.equal(dyadic3.success, true);
  assert.equal(dyadic3.value.at(0, 0, 0).height, 4);
  assert.equal(dyadic4.success, false);
  assert.equal(dyadic4.errors[0]!.axis, "waves[4].steepness");
  assert.equal(dyadic5.success, false);
  assert.equal(dyadic5.errors[0]!.axis, "waves[4].steepness");

  // 5. Finding 4: Catastrophic cancellation control with healthy packed margin (S = 5/8, margin = 3/8).
  //    Three +X unit-amplitude waves, wavenumbers (2^-58, 1, 2^-58), steepnesses (1/4, 1/8, 1/4),
  //    phases (+90°, +90°, -90°). Binary64 sum 2^56 + 1/8 - 2^56 rounds to 0, yet true residual is 1/8
  //    and true rest miss exceeds 0.076 m >> 0.003 m. Must never accept rounded zero.
  const cancelPrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(0, [
      { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI * 2 ** 58, steepness: 0.25, phaseDeg: 90 },
      { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: 0.125, phaseDeg: 90 },
      { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI * 2 ** 58, steepness: 0.25, phaseDeg: -90 },
    ]),
    G,
  );
  assert.equal(cancelPrep.success, true);
  assert.throws(() => cancelPrep.value.at(0, 0, 0), RangeError);
  // 5b. Finding 4c: Forward displacement certification rejects cancelled particle / lagrangian sums
  //     (0 vs true -0.125 m >> 0.005 * 3 = 0.015 m) atomically without mutating sentinel buffers.
  assert.throws(() => cancelPrep.value.particle(0, 0, 0), RangeError);
  const cancelLag = cancelPrep.value.lagrangian([0, 0])(0);
  const cancelSentinel = Float64Array.of(7, 8, 9);
  assert.throws(() => cancelLag.sampleInto(0, cancelSentinel, 0, null), RangeError);
  assert.deepEqual([...cancelSentinel], [7, 8, 9]);
  // Float32 storage quantization exceeding 0.005 * crest fails atomically while Float64 succeeds.
  const unitPrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(0, [{ dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: 0.5, phaseDeg: 0 }]),
    G,
  );
  assert.equal(unitPrep.success, true);
  const farLag = unitPrep.value.lagrangian([1_000_000, 0])(0);
  const farPos64 = new Float64Array(3);
  farLag.sampleInto(0, farPos64, 0, null);
  assert.ok(Number.isFinite(farPos64[0]!) && Math.abs(farPos64[0]! - 1_000_000) <= 1);
  const farSentinel32 = Float32Array.of(3, 4, 5);
  assert.throws(() => farLag.sampleInto(0, farSentinel32, 0, null), RangeError);
  assert.deepEqual([...farSentinel32], [3, 4, 5]);
  // World-coordinate binary64 addition rounding control (f7e97954): +X wave with amplitude 1,
  // k = 2^-54, steepness = 2^-55, zero phase at x = 2^54 loses its 0.421 m displacement in
  // binary64 addition (>> 0.005 m allowance); both particle() and lagrangian() refuse atomically.
  const worldRoundPrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(0, [{ dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI * 2 ** 54, steepness: 2 ** -55, phaseDeg: 0 }]),
    G,
  );
  assert.equal(worldRoundPrep.success, true);
  assert.throws(() => worldRoundPrep.value.particle(2 ** 54, 0, 0), RangeError);
  const worldRoundLag = worldRoundPrep.value.lagrangian([2 ** 54, 0])(0);
  const worldSentinel = Float64Array.of(7, 8, 9);
  assert.throws(() => worldRoundLag.sampleInto(0, worldSentinel, 0, null), RangeError);
  assert.deepEqual([...worldSentinel], [7, 8, 9]);

  // 5b2. Finding 4b (f7e97954): Eulerian height certification rejects rounded phase cancellation
  //      (flat +X wave: amplitude 1, k = 2^-10, g = 2^10, phase 60°, x = 2^64, t = 2^54 -> assembled
  //      angle rounds to 2 rad giving -0.416 m instead of +0.5 m) across all Eulerian height readers.
  const eulerHeightPrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(0, [{ dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI * 2 ** 10, steepness: 0, phaseDeg: 60 }]),
    2 ** 10,
  );
  assert.equal(eulerHeightPrep.success, true);
  const bigX: number = 2 ** 64;
  const bigT: number = 2 ** 54;
  assert.throws(() => eulerHeightPrep.value.at(bigX, 0, bigT), RangeError);
  assert.throws(() => eulerHeightPrep.value.frame(bigT)(bigX, 0), RangeError);
  const gEuler = eulerHeightPrep.value.ground(bigT);
  assert.throws(() => gEuler.height(bigX, 0), RangeError);
  assert.throws(() => gEuler.sample!(bigX, 0), RangeError);

  // 5c. Finding 4a: Rounded phase (k=3, amplitude=2^52, phase=-90°, x=π/6, t=0 -> computed angle 0
  //     while exact packed phase is -2^-53, true normal ~56.3°) must NEVER certify vertical (0, 1, 0).
  const roundedPhasePrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(0, [{ dx: 1, dz: 0, amplitude: 2 ** 52, length: (2 * Math.PI) / 3, steepness: 0, phaseDeg: -90 }]),
    G,
  );
  assert.equal(roundedPhasePrep.success, true);
  const piOver6: number = Math.PI / 6;
  assert.throws(() => roundedPhasePrep.value.at(piOver6, 0, 0), RangeError);
  assert.throws(() => roundedPhasePrep.value.frame(0)(piOver6, 0), RangeError);
  const gRounded = roundedPhasePrep.value.ground(0);
  assert.throws(() => gRounded.normal!(piOver6, 0), RangeError);
  assert.throws(() => gRounded.sample!(piOver6, 0), RangeError);
  const lagRounded = roundedPhasePrep.value.lagrangian([piOver6, 0])(0);
  const rpPos = Float64Array.of(1, 2, 3);
  const rpNorm = Float64Array.of(4, 5, 6);
  assert.throws(() => lagRounded.sampleInto(0, rpPos, 0, rpNorm, 0), RangeError);
  assert.deepEqual([...rpPos], [1, 2, 3]);
  assert.deepEqual([...rpNorm], [4, 5, 6]);

  // 5d. Finding 4b: Exact dyadic replay applies gradient exponent scaling AFTER forming exact products
  //     so (2^1000, k=1, 0°) + (2^-100, k=2^100, 90°) certifies exact 45° normal (1/√2, 1/√2, 0).
  const smallAmpPrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(0, [
      { dx: 1, dz: 0, amplitude: 2 ** 1000, length: 2 * Math.PI, steepness: 0, phaseDeg: 0 },
      { dx: 1, dz: 0, amplitude: 2 ** -100, length: 2 * Math.PI * 2 ** -100, steepness: 0, phaseDeg: 90 },
    ]),
    G,
  );
  assert.equal(smallAmpPrep.success, true);
  const fortyFive = { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 };
  const angleDeg = (u: IAutoMovieVector3, v: IAutoMovieVector3): number =>
    (Math.acos(Math.min(1, Math.max(-1, u.x * v.x + u.y * v.y + u.z * v.z))) * 180) / Math.PI;
  assert.ok(angleDeg(smallAmpPrep.value.at(0, 0, 0).normal, fortyFive) <= 0.5);
  assert.ok(angleDeg(smallAmpPrep.value.ground(0).normal!(0, 0)!, fortyFive) <= 0.5);
  const smallLagPos = new Float64Array(3);
  const smallLagNorm = new Float64Array(3);
  smallAmpPrep.value.lagrangian([0, 0])(0).sampleInto(0, smallLagPos, 0, smallLagNorm, 0);
  assert.ok(angleDeg({ x: smallLagNorm[0]!, y: smallLagNorm[1]!, z: smallLagNorm[2]! }, fortyFive) <= 0.5);

  // 5e. Finding 4d: Inverse resumes Newton refinement when initial residual passes height target
  //     but rest uncertainty prevents 0.5° normal certification (k=a=1, s=0.9999, phase=0, X=1e-9).
  const steepRefinePrep = AutoMoviePhysicsFluidWaves.prepare(
    toGerstner(0, [{ dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: 0.9999, phaseDeg: 0 }]),
    G,
  );
  assert.equal(steepRefinePrep.success, true);
  const steepSample = steepRefinePrep.value.at(1e-9, 0, 0);
  let rxSteep: number = 1e-5;
  for (let iter: number = 0; iter < 16; ++iter) {
    const f: number = rxSteep - 1e-9 - 0.9999 * Math.sin(rxSteep);
    if (Math.abs(f) <= 1e-18) break;
    rxSteep -= f / (1 - 0.9999 * Math.cos(rxSteep));
  }
  const steepNx: number = Math.sin(rxSteep);
  const steepNy: number = 1 - 0.9999 * Math.cos(rxSteep);
  const steepLen: number = Math.hypot(steepNx, steepNy);
  close(steepSample.height, Math.cos(rxSteep), 5e-5);
  assert.ok(angleDeg(steepSample.normal, { x: steepNx / steepLen, y: steepNy / steepLen, z: 0 }) <= 0.5);

  // 6. Finding 4: Cancelled horizontal-derivative normal control (30.9637565° hazard).
  //    e = 2^-55, four +X unit-amplitude zero-phase waves with steepnesses [e, e, e, 1 - 4e],
  //    plus a 5th zero-steepness wave with amplitude e and phase 90°. Sequential float64
  //    subtraction gives J_xx = 4e instead of e, tilting the normal by 30.96°; exact dyadic
  //    fallback certifies (1/√2, 1/√2, 0) on both Eulerian and Lagrangian (Float64 & Float32) paths.
  const eTiny: number = Number.EPSILON / 8; // 2^-55
  const fourE: number = 4 * eTiny; // 2^-53
  const cancelledSpecs: readonly IWaveSpec[] = [
    { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: eTiny, phaseDeg: 0 },
    { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: eTiny, phaseDeg: 0 },
    { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: eTiny, phaseDeg: 0 },
    { dx: 1, dz: 0, amplitude: 1, length: 2 * Math.PI, steepness: 1 - fourE, phaseDeg: 0 },
    { dx: 1, dz: 0, amplitude: eTiny, length: 2 * Math.PI, steepness: 0, phaseDeg: 90 },
  ];
  const reorderedSpecs: readonly IWaveSpec[] = [
    cancelledSpecs[3]!,
    cancelledSpecs[0]!,
    cancelledSpecs[1]!,
    cancelledSpecs[2]!,
    cancelledSpecs[4]!,
  ];
  const cancelNormalPrep = AutoMoviePhysicsFluidWaves.prepare(toGerstner(0, cancelledSpecs), G);
  const reorderedNormalPrep = AutoMoviePhysicsFluidWaves.prepare(toGerstner(0, reorderedSpecs), G);
  assert.equal(cancelNormalPrep.success, true);
  assert.equal(reorderedNormalPrep.success, true);
  const expectedNormal = { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 };
  const angleErrorDeg = (u: IAutoMovieVector3, v: IAutoMovieVector3): number => {
    const dot: number = Math.min(1, Math.max(-1, u.x * v.x + u.y * v.y + u.z * v.z));
    return (Math.acos(dot) * 180) / Math.PI;
  };
  const atCancel = cancelNormalPrep.value.at(0, 0, 0);
  const atReorder = reorderedNormalPrep.value.at(0, 0, 0);
  assert.ok(angleErrorDeg(atCancel.normal, expectedNormal) <= 0.5, `at() normal angle ${angleErrorDeg(atCancel.normal, expectedNormal)}°`);
  assert.ok(angleErrorDeg(atReorder.normal, expectedNormal) <= 0.5);
  assert.ok(angleErrorDeg(cancelNormalPrep.value.frame(0)(0, 0).normal, expectedNormal) <= 0.5);
  const gCancel = cancelNormalPrep.value.ground(0);
  const gCancelNorm = gCancel.normal!(0, 0);
  assert.ok(gCancelNorm !== null);
  assert.ok(angleErrorDeg(gCancelNorm, expectedNormal) <= 0.5);
  const gCancelSample = gCancel.sample!(0, 0);
  assert.ok(gCancelSample.normal !== null);
  assert.ok(angleErrorDeg(gCancelSample.normal, expectedNormal) <= 0.5);
  // Lagrangian Float64Array and Float32Array both certify exact (1/√2, 1/√2, 0).
  const lagCancel = cancelNormalPrep.value.lagrangian([0, 0])(0);
  const pos64 = new Float64Array(3);
  const norm64 = new Float64Array(3);
  lagCancel.sampleInto(0, pos64, 0, norm64, 0);
  assert.ok(angleErrorDeg({ x: norm64[0]!, y: norm64[1]!, z: norm64[2]! }, expectedNormal) <= 0.5);
  const pos32 = new Float32Array(3);
  const norm32 = new Float32Array(3);
  lagCancel.sampleInto(0, pos32, 0, norm32, 0);
  assert.ok(angleErrorDeg({ x: norm32[0]!, y: norm32[1]!, z: norm32[2]! }, expectedNormal) <= 0.5);

  // 7. Finding 6: Public-boundary work, backtrack trial witness, typed-buffer limits, and split-path
  //    controls at M=8 and 2M=16 using scoped forwarding proxies restored in finally (zero production
  //    counters or workspace spies).
  interface IObservedPair {
    readonly sin: number;
    readonly cos: number;
  }
  interface IBufferStats {
    count: number;
    bytes: number;
  }
  type TypedCtorName =
    | "ArrayBuffer"
    | "DataView"
    | "Float64Array"
    | "Float32Array"
    | "Int32Array"
    | "Uint32Array"
    | "Int16Array"
    | "Uint16Array"
    | "Int8Array"
    | "Uint8Array"
    | "Uint8ClampedArray"
    | "BigInt64Array"
    | "BigUint64Array";
  const TYPED_CTORS: readonly TypedCtorName[] = [
    "ArrayBuffer",
    "DataView",
    "Float64Array",
    "Float32Array",
    "Int32Array",
    "Uint32Array",
    "Int16Array",
    "Uint16Array",
    "Int8Array",
    "Uint8Array",
    "Uint8ClampedArray",
    "BigInt64Array",
    "BigUint64Array",
  ];
  const observeTypedBuffers = <T>(
    fn: () => T,
    onFloat64?: (inst: Float64Array) => Float64Array,
  ): { readonly value: T; readonly stats: IBufferStats } => {
    const stats: IBufferStats = { count: 0, bytes: 0 };
    const globals = globalThis as unknown as Record<
      TypedCtorName,
      new (...args: never[]) => { readonly byteLength: number }
    >;
    const originals = new Map<
      TypedCtorName,
      new (...args: never[]) => { readonly byteLength: number }
    >();
    for (const name of TYPED_CTORS) {
      const orig = globals[name];
      originals.set(name, orig);
      globals[name] = new Proxy(orig, {
        construct(target, args) {
          const inst = Reflect.construct(target, args) as {
            readonly byteLength: number;
          };
          ++stats.count;
          stats.bytes += inst.byteLength;
          if (name === "Float64Array" && onFloat64 !== undefined)
            return onFloat64(inst as unknown as Float64Array);
          return inst;
        },
      });
    }
    try {
      return { value: fn(), stats };
    } finally {
      for (const [name, orig] of originals) globals[name] = orig;
    }
  };

  // Independent analytic backtrack trajectory for F(x) = x - 0.25 - 0.95 sin(x), J(x) = 1 - 0.95 cos(x).
  const evalF = (x: number): number => x - 0.25 - 0.95 * Math.sin(x);
  const evalJ = (x: number): number => 1 - 0.95 * Math.cos(x);
  const x0: number = 0.25;
  const f0: number = evalF(x0);
  const step0: number = f0 / evalJ(x0);
  const xFull: number = x0 - step0;
  const xHalf: number = x0 - 0.5 * step0;
  const xQuarter: number = x0 - 0.25 * step0;
  assert.ok(Math.abs(evalF(xFull)) > 0.75 * Math.abs(f0));
  assert.ok(Math.abs(evalF(xHalf)) > 0.875 * Math.abs(f0));
  assert.ok(Math.abs(evalF(xQuarter)) < 0.9375 * Math.abs(f0));
  let xStar: number = xQuarter;
  for (let step: number = 0; step < 16; ++step) {
    const fx: number = evalF(xStar);
    if (Math.abs(fx) <= 1e-14) break;
    xStar -= fx / evalJ(xStar);
  }
  assert.ok(Math.abs(evalF(xStar)) <= 1e-14);
  const starSin: number = Math.sin(xStar);
  const starCos: number = Math.cos(xStar);
  const starNormLen: number = Math.hypot(starSin, 1 - 0.95 * starCos);
  const starNormal: IAutoMovieVector3 = {
    x: starSin / starNormLen,
    y: (1 - 0.95 * starCos) / starNormLen,
    z: 0,
  };

  const prepStatsByCount = new Map<number, IBufferStats>();
  for (const count of [8, 16]) {
    const equalSpecs: readonly IWaveSpec[] = Array.from({ length: count }, () => ({
      dx: 1,
      dz: 0,
      amplitude: 1 / count,
      length: 2 * Math.PI,
      steepness: 0.95 / count,
      phaseDeg: 0,
    }));
    const flatSpecs: readonly IWaveSpec[] = equalSpecs.map((w) => ({ ...w, steepness: 0 }));
    const observedPairs: IObservedPair[] = [];
    let pendingSin: number = NaN;
    const observePrepare = (specs: readonly IWaveSpec[]) => {
      let trigBuf: Float64Array | null = null;
      const { value: res, stats } = observeTypedBuffers(
        () => AutoMoviePhysicsFluidWaves.prepare(toGerstner(0, specs), G),
        (inst) => {
          // The first 2-slot Float64Array is the trig output buffer receiving [sin, cos].
          if (inst.length === 2 && trigBuf === null) {
            trigBuf = inst;
            return new Proxy(inst, {
              set(t, prop, value) {
                if (prop === "0") pendingSin = value as number;
                else if (prop === "1")
                  observedPairs.push({ sin: pendingSin, cos: value as number });
                return Reflect.set(t, prop, value, t);
              },
            });
          }
          return inst;
        },
      );
      assert.equal(res.success, true);
      return { surface: res.value, stats };
    };

    const { surface: btSurface, stats: prepStats } = observePrepare(equalSpecs);
    // Current packed layout: 21 Float64Array(M) + 5 fixed Float64Array (12 doubles) + 1 Int32Array(D).
    const maxPrepBytes: number = 8 * (21 * count + 12) + 4 * count;
    assert.ok(
      prepStats.count > 0 && prepStats.count <= 27,
      `M=${count}: expected prepare typed buffers in (0, 27], got ${prepStats.count}`,
    );
    assert.ok(
      prepStats.bytes > 0 && prepStats.bytes <= maxPrepBytes,
      `M=${count}: expected prepare typed bytes in (0, ${maxPrepBytes}], got ${prepStats.bytes}`,
    );
    prepStatsByCount.set(count, prepStats);

    // 7a. Backtrack witness at X = 0.25, t = 0: independently witness initial, rejected full step,
    //     rejected half step, accepted quarter step, convergence to xStar, H <= 7, and zero typed
    //     buffer allocations across all typed-array / ArrayBuffer / DataView constructors.
    observedPairs.length = 0;
    const btRun = observeTypedBuffers(() => btSurface.at(0.25, 0, 0));
    const btSample: AutoMoviePhysicsFluidWaves.ISample = btRun.value;
    assert.equal(btRun.stats.count, 0, "ordinary sample must allocate zero typed buffers");
    assert.equal(btRun.stats.bytes, 0, "ordinary sample must allocate zero typed bytes");
    assert.equal(observedPairs.length % count, 0);
    const btTrials: number = observedPairs.length / count;
    assert.ok(
      btTrials >= 4 && btTrials <= 7,
      `M=${count}: expected backtrack trials in [4, 7], got ${btTrials}`,
    );
    const assertTrialWitness = (trialIndex: number, expectedAngle: number, tol: number): void => {
      const wantSin: number = Math.sin(expectedAngle);
      const wantCos: number = Math.cos(expectedAngle);
      const base: number = trialIndex * count;
      for (let w: number = 0; w < count; ++w) {
        const pair: IObservedPair = observedPairs[base + w]!;
        close(pair.sin, wantSin, tol);
        close(pair.cos, wantCos, tol);
      }
    };
    assertTrialWitness(0, x0, 1e-10);
    assertTrialWitness(1, xFull, 1e-10);
    assertTrialWitness(2, xHalf, 1e-10);
    assertTrialWitness(3, xQuarter, 1e-10);
    assertTrialWitness(btTrials - 1, xStar, 1e-5);
    close(btSample.height, starCos, 5e-5);
    assert.ok(angleErrorDeg(btSample.normal, starNormal) <= 0.5);

    // 7b. Exact zero-phase crest at (0, 0, 0): H = 1 (exactly M trig pairs) and 0 typed allocations.
    observedPairs.length = 0;
    const crestRun = observeTypedBuffers(() => btSurface.at(0, 0, 0));
    assert.equal(crestRun.value.height, 1);
    assert.equal(observedPairs.length, count);
    assert.equal(crestRun.stats.count, 0);
    assert.equal(crestRun.stats.bytes, 0);

    // 7c. Forward particle() performs zero inverse trials (exactly M trig pairs) and 0 typed allocations.
    observedPairs.length = 0;
    const particleRun = observeTypedBuffers(() => btSurface.particle(0.25, 0, 0));
    assert.equal(observedPairs.length, count);
    assert.equal(particleRun.stats.count, 0);
    assert.equal(particleRun.stats.bytes, 0);

    // 7d. Real split old-path control & retained-frame allocation control:
    //     binding one ground frame allocates at most 1 Float64Array(M) (8M bytes), subsequent
    //     reads allocate 0 typed buffers, and fused ground.sample runs strictly fewer trig pairs
    //     than separate ground.height + ground.normal.
    const groundBind = observeTypedBuffers(() => btSurface.ground(0));
    const fixedBind = observeTypedBuffers(() => btSurface.frame(0));
    assert.ok(fixedBind.stats.count <= 1 && fixedBind.stats.bytes <= 8 * count);
    const fixedRead = observeTypedBuffers(() => fixedBind.value(0.25, 0));
    assert.equal(fixedRead.stats.count, 0);
    assert.deepEqual(fixedRead.value, btSurface.at(0.25, 0, 0));
    const gBt = groundBind.value;
    assert.ok(groundBind.stats.count <= 1 && groundBind.stats.bytes <= 8 * count);
    observedPairs.length = 0;
    const fusedRun = observeTypedBuffers(() => gBt.sample!(0.25, 0));
    const fusedPairs: number = observedPairs.length;
    assert.equal(fusedRun.stats.count, 0);
    assert.equal(fusedRun.stats.bytes, 0);
    observedPairs.length = 0;
    const splitRun = observeTypedBuffers(() => ({
      height: gBt.height(0.25, 0),
      normal: gBt.normal!(0.25, 0),
    }));
    const splitPairs: number = observedPairs.length;
    assert.equal(splitRun.stats.count, 0);
    assert.equal(splitRun.stats.bytes, 0);
    assert.equal(fusedRun.value.height, splitRun.value.height);
    assert.deepEqual(fusedRun.value.normal, splitRun.value.normal);
    assert.ok(
      fusedPairs < splitPairs,
      `M=${count}: fused (${fusedPairs}) must beat split height+normal (${splitPairs})`,
    );
    const repeatedBind = observeTypedBuffers(() => {
      btSurface.ground(0).sample!(0.25, 0);
      btSurface.ground(0).sample!(0.25, 0);
    });
    assert.ok(repeatedBind.stats.bytes > groundBind.stats.bytes);

    // 7e. Flat sea (D = 0): prepare skips 4 Jacobian Float64Arrays + Int32Array (<= 22 buffers),
    //     and at() runs zero inverse trials (exactly M trig pairs) with 0 typed allocations.
    const { surface: flatSurface, stats: flatPrepStats } = observePrepare(flatSpecs);
    const maxFlatPrepBytes: number = 8 * (16 * count + 12);
    assert.ok(flatPrepStats.count > 0 && flatPrepStats.count <= 21);
    assert.ok(flatPrepStats.bytes > 0 && flatPrepStats.bytes <= maxFlatPrepBytes);
    assert.ok(
      flatPrepStats.count < prepStats.count && flatPrepStats.bytes < prepStats.bytes,
      `M=${count}: flat prep (${flatPrepStats.count} bufs, ${flatPrepStats.bytes} B) must beat displaced (${prepStats.count} bufs, ${prepStats.bytes} B)`,
    );
    observedPairs.length = 0;
    const flatRun = observeTypedBuffers(() => flatSurface.at(0.25, 0, 0));
    assert.equal(observedPairs.length, count);
    assert.equal(flatRun.stats.count, 0);
    assert.equal(flatRun.stats.bytes, 0);

    // Warm-repeat / no-warm-start control (#8336): querying x=0.25 after a distant query
    // produces the exact same backtrack trial count and bit-identical sample as querying cold.
    const coldBt = btSurface.at(0.25, 0, 0);
    btSurface.at(2.1, -0.7, 0.3);
    observedPairs.length = 0;
    const afterDistantBt = btSurface.at(0.25, 0, 0);
    assert.equal(observedPairs.length / count, btTrials);
    assert.deepEqual(afterDistantBt, coldBt);
    // Direct public projection (#8336): ground.normal and ground.sample return fresh distinct objects.
    const gN1 = gBt.normal!(0.25, 0);
    const gN2 = gBt.normal!(0.25, 0);
    assert.notEqual(gN1, gN2);
    assert.deepEqual(gN1, btSample.normal);
    const gS1 = gBt.sample!(0.25, 0);
    const gS2 = gBt.sample!(0.25, 0);
    assert.notEqual(gS1, gS2);
    assert.notEqual(gS1.normal, gS2.normal);
    assert.equal(gS1.height, btSample.height);
    assert.deepEqual(gS1.normal, btSample.normal);

    // 7f. Mixed-wave control (D = M/2 displaced + M/2 flat): full read uses <= D*7 + (M-D) trig pairs,
    //     height-only ground read skips flat writeSineCosine (<= D*7 trig pairs) and normal work,
    //     and both allocate 0 typed buffers.
    const halfCount: number = count / 2;
    const mixedSpecs: readonly IWaveSpec[] = equalSpecs.map((w, idx) =>
      idx < halfCount ? { ...w, steepness: 0.95 / halfCount } : { ...w, steepness: 0 },
    );
    const { surface: mixedSurface, stats: mixedStats } = observePrepare(mixedSpecs);
    assert.ok(mixedStats.bytes <= 8 * (17 * count + 4 * halfCount + 12) + 4 * halfCount);
    observedPairs.length = 0;
    const flatParticle = observeTypedBuffers(() => flatSurface.particle(0.25, 0, 0));
    assert.equal(observedPairs.length, 0);
    assert.equal(flatParticle.stats.count, 0);
    assert.equal(flatParticle.value.y, flatRun.value.height);
    observedPairs.length = 0;
    const mixedFull = observeTypedBuffers(() => mixedSurface.at(0.25, 0, 0));
    const mixedFullPairs: number = observedPairs.length;
    assert.equal(mixedFull.stats.count, 0);
    assert.equal(mixedFull.stats.bytes, 0);
    assert.ok(
      mixedFullPairs <= halfCount * 7 + (count - halfCount),
      `M=${count}: mixed full read trigPairs=${mixedFullPairs} exceeded D*7+(M-D)`,
    );
    const mixedGround = mixedSurface.ground(0);
    observedPairs.length = 0;
    const mixedHeight = observeTypedBuffers(() => mixedGround.height(0.25, 0));
    assert.equal(mixedHeight.stats.count, 0);
    assert.equal(mixedHeight.stats.bytes, 0);
    assert.ok(
      observedPairs.length <= halfCount * 7 && observedPairs.length < mixedFullPairs,
      `M=${count}: mixed height-only (${observedPairs.length}) must skip flat trig pairs vs full (${mixedFullPairs})`,
    );

    // 7g. Peak live storage & Lagrangian allocation limits (P = 2 rest points):
    //     plan allocates <= 3 buffers (<= 16*P*(M+1) bytes), frame <= 2 buffers (<= 16*M bytes),
    //     BOTH position-only AND normal-requested sampleInto allocate 0 typed buffers (reusing
    //     synchronous scratch and pre-certified scalar trig bounds with zero duplicate prep).
    const placesCount: number = 2;
    const planBind = observeTypedBuffers(() => btSurface.lagrangian([0, 0, 0.25, 0]));
    assert.ok(planBind.stats.count <= 3 && planBind.stats.bytes <= 16 * placesCount * (count + 1));
    const frameBind = observeTypedBuffers(() => planBind.value(0));
    assert.ok(frameBind.stats.count <= 2 && frameBind.stats.bytes <= 16 * count);
    const peakLiveBytes: number = prepStats.bytes + planBind.stats.bytes + frameBind.stats.bytes;
    assert.ok(
      peakLiveBytes <= maxPrepBytes + 16 * placesCount * (count + 1) + 16 * count,
      `M=${count}: peak live bytes ${peakLiveBytes} exceeded packed+plan+frame ceiling`,
    );
    const lagPosBuf = new Float64Array(3);
    const lagNormBuf = new Float64Array(3);
    const posOnly0 = observeTypedBuffers(() => frameBind.value.sampleInto(0, lagPosBuf, 0, null));
    const posOnly1 = observeTypedBuffers(() => frameBind.value.sampleInto(1, lagPosBuf, 0, null));
    assert.equal(posOnly0.stats.count, 0);
    assert.equal(posOnly1.stats.count, 0);
    const norm0 = observeTypedBuffers(() => frameBind.value.sampleInto(0, lagPosBuf, 0, lagNormBuf, 0));
    const norm1 = observeTypedBuffers(() => frameBind.value.sampleInto(1, lagPosBuf, 0, lagNormBuf, 0));
    assert.equal(norm0.stats.count, 0);
    assert.equal(norm0.stats.bytes, 0);
    assert.equal(norm1.stats.count, 0);
    assert.equal(norm1.stats.bytes, 0);
  }

  // 7h. Exact dyadic replay cost control: 31° cancelled-derivative sea certifies normal with
  //     0 typed-buffer allocations (reusing dyadicOut) and H = 1 horizontal evaluation.
  {
    const replayPairs: IObservedPair[] = [];
    let replayPendingSin: number = NaN;
    let replayTrigBuf: Float64Array | null = null;
    const { value: replayRes } = observeTypedBuffers(
      () => AutoMoviePhysicsFluidWaves.prepare(toGerstner(0, cancelledSpecs), G),
      (inst) => {
        if (inst.length === 2 && replayTrigBuf === null) {
          replayTrigBuf = inst;
          return new Proxy(inst, {
            set(t, prop, value) {
              if (prop === "0") replayPendingSin = value as number;
              else if (prop === "1") replayPairs.push({ sin: replayPendingSin, cos: value as number });
              return Reflect.set(t, prop, value, t);
            },
          });
        }
        return inst;
      },
    );
    assert.equal(replayRes.success, true);
    replayPairs.length = 0;
    const replayRun = observeTypedBuffers(() => replayRes.value.at(0, 0, 0));
    assert.equal(replayRun.stats.count, 0);
    assert.equal(replayRun.stats.bytes, 0);
    assert.equal(replayPairs.length, cancelledSpecs.length);
    assert.ok(angleErrorDeg(replayRun.value.normal, expectedNormal) <= 0.5);
  }

  // Verify O(1) prepare buffer count and linear O(M) byte growth between M=8 and 2M=16.
  const prep8: IBufferStats = prepStatsByCount.get(8)!;
  const prep16: IBufferStats = prepStatsByCount.get(16)!;
  assert.equal(prep16.count, prep8.count);
  assert.ok(
    prep16.bytes > prep8.bytes && prep16.bytes - prep8.bytes <= (8 * 21 + 4) * 8,
    `prepare bytes must scale linearly from M=8 (${prep8.bytes}) to M=16 (${prep16.bytes})`,
  );
});

test("counts directed wave angle proofs", () => {
  const G: number = 9.80665;
  const withAdjCount = <T>(fn: () => T): { value: T; calls: number } => {
    const start: number = directed.state.calls;
    return { value: fn(), calls: directed.state.calls - start };
  };
  {
    // 1. Direct encloseTrigError simplifications: n === 0 skips reduction directed ops,
    //    and pLo >= 0 sine final product uses 2 directed products instead of 8.
    const errOut = new Float64Array(2);
    const angle0: number = 0.5;
    const angleN: number = 5.5;
    const enc0 = withAdjCount(() =>
      encloseTrigError(angle0, AutoMovieGeometryMath.sin(angle0), AutoMovieGeometryMath.cos(angle0), errOut),
    );
    assert.equal(enc0.value, true);
    assert.ok(errOut[0]! <= 1e-14 && errOut[1]! <= 1e-14);
    const encN = withAdjCount(() =>
      encloseTrigError(angleN, AutoMovieGeometryMath.sin(angleN), AutoMovieGeometryMath.cos(angleN), errOut),
    );
    assert.equal(encN.value, true);
    assert.ok(errOut[0]! <= 1e-14 && errOut[1]! <= 1e-14);
    assert.ok(
      enc0.calls < encN.calls,
      `n=0 encloseTrigError (${enc0.calls}) must use fewer directed ops than n!=0 (${encN.calls})`,
    );

    // 2. Certified ground.height trig screen vs full encloseTrigError control at N = 8, 16.
    const scr0 = withAdjCount(() =>
      screenTrigCosineError(angle0, AutoMovieGeometryMath.cos(angle0)),
    );
    assert.ok(scr0.value <= AutoMovieGeometryMath.pow(2, -27));
    assert.ok(scr0.calls < enc0.calls);
    // Out-of-domain / corrupted stored cosine misses screen cleanly.
    assert.equal(screenTrigCosineError(1e16, 0), Infinity);
    assert.equal(screenTrigCosineError(0.5, 2), Infinity);
    assert.equal(screenTrigCosineError(0.5, 0), Infinity);
    for (const angle of [-5.5, -3.25, -1.8, 0, 0.7, 1.5, 3, 4.8, 6.5]) {
      const sine: number = AutoMovieGeometryMath.sin(angle);
      const cosine: number = AutoMovieGeometryMath.cos(angle);
      const screened: number = screenTrigCosineError(angle, cosine, sine);
      assert.ok(screened <= AutoMovieGeometryMath.pow(2, -27));
      assert.ok(encloseTrigError(angle, sine, cosine, errOut));
      assert.ok(errOut[0]! <= screened && errOut[1]! <= screened);
      if (angle !== 0) assert.equal(screenTrigCosineError(angle, cosine, -sine), Infinity);
    }

    for (const count of [8, 16]) {
      const flatWaves = Array.from({ length: count }, (_, idx) => ({
        direction: { x: 1, y: 0, z: 0 },
        amplitude: 0.5 / count,
        length: 2 * Math.PI,
        steepness: 0,
        phase: (idx * 3) % 20,
      }));
      const flatPrep = AutoMoviePhysicsFluidWaves.prepare(
        { type: "gerstner", level: 0, waves: flatWaves },
        G,
      );
      assert.equal(flatPrep.success, true);
      const gFlat = flatPrep.value.ground(0);
      const screenedFlat = withAdjCount(() => gFlat.height(0.35, 0));
      // Old-path control: full directed encloseTrigError on each wave cosine.
      const oldControl = withAdjCount(() => {
        for (let i: number = 0; i < count; ++i) {
          const ang: number = 0.35 + (((i * 3) % 20) * Math.PI) / 180;
          assert.equal(encloseTrigError(ang, null, AutoMovieGeometryMath.cos(ang), errOut), true);
        }
      });
      assert.ok(
        screenedFlat.calls < oldControl.calls,
        `M=${count}: screened flat ground.height (${screenedFlat.calls}) must beat directed control (${oldControl.calls})`,
      );
      const particle = withAdjCount(() => flatPrep.value.particle(0.35, 0, 0));
      assert.ok(particle.calls < oldControl.calls);
      assert.equal(particle.value.y, screenedFlat.value);
      const frame = flatPrep.value.frame(0.37);
      const direct = withAdjCount(() => flatPrep.value.at(0.35, 0, 0.37));
      const bound = withAdjCount(() => frame(0.35, 0));
      assert.deepEqual(bound.value, direct.value);
      assert.ok(bound.calls < direct.calls);
      const pairControl = withAdjCount(() => {
        for (const wave of flatWaves) {
          const angle: number = 0.35 + (wave.phase * Math.PI) / 180;
          assert.ok(encloseTrigError(angle, AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle), errOut));
        }
      });
      const seconds = 0.125;
      const clockControl = withAdjCount(() => {
        const angle = Math.sqrt(G) * seconds;
        for (let i = 0; i < count; ++i)
          assert.ok(encloseTrigError(angle, AutoMovieGeometryMath.sin(angle), AutoMovieGeometryMath.cos(angle), errOut));
      });
      const bind = withAdjCount(() => flatPrep.value.lagrangian([0.35, 0]));
      const clock = withAdjCount(() => bind.value(seconds));
      const position = new Float64Array(3);
      const normal = new Float64Array(3);
      clock.value.sampleInto(0, position, 0, normal);
      const reference = flatPrep.value.at(0.35, 0, seconds);
      closeVector({ x: position[0]!, y: position[1]!, z: position[2]! },
        { x: 0.35, y: reference.height, z: 0 }, 2e-15);
      closeVector({ x: normal[0]!, y: normal[1]!, z: normal[2]! }, reference.normal, 2e-15);
      assert.ok(
        bind.calls < pairControl.calls && clock.calls < clockControl.calls,
        `M=${count}: rest ${bind.calls}/${pairControl.calls}, time ${clock.calls}/${clockControl.calls}`,
      );
      const full = withAdjCount(() => flatPrep.value.at(0.35, 0, 0));
      assert.ok(
        full.calls < pairControl.calls,
        `M=${count}: full sample ${full.calls} vs directed pairs ${pairControl.calls}`,
      );
      assert.deepEqual(full.value.normal, gFlat.normal!(0.35, 0));
      assert.equal(full.value.height, screenedFlat.value);
      // Bit-identical height to full sample on ordinary coordinates.
      assert.ok(Object.is(screenedFlat.value, flatPrep.value.at(0.35, 0, 0).height));

      // Exact zero-phase crest skips screen and directed trig ops entirely.
      const zeroWaves = Array.from({ length: count }, () => ({
        direction: { x: 1, y: 0, z: 0 },
        amplitude: 1 / count,
        length: 2 * Math.PI,
        steepness: 0,
        phase: 0,
      }));
      const zeroPrep = AutoMoviePhysicsFluidWaves.prepare(
        { type: "gerstner", level: 0, waves: zeroWaves },
        G,
      );
      assert.equal(zeroPrep.success, true);
      const zeroGround = zeroPrep.value.ground(0);
      const crestRun = withAdjCount(() => zeroGround.height(0, 0));
      assert.equal(crestRun.value, 1);
      assert.ok(crestRun.calls <= 4, `M=${count}: zero-phase crest directed ops ${crestRun.calls}`);

      // Displaced & mixed ground.height keeps residual sine exact and screens cosine only.
      const dispWaves = Array.from({ length: count }, (_, idx) => ({
        direction: { x: 1, y: 0, z: 0 },
        amplitude: 0.5 / count,
        length: 2 * Math.PI,
        steepness: idx < count / 2 ? 0.4 / (count / 2) : 0,
        phase: 0,
      }));
      const dispPrep = AutoMoviePhysicsFluidWaves.prepare(
        { type: "gerstner", level: 0, waves: dispWaves },
        G,
      );
      assert.equal(dispPrep.success, true);
      const gDisp = dispPrep.value.ground(0);
      const moved = withAdjCount(() => dispPrep.value.particle(0.3, 0, 0));
      const movedControl = withAdjCount(() => {
        const sine: number = AutoMovieGeometryMath.sin(0.3);
        const cosine: number = AutoMovieGeometryMath.cos(0.3);
        for (let i: number = 0; i < count; ++i)
          assert.ok(encloseTrigError(0.3, sine, cosine, errOut));
      });
      assert.ok(moved.calls < movedControl.calls);
      assert.ok(
        moved.calls < pairControl.calls,
        `M=${count}: displaced particle ${moved.calls} vs directed pairs ${pairControl.calls}`,
      );
      assert.ok(moved.value.x < 0.3);
      assert.ok(Math.abs(moved.value.y - 0.5 * AutoMovieGeometryMath.cos(0.3)) < 1e-15);
      const dispHeight = withAdjCount(() => gDisp.height(0.3, 0));
      const dispFull = withAdjCount(() => gDisp.sample!(0.3, 0));
      assert.ok(Object.is(dispHeight.value, dispFull.value.height));
      assert.ok(
        dispHeight.calls < dispFull.calls,
        `M=${count}: mixed ground.height (${dispHeight.calls}) must use fewer directed ops than ground.sample (${dispFull.calls})`,
      );
    }

    // 3. Fallback parity on boundary/miss cases: world-addition level = 2^54 triggers TwoSum/dyadic
    //    fallback after restoring exact directed maxima, and unrepresentable angle >= 1e15 refuses.
    const worldPrep = AutoMoviePhysicsFluidWaves.prepare(
      {
        type: "gerstner",
        level: AutoMovieGeometryMath.pow(2, 54),
        waves: [{ direction: { x: 1, y: 0, z: 0 }, amplitude: 0.25, length: 2 * Math.PI, steepness: 0, phase: 0 }],
      },
      G,
    );
    assert.equal(worldPrep.success, true);
    assert.throws(() => worldPrep.value.ground(0).height(0.25, 0), RangeError);
    const hugePrep = AutoMoviePhysicsFluidWaves.prepare(
      {
        type: "gerstner",
        level: 0,
        waves: [{ direction: { x: 1, y: 0, z: 0 }, amplitude: 1, length: 2 * Math.PI, steepness: 0, phase: 0 }],
      },
      G,
    );
    assert.equal(hugePrep.success, true);
    assert.throws(() => hugePrep.value.ground(0).height(1e16, 0), RangeError);
  }
});

test("counts fallback work per Lagrangian sample", () => {
  const G: number = 9.80665;
  const OrigFloat64 = globalThis.Float64Array;

  for (const count of [8, 16]) {
    let scratchWrites: number = 0;
    let countingWrites: boolean = false;
    let allocCount: number = 0;
    const WrappedFloat64 = new Proxy(OrigFloat64, {
      construct(target, argArray, newTarget) {
        ++allocCount;
        const inst = Reflect.construct(target, argArray, newTarget) as Float64Array;
        if (inst.length === count) {
          return new Proxy(inst, {
            set(t, prop, value) {
              if (countingWrites && typeof prop === "string" && prop !== "length")
                ++scratchWrites;
              return Reflect.set(t, prop, value, t);
            },
          });
        }
        return inst;
      },
    });
    const waves = Array.from({ length: count }, (_, idx) => ({
      direction: { x: 1, y: 0, z: 0 },
      amplitude: 0.4 / count,
      length: 2 * Math.PI,
      steepness: 0.4 / count,
      phase: (idx * 7) % 45,
    }));
    let surface: AutoMoviePhysicsFluidWaves.IPrepared;
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = WrappedFloat64;
    try {
      const res = AutoMoviePhysicsFluidWaves.prepare({ type: "gerstner", level: 0.25, waves }, G);
      assert.equal(res.success, true);
      surface = res.value;
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
    }
    const planInput = new Float64Array([0.1, -0.2, 0.4, 0.3]);
    const plan = surface.lagrangian(planInput);
    // Plan snapshot isolation: mutating caller array must not alter sampled rest coordinates.
    planInput.fill(99);
    const frame = plan(0.5);
    const posBuf = new Float64Array(3);
    const normBuf = new Float64Array(3);
    const posBuf2 = new Float64Array(3);
    const normBuf2 = new Float64Array(3);

    // Ordinary fast-path position-only and position+normal sampleInto perform ZERO writes to
    // sineAt/cosineAt scratch arrays and ZERO Float64Array allocations.
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = WrappedFloat64;
    try {
      allocCount = 0;
      scratchWrites = 0;
      countingWrites = true;
      frame.sampleInto(0, posBuf, 0, null);
      frame.sampleInto(1, posBuf2, 0, null);
      frame.sampleInto(0, posBuf, 0, normBuf, 0);
      frame.sampleInto(1, posBuf2, 0, normBuf2, 0);
      countingWrites = false;
    } finally {
      (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
    }
    assert.equal(allocCount, 0, `M=${count}: ordinary sampleInto must allocate 0 Float64Arrays`);
    assert.equal(
      scratchWrites,
      0,
      `M=${count}: ordinary sampleInto must defer sineAt/cosineAt writes (got ${scratchWrites})`,
    );
    // Parity against particle() at the same rest coordinates.
    const p0 = surface.particle(0.1, -0.2, 0.5);
    assert.ok(Math.abs(posBuf[0]! - p0.x) <= 1e-12);
    assert.ok(Math.abs(posBuf[1]! - p0.y) <= 1e-12);
    assert.ok(Math.abs(posBuf[2]! - p0.z) <= 1e-12);
    assert.ok(normBuf[1]! > 0);
  }

  // Fallback materialization control: 31° cancelled-derivative sea triggers exact dyadic normal
  // replay in sampleInto, materializing sineAt/cosineAt/wErr at most once per wave (<= 3*5 writes)
  // with 0 allocations, and preserves atomic Float32 sentinels on overflow failure.
  const eTiny: number = Number.EPSILON / 8;
  const fourE: number = 4 * eTiny;
  const cancelWaves = [
    { direction: { x: 1, y: 0, z: 0 }, amplitude: 1, length: 2 * Math.PI, steepness: eTiny, phase: 0 },
    { direction: { x: 1, y: 0, z: 0 }, amplitude: 1, length: 2 * Math.PI, steepness: eTiny, phase: 0 },
    { direction: { x: 1, y: 0, z: 0 }, amplitude: 1, length: 2 * Math.PI, steepness: eTiny, phase: 0 },
    { direction: { x: 1, y: 0, z: 0 }, amplitude: 1, length: 2 * Math.PI, steepness: 1 - fourE, phase: 0 },
    { direction: { x: 1, y: 0, z: 0 }, amplitude: eTiny, length: 2 * Math.PI, steepness: 0, phase: 90 },
  ];
  let fbWrites: number = 0;
  let fbCounting: boolean = false;
  let fbAllocs: number = 0;
  const WrappedCancel = new Proxy(OrigFloat64, {
    construct(target, argArray, newTarget) {
      ++fbAllocs;
      const inst = Reflect.construct(target, argArray, newTarget) as Float64Array;
      if (inst.length === cancelWaves.length) {
        return new Proxy(inst, {
          set(t, prop, value) {
            if (fbCounting && typeof prop === "string" && prop !== "length") ++fbWrites;
            return Reflect.set(t, prop, value, t);
          },
        });
      }
      return inst;
    },
  });
  let cancelSurface: AutoMoviePhysicsFluidWaves.IPrepared;
  (globalThis as { Float64Array: typeof Float64Array }).Float64Array = WrappedCancel;
  try {
    const res = AutoMoviePhysicsFluidWaves.prepare({ type: "gerstner", level: 0, waves: cancelWaves }, G);
    assert.equal(res.success, true);
    cancelSurface = res.value;
  } finally {
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
  }
  const cFrame = cancelSurface.lagrangian([0, 0])(0);
  const cPos = new Float64Array(3);
  const cNorm = new Float64Array(3);
  (globalThis as { Float64Array: typeof Float64Array }).Float64Array = WrappedCancel;
  try {
    fbAllocs = 0;
    fbWrites = 0;
    fbCounting = true;
    cFrame.sampleInto(0, cPos, 0, cNorm, 0);
    fbCounting = false;
  } finally {
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
  }
  assert.equal(fbAllocs, 0);
  assert.ok(
    fbWrites > 0 && fbWrites <= 3 * cancelWaves.length,
    `fallback must materialize once per wave (<= ${3 * cancelWaves.length} writes), got ${fbWrites}`,
  );
  assert.ok(Math.abs(cNorm[0]! - Math.SQRT1_2) <= 1e-6);
  assert.ok(Math.abs(cNorm[1]! - Math.SQRT1_2) <= 1e-6);

  // Atomic Float32 sentinel check on unrepresentable steep normal.
  const steepRes = AutoMoviePhysicsFluidWaves.prepare(
    {
      type: "gerstner",
      level: 0,
      waves: [
        { direction: { x: 1, y: 0, z: 0 }, amplitude: 5e306, length: (2 * Math.PI) / 32, steepness: 0.75, phase: 120 },
      ],
    },
    G,
  );
  assert.equal(steepRes.success, true);
  const posSent = new Float64Array([11, 22, 33]);
  const normSent = new Float32Array([44, 55, 66]);
  assert.throws(() => steepRes.value.lagrangian([0, 0])(0).sampleInto(0, posSent, 0, normSent, 0), RangeError);
  assert.deepEqual(Array.from(posSent), [11, 22, 33]);
  assert.deepEqual(Array.from(normSent), [44, 55, 66]);
});

test("counts scaling products across repeated normal reads", () => {
  const G: number = 9.80665;
  for (const count of [8, 16]) {
    let slopeXWrites: number = 0;
    let slopeZWrites: number = 0;
    const table = pack(...Array.from({ length: count }, (_, idx) => {
      const disp: boolean = idx < count / 2;
      const sx: number = (1e12 / count) * (idx % 2 === 0 ? 1 : 0.5);
      const sz: number = (1e12 / count) * (idx % 2 === 0 ? 0 : 0.5);
      return wave({
        amplitude: 1e12 / count,
        kx: idx % 2 === 0 ? 1 : 0.5,
        kz: idx % 2 === 0 ? 0 : 0.5,
        phase: 0.3,
        frequency: 1,
        shiftX: disp ? 0.3 / (count / 2) : 0,
        shiftZ: 0,
        slopeX: sx,
        slopeZ: sz,
        riseRate: 1e12 / count,
        travelX: disp ? 0.3 / (count / 2) : 0,
      });
    }));
    const surface = prepareWaveSum(0, 1e12, 0.3, 1, {
      ...table,
      slopeXArr: watch(table.slopeXArr, { write: () => { ++slopeXWrites; } }),
      slopeZArr: watch(table.slopeZArr, { write: () => { ++slopeZWrites; } }),
    }, 0.3, 0.7);
    // Each slope is scaled once and kept in its table.
    assert.deepEqual([slopeXWrites, slopeZWrites], [count, count]);
    const ground = surface.ground(0);
    const lagFrame = surface.lagrangian([0.2, -0.1])(0);
    const posBuf = new Float64Array(3);
    const normBuf = new Float64Array(3);
    for (let rep: number = 0; rep < 5; ++rep) {
      const s = surface.at(0.2, -0.1, 0);
      const gn = ground.normal!(0.2, -0.1);
      const gs = ground.sample!(0.2, -0.1);
      lagFrame.sampleInto(0, posBuf, 0, normBuf, 0);
      assert.deepEqual(gn, s.normal);
      assert.deepEqual(gs.normal, s.normal);
      assert.equal(gs.height, s.height);
      assert.ok(s.normal.y > 0 && normBuf[1]! > 0);
    }
    // Fifteen normals through each reader scale none of them again.
    assert.deepEqual([slopeXWrites, slopeZWrites], [count, count]);
  }

  // Steep finite-slope sea (gradExp > 0) preserves normal parity across Eulerian & Lagrangian.
  const steepPrep = AutoMoviePhysicsFluidWaves.prepare(
    {
      type: "gerstner",
      level: 0,
      waves: [
        { direction: { x: 1, y: 0, z: 0 }, amplitude: 5e306, length: (2 * Math.PI) / 32, steepness: 0.75, phase: 0 },
      ],
    },
    G,
  );
  assert.equal(steepPrep.success, true);
  const sAt = steepPrep.value.at(0, 0, 0);
  assert.deepEqual(sAt.normal, { x: 0, y: 1, z: 0 });
  const lPos = new Float64Array(3);
  const lNorm = new Float64Array(3);
  steepPrep.value.lagrangian([0, 0])(0).sampleInto(0, lPos, 0, lNorm, 0);
  assert.deepEqual(Array.from(lNorm), [0, 1, 0]);
});

test("keeps unknown Lagrangian trig bounds unclamped, runs lazy table refine once, and certifies tight-screen normals without allocations (#8829)", () => {
  const G: number = 9.80665;
  const countAdj = <T>(fn: () => T): { value: T; calls: number } => {
    const start: number = directed.state.calls;
    return { value: fn(), calls: directed.state.calls - start };
  };
  {
    // 1. Unknown Lagrangian trig bounds (`Infinity` from rest place 1 at x = 1e16):
    //    place 0 still certifies exact position/normal via per-wave fallback, place 1 throws
    //    atomically without mutating Float64 or Float32 sentinels, and lazy refine() caches
    //    tightRest/tightCombined so repeat samples avoid repeating the full table refine.
    for (const count of [8, 16]) {
      const waves = Array.from({ length: count }, () => ({
        direction: { x: 1, y: 0, z: 0 },
        amplitude: 0.5 / count,
        length: 2 * Math.PI,
        steepness: 0.25 / count,
        phase: 0,
      }));
      const prep = AutoMoviePhysicsFluidWaves.prepare(
        { type: "gerstner", level: 0, waves },
        G,
      );
      assert.equal(prep.success, true);
      const plan = prep.value.lagrangian([0.25, 0, 1e16, 0]);
      const frame = plan(0);
      const pos64 = new Float64Array(3);
      const norm64 = new Float64Array(3);
      const expected0 = prep.value.particle(0.25, 0, 0);
      const expectedAt0 = prep.value.at(expected0.x, expected0.z, 0);
      const firstRead = countAdj(() => frame.sampleInto(0, pos64, 0, norm64, 0));
      closeVector({ x: pos64[0]!, y: pos64[1]!, z: pos64[2]! }, expected0, 1e-12);
      closeVector({ x: norm64[0]!, y: norm64[1]!, z: norm64[2]! }, expectedAt0.normal, 1e-3);
      const repeatRead = countAdj(() => frame.sampleInto(0, pos64, 0, norm64, 0));
      closeVector({ x: pos64[0]!, y: pos64[1]!, z: pos64[2]! }, expected0, 1e-12);
      closeVector({ x: norm64[0]!, y: norm64[1]!, z: norm64[2]! }, expectedAt0.normal, 1e-3);
      assert.ok(
        repeatRead.calls < firstRead.calls,
        `M=${count}: repeat sampleInto (${repeatRead.calls}) must reuse cached refine vs first (${firstRead.calls})`,
      );
      const sent64 = Float64Array.of(7, 8, 9);
      const sentNorm64 = Float64Array.of(4, 5, 6);
      assert.throws(() => frame.sampleInto(1, sent64, 0, sentNorm64, 0), RangeError);
      assert.deepEqual([...sent64], [7, 8, 9]);
      assert.deepEqual([...sentNorm64], [4, 5, 6]);
      const sent32 = Float32Array.of(7, 8, 9);
      const sentNorm32 = Float32Array.of(4, 5, 6);
      assert.throws(() => frame.sampleInto(1, sent32, 0, sentNorm32, 0), RangeError);
      assert.deepEqual([...sent32], [7, 8, 9]);
      assert.deepEqual([...sentNorm32], [4, 5, 6]);
    }
  }

  // 2. Tight-screen normal retry control: steepness = 1 - 5e-7 at rest (0, 0), t = 0 makes coarse
  //    SCREEN_BOUND = 2^-27 fail the O(1) 0.5° normal cone (2^-27 / 5e-7 > sin 0.5°), so the
  //    `screened` tight retry certifies the exact vertical normal via encloseTrigError with
  //    zero typed-buffer allocations and full parity across Eulerian & Lagrangian readers.
  const tightSteep = AutoMoviePhysicsFluidWaves.prepare(
    {
      type: "gerstner",
      level: 0,
      waves: [
        { direction: { x: 1, y: 0, z: 0 }, amplitude: 1, length: 2 * Math.PI, steepness: 1 - 5e-7, phase: 0 },
      ],
    },
    G,
  );
  assert.equal(tightSteep.success, true);
  const OrigFloat64 = globalThis.Float64Array;
  let tightAllocs: number = 0;
  const gTight = tightSteep.value.ground(0.001);
  const fTight = tightSteep.value.frame(0.001);
  const lTight = tightSteep.value.lagrangian([0, 0])(0.001);
  const pTight = new Float64Array(3);
  const nTight = new Float64Array(3);
  (globalThis as { Float64Array: typeof Float64Array }).Float64Array = new Proxy(OrigFloat64, {
    construct(target, argArray, newTarget) {
      ++tightAllocs;
      return Reflect.construct(target, argArray, newTarget);
    },
  });
  let atSample: AutoMoviePhysicsFluidWaves.ISample;
  let frameSample: AutoMoviePhysicsFluidWaves.ISample;
  let groundNormal: IAutoMovieVector3 | null;
  let groundSample: { readonly height: number; readonly normal: IAutoMovieVector3 | null };
  try {
    atSample = tightSteep.value.at(0, 0, 0.001);
    frameSample = fTight(0, 0);
    groundNormal = gTight.normal!(0, 0);
    groundSample = gTight.sample!(0, 0);
    lTight.sampleInto(0, pTight, 0, nTight, 0);
  } finally {
    (globalThis as { Float64Array: typeof Float64Array }).Float64Array = OrigFloat64;
  }
  assert.equal(tightAllocs, 0, "tight-screen normal retry must allocate 0 Float64Arrays");
  assert.deepEqual(frameSample, atSample);
  assert.deepEqual(groundNormal, atSample.normal);
  assert.equal(groundSample.height, atSample.height);
  assert.deepEqual(groundSample.normal, atSample.normal);
  assert.ok(atSample.normal.y > 0 && nTight[1]! > 0);
});
