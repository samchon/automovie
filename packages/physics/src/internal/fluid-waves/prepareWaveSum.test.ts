import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMoviePhysicsFluidWaves } from "../../fluid/AutoMoviePhysicsFluidWaves";
import type { IFluidWave } from "./IFluidWave";
import { prepareWaveSum } from "./prepareWaveSum";

function wave(partial: Partial<IFluidWave>): IFluidWave {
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
    xx: 0,
    xz: 0,
    zz: 0,
    ...partial,
  };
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
const flat: IFluidWave = wave({ amplitude: 1, kx: 1, frequency: 2, slopeX: 1, riseRate: 2 });

test.each([8, 16])("packs the shifts of %i waves once for reach, displacement and all readers", (count): void => {
  let reads = 0;
  const waves = Array.from({ length: count }, () => ({
    ...flat,
    get shiftX() { ++reads; return 0; },
    get shiftZ() { ++reads; return 0; },
  }));
  const surface = prepareWaveSum(0, count, 0, 1, waves);
  const fixed = prepareWaveSum(0, count, 0, 1, waves, 0);
  const position = new Float64Array(3);
  const plan = surface.lagrangian([0, 0]);
  for (const t of [0, 0.25]) {
    assert.deepEqual(surface.at(0, 0, t), fixed.at(0, 0, t));
    assert.deepEqual(surface.particle(0, 0, t), fixed.particle(0, 0, t));
    plan(t).sampleInto(0, position);
    assert.equal(position[1], surface.ground(t).height(0, 0));
  }
  assert.equal(surface.reach, 0);
  assert.equal(reads, 4 * count);
});

test("reads an undisplaced wave in closed form", () => {
  const surface = prepareWaveSum(0.5, 1, 0, 1, [flat]);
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
  const surface = prepareWaveSum(0.5, 1, 0, 1, [flat]);
  closeVector(surface.particle(3, -2, 0), { x: 3, y: 0.5 + AutoMovieGeometryMath.cos(3), z: -2 }, 1e-15);
});

/** A trochoid with steepness 0.5, k = 1, a = 0.25 along +X, ω = 1. */
const trochoid: IFluidWave = wave({
  amplitude: 0.25,
  kx: 1,
  frequency: 1,
  shiftX: 0.5,
  slopeX: 0.25,
  riseRate: 0.25,
  travelX: 0.5,
  xx: 0.5,
});

test("inverts the displacement to read the surface above a moved particle", () => {
  const surface = prepareWaveSum(0, 0.25, 0.5, 1, [trochoid]);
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

test("throws on an unrepresentable phase, particle, normal or inverse", () => {
  assert.throws(() => prepareWaveSum(0, 1, 0, 1, [flat]).at(0, 0, Number.MAX_VALUE), {
    message: "The fluid wave phase is unrepresentable.",
  });
  // sin(π/2) = 1 shifts -1e308 by another -1e308.
  const pushed = wave({ phase: Math.PI / 2, shiftX: 1e308 });
  assert.throws(() => prepareWaveSum(0, 0, 0, 1, [pushed]).particle(-1e308, 0, 0), {
    message: "The fluid particle position is unrepresentable.",
  });
  // At the crest xx = 1 - 2 cos 0 < 0 turns the normal downward.
  const folded = wave({ shiftX: 1e-9, xx: 2 });
  assert.throws(() => prepareWaveSum(0, 0, 0, 1, [folded]).at(0, 0, 0), {
    message: "The upward fluid surface normal is unrepresentable.",
  });
  // A residual sin(π/4) with determinant 1 - 4 cos(π/4) < 0 stops the Newton search.
  const singular = wave({ phase: Math.PI / 4, shiftX: 1, xx: 4 });
  assert.throws(() => prepareWaveSum(0, 0, 0, 1, [singular]).at(0, 0, 0), {
    message:
      "The fluid surface inverse could not resolve the rest coordinates and the wave phase.",
  });
});

test("writes a point that its buffer can hold and nothing of any other", () => {
  // 1e40 metres lie within binary64 and beyond the 3.4e38 of binary32, along either plan axis and in height.
  const constant = wave({ amplitude: 1 });
  const cases: [number, number, number][] = [[1e40, 0, 0], [0, 1e40, 0], [0, 0, 1e40]];
  for (const [x, level, z] of cases) {
    const { sampleInto } = prepareWaveSum(level, 1, 0, 1, [constant]).lagrangian([x, z])(0);
    for (const normals of [false, true]) {
      const wide = new Float64Array(3);
      sampleInto(0, wide, 0, normals ? new Float64Array(3) : null);
      assert.deepEqual([...wide], [x, level + 1, z]);
      const narrow = new Float32Array(3).fill(7);
      const normal = new Float32Array(3).fill(7);
      assert.throws(() => sampleInto(0, narrow, 0, normals ? normal : null), {
        message: "The fluid particle position is unrepresentable.",
      });
      assert.deepEqual([...narrow, ...normal], [7, 7, 7, 7, 7, 7]);
    }
  }
});

test("lagrangian(plan)(t).sampleInto matches particle position, analytical surface normal, and reach bound", () => {
  const surface = prepareWaveSum(0, 0.25, 0.5, 1, [trochoid], 0.5);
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
  const waves = [flat, trochoid, wave({ amplitude: 0.1, kz: 2, frequency: 3, slopeZ: 0.2 })].map((one) => ({
    ...one,
    get phase() { ++phases; return one.phase; },
    get frequency() { ++frequencies; return one.frequency; },
  }));
  const plan = Array.from({ length: 40 }, (_, i): number => 0.3 * i);
  const surface = prepareWaveSum(0, 1.35, 0.5, 2, waves);
  const at = surface.lagrangian(plan);
  // Prepacked flat typed arrays read each wave's phase and frequency once at prepareWaveSum setup.
  assert.deepEqual([phases, frequencies], [3, 3]);
  const position = new Float64Array(3);
  const normal = new Float64Array(3);
  const { sin, cos, hypot } = AutoMovieGeometryMath;
  for (const second of [1.5, 0, 1, 0.5]) {
    const frame = at(second);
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
  }
  // Zero additional wave-object reads across all frames and rest points.
  assert.deepEqual([phases, frequencies], [3, 3]);
  plan[0] = Math.PI / 2;
  surface.lagrangian(plan)(0).sampleInto(0, position);
  close(position[0]!, Math.PI / 2 - 0.5, 1e-15);
  at(0).sampleInto(0, position);
  assert.equal(position[0], 0);
  assert.deepEqual([phases, frequencies], [3, 3]);
});

test("combined sine-cosine evaluation preserves Object.is bit identity across flat, displaced, particle and lagrangian reads", () => {
  const { sin, cos, hypot } = AutoMovieGeometryMath;
  const level: number = 0.3;
  // 1. Flat (sampleFlat) + particle bit identity.
  const flatWave: IFluidWave = wave({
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
  const flatSurface = prepareWaveSum(level, 0.4, 0, 1.5, [flatWave]);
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
  const mixedSurface = prepareWaveSum(level, 0.65, 0.5, 1.5, [trochoid, flatWave]);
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
  const xx: number = 1 - trochoid.xx * c0 - flatWave.xx * c1;
  const xz: number = -trochoid.xz * c0 - flatWave.xz * c1;
  const zz: number = 1 - trochoid.zz * c0 - flatWave.zz * c1;
  const scale: number = Math.max(1, Math.abs(hx), Math.abs(hz));
  const nx: number = xz * (hz / scale) - zz * (hx / scale);
  const ny: number = (xx * zz - xz * xz) / scale;
  const nz: number = xz * (hx / scale) - xx * (hz / scale);
  const normLen: number = hypot(nx, ny, nz);
  assert.ok(Object.is(normOut[0], nx / normLen));
  assert.ok(Object.is(normOut[1], ny / normLen));
  assert.ok(Object.is(normOut[2], nz / normLen));
});

test("prepareWaveSum reads wave objects only at setup, never during at/ground/particle queries (W37)", () => {
  let propReads: number = 0;
  const countedTrochoid: IFluidWave = new Proxy(trochoid, {
    get: (target, prop) => {
      if (typeof prop === "string") ++propReads;
      return Reflect.get(target, prop, target);
    },
  });
  const surface = prepareWaveSum(0, 0.25, 0.5, 1, [countedTrochoid]);
  const afterSetup: number = propReads;
  assert.ok(afterSetup > 0);
  const ground = surface.ground(0.25);
  for (let i: number = 0; i < 20; ++i) {
    const x: number = 0.15 * i;
    const s = surface.at(x, 0, 0.25);
    const h = ground.height(x, 0);
    const p = surface.particle(x, 0, 0.25);
    assert.ok(Math.abs(s.height - h) <= 1e-12);
    assert.ok(Math.abs(p.y) <= 1);
  }
  // Zero wave-object reads during all 60 runtime queries (all inner loops read prepacked Float64Arrays).
  assert.equal(propReads, afterSetup);
});

test("#8336: mixed displaced and flat waves reuse horizontal Jacobian and ground skips velocity calculations", () => {
  const mixed = [
    trochoid,
    flat,
    wave({ amplitude: 0.15, kx: 0.5, kz: 1.2, frequency: 2.2, slopeX: 0.075, slopeZ: 0.18, riseRate: 0.33, travelX: 0.04, travelZ: 0.09 }),
  ];
  const surface = prepareWaveSum(0.2, 1.4, 0.5, 1.3, mixed);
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

test("#8152: inverse wave branches remain order-independent across far/near jumps, steepness edits, and near-fold steepness", () => {
  const makeSteep = (steepness: number) =>
    prepareWaveSum(0.5, 0.9, steepness, 1, [
      wave({
        amplitude: 0.9,
        kx: 1,
        kz: 0,
        frequency: 3,
        shiftX: steepness,
        slopeX: 0.9,
        riseRate: 2.7,
        travelX: 3 * steepness,
        xx: steepness,
      }),
    ]);

  // 1. High steepness (0.9): arbitrary alternating far/near queries and reversed order must yield
  // bit-identical inverse samples with zero cross-call seed contamination.
  const steep90 = makeSteep(0.9);
  const queryPts: readonly (readonly [number, number])[] = [
    [0.2, 0],
    [47.5, -12],
    [0.25, 0],
    [-103.1, 8.4],
    [1.1, 0],
  ];
  const forward = queryPts.map(([x, z]) => steep90.at(x, z, 0.4));
  const reversed = [...queryPts].reverse().map(([x, z]) => steep90.at(x, z, 0.4)).reverse();
  for (let i: number = 0; i < queryPts.length; ++i) {
    assert.ok(Object.is(forward[i]!.height, reversed[i]!.height));
    assert.ok(Object.is(forward[i]!.normal.x, reversed[i]!.normal.x));
    assert.ok(Object.is(forward[i]!.normal.y, reversed[i]!.normal.y));
    assert.ok(Object.is(forward[i]!.velocity.x, reversed[i]!.velocity.x));
  }

  // 2. Steepness edit (0.4 -> 0.9) and near-fold steepness (0.95) match forward particle() on the unique branch.
  const steep40 = makeSteep(0.4);
  const steep95 = makeSteep(0.95);
  assert.notEqual(steep40.at(0.7, 0, 0.4).height, steep90.at(0.7, 0, 0.4).height);
  for (const [surface, tol] of [[steep40, 1e-6], [steep90, 1e-5], [steep95, 2e-5]] as const) {
    for (const x0 of [0, 0.35, 1.2, 2.5, 4.1]) {
      const p = surface.particle(x0, 0, 0.4);
      const s = surface.at(p.x, p.z, 0.4);
      assert.ok(Math.abs(s.height - p.y) <= tol, `height mismatch ${s.height} vs ${p.y}`);
      assert.ok(s.normal.y > 0, "unique invertible branch keeps upward normal");
    }
  }
});
