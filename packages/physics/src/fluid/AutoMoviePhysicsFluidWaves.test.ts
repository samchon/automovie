import { nclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieEnvironmentWater,
  IAutoMovieFluidWavesGerstner,
  IAutoMovieFluidWavesSea,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMoviePhysicsFluidWaves } from "../index";
import { lowerSum } from "../internal/clearance/lowerSum";
import { upperDiv } from "../internal/clearance/upperDiv";
import { upperProduct } from "../internal/clearance/upperProduct";
import { upperSum } from "../internal/clearance/upperSum";

// One deep-water wave with a known 30° phase: horizontal bearing (0.6, 0.8),
// reach steepness / k = 0.5 and angular frequency sqrt(g k) with k = 1.
const WAVE: IAutoMovieFluidWavesGerstner.IWave = {
  direction: { x: 3, y: 20, z: 4 },
  amplitude: 0.75,
  length: 2 * Math.PI,
  steepness: 0.5,
  phase: 30,
};
const SEA: IAutoMovieFluidWavesGerstner = {
  type: "gerstner",
  level: 2,
  waves: [WAVE],
};
const GRAVITY: number = 9.80665;
const OMEGA: number = Math.sqrt(GRAVITY);
const COSINE: number = Math.sqrt(3) / 2;
const HEIGHT: number = 2 + 0.75 * COSINE;
const SPECTRUM: IAutoMovieFluidWavesSea = {
  type: "sea",
  seed: "wind",
  shortest: 2,
  level: 0,
  wind: { x: 4, y: 0, z: 0 },
  count: 64,
  choppiness: 0.5,
};

/** Prepare a sea that the test expects to admit. */
function prepared(
  sea: IAutoMovieFluidWavesGerstner | IAutoMovieFluidWavesSea,
  gravity: number = GRAVITY,
): AutoMoviePhysicsFluidWaves.IPrepared {
  const result = AutoMoviePhysicsFluidWaves.prepare(sea, gravity);
  if (!result.success) throw new Error(result.errors[0]!.fix);
  return result.value;
}

describe("AutoMoviePhysicsFluidWaves.prepare", (): void => {
  test("displaces the material point at its phase and reads the Eulerian surface there", (): void => {
    const surface = prepared(SEA);
    // The trochoid's tangent at the known label gives the slope.
    const slope: number = 0.375 / (1 - 0.5 * COSINE);
    const norm: number = Math.hypot(1, slope);
    assert.ok(
      vclose(surface.particle(0, 0, 0), { x: -0.15, y: HEIGHT, z: -0.2 }, 1e-12),
    );
    const sample = surface.at(-0.15, -0.2, 0);
    assert.ok(nclose(sample.height, HEIGHT, 0.001));
    assert.ok(
      vclose(
        sample.normal,
        { x: (0.6 * slope) / norm, y: 1 / norm, z: (0.8 * slope) / norm },
        0.001,
      ),
    );
    assert.ok(
      vclose(
        sample.velocity,
        { x: 0.3 * OMEGA * COSINE, y: 0.375 * OMEGA, z: 0.4 * OMEGA * COSINE },
        0.001,
      ),
    );
    const replay = surface.at(-0.15, -0.2, 0);
    assert.equal(replay.height, sample.height);
    assert.deepEqual(replay.normal, sample.normal);
    assert.deepEqual(replay.velocity, sample.velocity);
  });

  test("interleaves frames of a displaced wave and an orthogonal vertical wave", (): void => {
    const surface = prepared({
      ...SEA,
      waves: [
        { ...WAVE, direction: { x: 1, y: 0, z: 0 }, phase: 0 },
        { ...WAVE, direction: { x: 0, y: 0, z: 1 }, amplitude: 0.25, steepness: 0, phase: 90 },
      ],
    });
    const first = surface.frame(0);
    const later = surface.frame(Math.PI / (2 * OMEGA));
    // At the origin the x wave crests, the z wave crosses its mean level.
    const crest = first(0, 0);
    assert.equal(crest.height, 2.75);
    assert.ok(vclose(crest.normal, { x: 0, y: 4 / Math.sqrt(17), z: 1 / Math.sqrt(17) }, 1e-12));
    assert.ok(vclose(crest.velocity, { x: OMEGA / 2, y: OMEGA / 4, z: 0 }, 1e-12));
    // A quarter period later the particle is half a metre along x.
    const troughSide = later(0.5, 0);
    assert.ok(nclose(troughSide.height, 2.25, 0.001));
    assert.ok(vclose(troughSide.velocity, { x: 0, y: -0.75 * OMEGA, z: 0 }, 0.001));
    assert.equal(surface.ground(0).height(0, 0), 2.75);
    assert.deepEqual(later(0.5, 0), troughSide);
    assert.deepEqual(first(0, 0), crest);
    assert.throws(() => surface.frame(Number.MAX_VALUE), RangeError);
  });

  test("binds a later crest's ground at full height with an upward normal", (): void => {
    const surface = prepared(SEA);
    const ground = surface.ground(Math.PI / (6 * OMEGA));
    const support = ground.sample!(0, 0);
    assert.ok(nclose(surface.crest, 0.75, 1e-12));
    assert.ok(nclose(ground.height(0, 0), 2.75, 0.001));
    assert.ok(nclose(support.height, 2.75, 0.001));
    assert.ok(support.normal !== null);
    assert.ok(vclose(support.normal, { x: 0, y: 1, z: 0 }, 0.001));
  });

  test("resolves a short wave's normal below film position resolution", (): void => {
    const wavelength: number = 0.012;
    const steepness: number = 0.35;
    const amplitude: number = steepness / ((2 * Math.PI) / wavelength);
    // A half-degree phase error moves height by less than amplitude * π/360.
    const heightTolerance: number = 6e-6;
    const surface = prepared({
      type: "gerstner",
      level: 2,
      waves: [
        {
          amplitude,
          length: wavelength,
          direction: { x: 1, y: 0, z: 0 },
          phase: 90,
          steepness,
        },
      ],
    });
    const norm: number = Math.hypot(steepness, 1);
    const expected: IAutoMovieVector3 = { x: steepness / norm, y: 1 / norm, z: 0 };
    const world = surface.at(-amplitude, 0, 0);
    assert.ok(nclose(world.height, 2, heightTolerance));
    assert.ok(vclose(world.normal, expected, 0.001));
    const ground = surface.ground(0);
    const paired = ground.sample!(-amplitude, 0);
    const normal = ground.normal!(-amplitude, 0);
    assert.ok(nclose(ground.height(-amplitude, 0), 2, heightTolerance));
    assert.ok(nclose(paired.height, 2, heightTolerance));
    assert.ok(paired.normal !== null && vclose(paired.normal, expected, 0.001));
    assert.ok(normal !== null && vclose(normal, expected, 0.001));
  });

  test("cancels opposing held crests and adds quadrature vertical rates", (): void => {
    const surface = prepared({
      ...SEA,
      waves: [
        { ...WAVE, direction: { x: 1, y: 0, z: 0 }, steepness: 0, phase: 0 },
        { ...WAVE, direction: { x: 0, y: 0, z: 1 }, steepness: 0, phase: 0 },
      ],
    });
    const heldTime: number = Math.PI / (2 * OMEGA);
    const held = surface.ground(heldTime);
    const cancelled = held.sample!(Math.PI / 2, (3 * Math.PI) / 2);
    assert.ok(nclose(cancelled.height, SEA.level, 1e-12));
    assert.ok(
      cancelled.normal !== null &&
        vclose(cancelled.normal, { x: 0, y: 1, z: 0 }, 1e-12),
    );
    assert.ok(nclose(held.height(Math.PI, Math.PI), SEA.level, 1e-12));
    assert.ok(
      vclose(
        surface.at(Math.PI, Math.PI, heldTime).velocity,
        { x: 0, y: 1.5 * OMEGA, z: 0 },
        1e-12,
      ),
    );
  });

  test("keeps a steep representable normal upward and fails atomically when binary32 underflows the upward component", (): void => {
    const steep = prepared({
      ...SEA,
      waves: [
        {
          ...WAVE,
          direction: { x: 1, y: 0, z: 0 },
          length: Math.PI / 16,
          amplitude: 5e306,
          steepness: 0.75,
          phase: 120,
        },
      ],
    });
    const normal = steep.at((-0.75 * COSINE) / 32, 0, 0).normal;
    assert.ok(nclose(normal.x, 1, 1e-12));
    assert.ok(normal.y > 0);
    assert.ok(nclose(normal.z, 0, 1e-12));

    // At rest (0, 0) and t = 0: upward normal component is ~9.92e-309 (positive in binary64,
    // zero in binary32). Float64/Float64 and position-only succeed; Float64 position + Float32
    // normal throws RangeError atomically leaving both sentinel buffers untouched.
    const frame = steep.lagrangian([0, 0])(0);
    const pos64 = new Float64Array(3);
    const norm64 = new Float64Array(3);
    frame.sampleInto(0, pos64, 0, norm64, 0);
    assert.ok(Number.isFinite(pos64[0]!) && Number.isFinite(pos64[1]!) && Number.isFinite(pos64[2]!));
    assert.ok(norm64[1]! > 0 && nclose(norm64[0]!, 1, 1e-12));
    const posOnly = new Float64Array(3);
    frame.sampleInto(0, posOnly, 0, null);
    assert.deepEqual([...posOnly], [...pos64]);
    const sentinelPos = Float64Array.of(7, 8, 9);
    const sentinelNorm32 = Float32Array.of(3, 4, 5);
    assert.throws(() => frame.sampleInto(0, sentinelPos, 0, sentinelNorm32, 0), RangeError);
    assert.deepEqual([...sentinelPos], [7, 8, 9]);
    assert.deepEqual([...sentinelNorm32], [3, 4, 5]);
  });

  test("preserves a subnormal direction's bearing independently", (): void => {
    const diagonal = prepared({
      ...SEA,
      waves: [
        { ...WAVE, direction: { x: Number.MIN_VALUE, y: 0, z: Number.MIN_VALUE } },
      ],
    });
    const shift: number = -0.25 / Math.SQRT2;
    assert.ok(
      vclose(diagonal.particle(0, 0, 0), { x: shift, y: HEIGHT, z: shift }, 1e-12),
    );
  });

  test("throws for an overflowing live phase and an inverse stalled above film resolution", (): void => {
    assert.throws(() => prepared(SEA).at(0, 0, Number.MAX_VALUE), RangeError);
    const long = prepared({
      ...SEA,
      waves: [
        { ...WAVE, length: 1e20, phase: 18, direction: { x: 1, y: 0, z: 0 } },
      ],
    });
    assert.throws(() => long.ground(0).height(0, 0), RangeError);
  });

  test("refuses coincident waves whose combined bound overflows", (): void => {
    for (const extreme of [
      { ...WAVE, length: Math.PI / 2, amplitude: 2e307, steepness: 0, phase: 90 },
      { ...WAVE, length: Math.PI / 50, amplitude: 1e306, steepness: 0, phase: 90 },
    ]) {
      assert.equal(
        AutoMoviePhysicsFluidWaves.prepare({ ...SEA, waves: [extreme] }, GRAVITY).success,
        true,
      );
      const doubled = AutoMoviePhysicsFluidWaves.prepare({
        ...SEA,
        waves: [extreme, extreme],
      }, GRAVITY);
      assert.ok(!doubled.success);
      assert.equal(doubled.errors[0]!.cause, "waves");
      assert.equal(doubled.errors[0]!.axis, "waves[1]");
    }
  });

  test("tells authored waves outside their domain at the offending axis and keeps the surface still", (): void => {
    const cases: [IAutoMovieFluidWavesGerstner.IWave[], string][] = [
      [[], "waves"],
      [[{ ...WAVE, amplitude: 0 }], "waves[0].amplitude"],
      [[{ ...WAVE, length: 0 }], "waves[0].length"],
      [[{ ...WAVE, direction: { x: 0, y: 1, z: 0 } }], "waves[0].direction"],
      // The horizontal displacement underflows to zero for a nonzero steepness.
      [[{ ...WAVE, length: Math.PI / 2, steepness: Number.MIN_VALUE }], "waves[0]"],
      [[WAVE, WAVE], "waves[1].steepness"],
      [[{ ...WAVE, steepness: -0.1 }], "waves[0].steepness"],
    ];
    for (const [waves, axis] of cases) {
      const rejected = AutoMoviePhysicsFluidWaves.prepare({ ...SEA, waves }, GRAVITY);
      assert.ok(!rejected.success, axis);
      assert.equal(rejected.errors[0]!.axis, axis);
      assert.equal(
        rejected.errors[0]!.cause,
        axis.endsWith(".steepness") ? "steepness" : "waves",
      );
      assert.deepEqual(rejected.value.at(3, -2, 7), {
        height: SEA.level, normal: { x: 0, y: 1, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
      });
    }

    // Dimensional rescaling of length (sL), time (sT), and gravity (sL / sT^2).
    const sL: number = 2.5;
    const sT: number = 1.6;
    const baseSea = prepared(SEA);
    const scaledSea = prepared({
      type: "gerstner",
      level: SEA.level * sL,
      waves: [
        {
          ...WAVE,
          amplitude: WAVE.amplitude * sL,
          length: WAVE.length * sL,
        },
      ],
    }, GRAVITY * (sL / (sT * sT)));
    const r0 = baseSea.at(1.2, -0.7, 0.9);
    const r1 = scaledSea.at(1.2 * sL, -0.7 * sL, 0.9 * sT);
    assert.ok(Math.abs(r1.height / r0.height - sL) < 1e-12);
    assert.ok(vclose(r1.normal, r0.normal, 1e-12));
    assert.ok(
      vclose(
        r1.velocity,
        {
          x: r0.velocity.x * (sL / sT),
          y: r0.velocity.y * (sL / sT),
          z: r0.velocity.z * (sL / sT),
        },
        1e-11,
      ),
    );
    // frame, ground, particle, and lagrangian.sampleInto follow the same dimensional scaling.
    const f0 = baseSea.frame(0.9)(1.2, -0.7);
    const f1 = scaledSea.frame(0.9 * sT)(1.2 * sL, -0.7 * sL);
    assert.ok(Math.abs(f1.height / f0.height - sL) < 1e-12);
    assert.ok(vclose(f1.normal, f0.normal, 1e-12));

    const g0 = baseSea.ground(0.9).height(1.2, -0.7);
    const g1 = scaledSea.ground(0.9 * sT).height(1.2 * sL, -0.7 * sL);
    assert.ok(g0 !== null && g1 !== null && Math.abs(g1 / g0 - sL) < 1e-12);

    const p0 = baseSea.particle(1.2, -0.7, 0.9);
    const p1 = scaledSea.particle(1.2 * sL, -0.7 * sL, 0.9 * sT);
    assert.ok(vclose(p1, { x: p0.x * sL, y: p0.y * sL, z: p0.z * sL }, 1e-11));

    const out0 = { positions: new Float64Array(3), normals: new Float64Array(3) };
    const out1 = { positions: new Float64Array(3), normals: new Float64Array(3) };
    baseSea.lagrangian([1.2, -0.7])(0.9).sampleInto(0, out0.positions, 0, out0.normals, 0);
    scaledSea.lagrangian([1.2 * sL, -0.7 * sL])(0.9 * sT).sampleInto(0, out1.positions, 0, out1.normals, 0);
    for (let i: number = 0; i < 3; ++i) {
      assert.ok(Math.abs(out1.positions[i]! - out0.positions[i]! * sL) < 1e-11);
      assert.ok(Math.abs(out1.normals[i]! - out0.normals[i]!) < 1e-12);
    }
  });

  test("replays a seeded wind sea and varies with seed and time", (): void => {
    const windSea = prepared(SPECTRUM);
    const windy = windSea.at(2, -1, 3);
    assert.ok(windy.normal.y > 0);
    assert.ok(Math.abs(windy.height) <= windSea.crest);
    assert.equal(windy.height, prepared({ ...SPECTRUM }).at(2, -1, 3).height);
    assert.notEqual(windy.height, prepared({ ...SPECTRUM, seed: "gust" }).at(2, -1, 3).height);
    assert.notEqual(windy.height, windSea.at(2, -1, 0).height);
  });

  test("refuses spectrum inputs outside their domain before synthesis", (): void => {
    const cases: [Partial<IAutoMovieFluidWavesSea>, string][] = [
      [{ wind: { x: 0, y: 4, z: 0 } }, "wind"],
      [{ shortest: 0 }, "shortest"],
      [{ count: 1.5 }, "count"],
      [{ choppiness: 2 }, "choppiness"],
    ];
    for (const [params, axis] of cases) {
      const rejected = AutoMoviePhysicsFluidWaves.prepare({
        ...SPECTRUM,
        ...params,
      }, GRAVITY);
      assert.ok(!rejected.success, axis);
      assert.equal(rejected.errors[0]!.axis, axis);
      assert.equal(
        rejected.errors[0]!.cause,
        axis === "choppiness" ? "steepness" : "spectrum",
      );
    }
  });
});

describe("AutoMoviePhysicsFluidWaves.prepareWater", (): void => {
  const BASE_WATER: IAutoMovieEnvironmentWater = {
    id: "harbor",
    outline: {
      type: "polygon",
      vertices: [
        { x: -10, z: -10 },
        { x: 10, z: -10 },
        { x: 10, z: 10 },
        { x: -10, z: 10 },
      ],
    },
    height: 1.5,
    grade: { cut: 0.5, fill: 0.5 },
    finish: { color: "#1E6091", material: "water" },
  };

  test("opposing waves preserve the inverse and normal at a cancelling horizontal offset", () => {
    for (const [amplitude, steepness] of [[2 ** -38, 0.25], [2 ** 36, 0.25], [2 ** 36, 0]] as const) {
      const waves = [-1, 1].map((x) => ({
        direction: { x, y: 0, z: 0 }, length: 2 * Math.PI, amplitude, steepness, phase: 90,
      }));
      const result = AutoMoviePhysicsFluidWaves.prepare({ ...SEA, level: 0, waves }, GRAVITY);
      assert.ok(result.success);
      const sea = result.value;
      const sample = sea.at(0, 0, 0);
      assert.deepEqual(sample, sea.frame(0)(0, 0));
      assert.equal(sample.normal.y, 1);
      assert.equal(sea.ground(0).height(0, 0), sample.height);
      const position = new Float64Array(3);
      const normal = new Float64Array(3);
      sea.lagrangian([0, 0])(0).sampleInto(0, position, 0, normal);
      assert.equal(position[0], 0);
      assert.equal(position[1], sea.particle(0, 0, 0).y);
      assert.equal(normal[1], 1);
    }
  });

  test("rejects incomplete plans and invalid destinations before writing either vector", () => {
    for (const water of [BASE_WATER, { ...BASE_WATER, waves: SEA }]) {
      const prepared = AutoMoviePhysicsFluidWaves.prepareWater(water, GRAVITY);
      assert.ok(prepared.success);
      const { lagrangian } = prepared.value;
      assert.throws(() => lagrangian([1, 2, 3]), RangeError);
      const { sampleInto } = lagrangian([0, 0])(0);
      const out = new Float64Array(6).fill(23);
      const before = out.slice();
      for (const index of [-1, 0.5, 1]) {
        assert.throws(() => sampleInto(index, out, 0, out, 3), RangeError);
        assert.deepEqual(out, before);
      }
      for (const offset of [-1, 0.5, 4]) {
        assert.throws(() => sampleInto(0, out, offset), RangeError);
        assert.throws(() => sampleInto(0, out, 0, out, offset), RangeError);
        assert.deepEqual(out, before);
      }
      const overlapping = new Float32Array(out.buffer, 20, 3);
      assert.throws(() => sampleInto(0, out, 0, overlapping), RangeError);
      assert.deepEqual(out, before);
      sampleInto(0, out, 0, out, 3);
      assert.ok(out[4]! > 0 && out[4]! <= 1);
      assert.notEqual(out[1], 23);
    }
  });

  test("restores a water sample after a rejected edit and undo", () => {
    const wave = { ...WAVE };
    const water: IAutoMovieEnvironmentWater = {
      ...BASE_WATER, waves: { ...SEA, waves: [wave] },
    };
    const read = () => AutoMoviePhysicsFluidWaves.prepareWater(water, GRAVITY);
    const initial = read();
    assert.ok(initial.success);
    const original = initial.value.at(1, 2, 0.37);
    wave.amplitude = 0;
    const rejected = read();
    assert.ok(!rejected.success);
    assert.equal(rejected.value.at(1, 2, 0.37).height, water.height);
    assert.deepEqual(initial.value.at(1, 2, 0.37), original);
    wave.amplitude = WAVE.amplitude;
    const restored = read();
    assert.ok(restored.success);
    assert.deepEqual(restored.value.at(1, 2, 0.37), original);
    assert.deepEqual(restored.warnings, initial.warnings);
  });

  test.each([8, 16])("encloses all %i choppy modes even when each tail term rounds away", (count): void => {
    const waves = Array.from({ length: count }, (_, i) => ({
      ...WAVE, direction: { x: 1, y: 0, z: 0 }, phase: 0,
      amplitude: i === 0 ? 0.5 : Number.EPSILON / 4,
      steepness: i === 0 ? 0.25 : Number.EPSILON / 8,
    }));
    const result = AutoMoviePhysicsFluidWaves.prepareWater({
      ...BASE_WATER, height: 0, waves: { ...SEA, level: 0, waves },
    }, GRAVITY);
    assert.ok(result.success);
    const { crest, reach, frame } = result.value;
    // At k=1 every displacement is axial. The sums peak together at
    // phase zero for height and a quarter turn later for displacement.
    const tail: number = (count - 1) * Number.EPSILON;
    assert.ok(crest - 0.5 >= tail / 4 && reach - 0.25 >= tail / 8);
    const at = frame(0);
    // A route from trough to trough can have a crest between its ends.
    assert.ok(at(-Math.PI, 0).height < 0 && at(Math.PI, 0).height < 0);
    assert.ok(at(0, 0).height >= 0.5);

    // On this k=1 sea the inverse stretches a segment by at most
    // 1 / (1 - reach). Around the trough the global crest cannot
    // certify a dry metre, but the local slope and read error can.
    const margin: number = lowerSum(1, -reach);
    assert.ok(margin > 0);
    const slope: number = upperDiv(crest, margin);
    const error: number = upperProduct(crest, 5e-5);
    const trough: number = upperSum(at(Math.PI, 0).height, error);
    assert.ok(upperSum(trough, upperProduct(slope, 0.5)) < 0);
  });

  test("prepares a still environment water surface at water.height when waves are absent", (): void => {
    const result = AutoMoviePhysicsFluidWaves.prepareWater(BASE_WATER, GRAVITY);
    assert.ok(result.success);
    assert.equal(result.value.crest, 0);
    assert.equal(result.value.reach, 0);
    assert.deepEqual(result.value.at(3, -4, 5), {
      height: 1.5,
      normal: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
    });
    assert.equal(result.value.ground(5).height(3, -4), 1.5);
  });

  test("combines water.height with shared wave laws and falls back to still water.height on refusal", (): void => {
    const wavy: IAutoMovieEnvironmentWater = {
      ...BASE_WATER,
      waves: { type: "gerstner", level: 0.25, waves: [WAVE] },
    };
    const result = AutoMoviePhysicsFluidWaves.prepareWater(wavy, GRAVITY);
    assert.ok(result.success);
    const direct = prepared({ type: "gerstner", level: 1.75, waves: [WAVE] }, GRAVITY);
    const sample = result.value.at(-0.15, -0.2, 0.4);
    const expected = direct.at(-0.15, -0.2, 0.4);
    assert.ok(nclose(sample.height, expected.height, 1e-12));
    assert.ok(vclose(sample.normal, expected.normal, 1e-12));
    assert.ok(vclose(sample.velocity, expected.velocity, 1e-12));

    // Invalid wave law reports refusal while keeping a drawable still surface at water.height.
    const invalid: IAutoMovieEnvironmentWater = {
      ...BASE_WATER,
      waves: { type: "gerstner", level: 0.25, waves: [{ ...WAVE, amplitude: 0 }] },
    };
    const refused = AutoMoviePhysicsFluidWaves.prepareWater(invalid, GRAVITY);
    assert.equal(refused.success, false);
    assert.equal(refused.errors[0]!.axis, "waves[0].amplitude");
    assert.deepEqual(refused.value.at(1, 2, 3), {
      height: 1.5,
      normal: { x: 0, y: 1, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
    });
  });

  test("counts water preparation by displacement demand", (): void => {
    const CTORS = [
      "Float64Array",
      "Float32Array",
      "Int32Array",
      "Uint32Array",
      "Int16Array",
      "Uint16Array",
      "Int8Array",
      "Uint8Array",
      "ArrayBuffer",
      "DataView",
    ] as const;
    const observeBuffers = <T>(fn: () => T): { value: T; count: number; bytes: number } => {
      const globals = globalThis as Record<string, unknown>;
      const originals = new Map<string, unknown>();
      let count: number = 0;
      let bytes: number = 0;
      for (const name of CTORS) {
        const orig = globals[name] as new (...args: unknown[]) => { byteLength?: number };
        originals.set(name, orig);
        globals[name] = new Proxy(orig, {
          construct(target, argArray, newTarget) {
            const inst = Reflect.construct(target, argArray, newTarget) as { byteLength?: number };
            ++count;
            bytes += inst.byteLength ?? 0;
            return inst;
          },
        });
      }
      try {
        return { value: fn(), count, bytes };
      } finally {
        for (const [name, orig] of originals) globals[name] = orig;
      }
    };

    // 1. Still water (absent waves) and refusal fallbacks allocate 0 typed buffers (0 bytes).
    const stillRun = observeBuffers(() =>
      AutoMoviePhysicsFluidWaves.prepareWater(BASE_WATER, GRAVITY),
    );
    assert.equal(stillRun.value.success, true);
    assert.equal(stillRun.count, 0);
    assert.equal(stillRun.bytes, 0);

    const refusedWaterRun = observeBuffers(() =>
      AutoMoviePhysicsFluidWaves.prepareWater(
        {
          ...BASE_WATER,
          waves: { type: "gerstner", level: 0.25, waves: [{ ...WAVE, amplitude: 0 }] },
        },
        GRAVITY,
      ),
    );
    assert.equal(refusedWaterRun.value.success, false);
    assert.equal(refusedWaterRun.count, 0);
    assert.equal(refusedWaterRun.bytes, 0);

    const refusedGerstnerRun = observeBuffers(() =>
      AutoMoviePhysicsFluidWaves.prepare(
        { type: "gerstner", level: 0.25, waves: [{ ...WAVE, amplitude: 0 }] },
        GRAVITY,
      ),
    );
    assert.equal(refusedGerstnerRun.value.success, false);
    assert.equal(refusedGerstnerRun.count, 0);
    assert.equal(refusedGerstnerRun.bytes, 0);

    // 2. Still water preserves fresh public vectors, binary64 overflow refusal, plan snapshot
    //    isolation, and Float32 0.005 storage checks without touching caller sentinels.
    const still = stillRun.value.value;
    const s1 = still.at(1, 2, 3);
    (s1.normal as { x: number }).x = 9;
    (s1.velocity as { y: number }).y = 9;
    const s2 = still.at(1, 2, 3);
    assert.deepEqual(s2.normal, { x: 0, y: 1, z: 0 });
    assert.deepEqual(s2.velocity, { x: 0, y: 0, z: 0 });
    const gStill = still.ground(0);
    assert.notEqual(gStill.normal!(0, 0), gStill.normal!(0, 0));
    assert.throws(() => still.particle(Infinity, 0, 0), RangeError);

    const nonFiniteWater = AutoMoviePhysicsFluidWaves.prepareWater(
      { ...BASE_WATER, height: Infinity },
      GRAVITY,
    );
    assert.equal(nonFiniteWater.success, true);
    assert.throws(() => nonFiniteWater.value.at(0, 0, 0), RangeError);
    assert.throws(() => nonFiniteWater.value.ground(0).height(0, 0), RangeError);

    const exactPow25: number = 2 ** 25;
    const inexactAdjacent: number = exactPow25 + 1;
    assert.equal(Math.fround(exactPow25), exactPow25);
    assert.equal(inexactAdjacent - Math.fround(inexactAdjacent), 1);
    const restPlan = new Float64Array([1.25, -2.5, exactPow25, 0, inexactAdjacent, 0]);
    const stillPlan = still.lagrangian(restPlan);
    restPlan.fill(0);
    const frameRun = observeBuffers(() => stillPlan(0));
    assert.equal(frameRun.count, 0);
    const f64Pos = new Float64Array(3);
    const f64Norm = new Float64Array(3);
    frameRun.value.sampleInto(0, f64Pos, 0, f64Norm, 0);
    assert.deepEqual(Array.from(f64Pos), [1.25, 1.5, -2.5]);
    assert.deepEqual(Array.from(f64Norm), [0, 1, 0]);

    // Point 1 (2^25, 0) is exact in IEEE-754 binary32 (storage error 0 <= 0.005 m):
    // verify zero displacement, exact Float64/Float32 position storage, and exact upward normal.
    assert.deepEqual(still.particle(exactPow25, 0, 0), { x: exactPow25, y: 1.5, z: 0 });
    frameRun.value.sampleInto(1, f64Pos, 0, f64Norm, 0);
    assert.deepEqual(Array.from(f64Pos), [exactPow25, 1.5, 0]);
    assert.deepEqual(Array.from(f64Norm), [0, 1, 0]);
    const f32ExactPos = new Float32Array(3);
    const f32ExactNorm = new Float32Array(3);
    frameRun.value.sampleInto(1, f32ExactPos, 0, f32ExactNorm, 0);
    assert.ok(Object.is(f32ExactPos[0], exactPow25));
    assert.ok(Object.is(f32ExactPos[1], 1.5));
    assert.ok(Object.is(f32ExactPos[2], 0));
    assert.deepEqual(Array.from(f32ExactNorm), [0, 1, 0]);

    // Point 2 (2^25 + 1, 0) on the SAME plan succeeds in Float64 and refuses atomically in Float32.
    frameRun.value.sampleInto(2, f64Pos, 0, f64Norm, 0);
    assert.deepEqual(Array.from(f64Pos), [inexactAdjacent, 1.5, 0]);
    assert.deepEqual(Array.from(f64Norm), [0, 1, 0]);

    // 3. Flat seas (D = 0, M > 0) omit the 4 Jacobian Float64Arrays + Int32Array vs displaced (D = M).
    for (const count of [8, 16]) {
      const flatRun = observeBuffers(() =>
        AutoMoviePhysicsFluidWaves.prepareWater(
          {
            ...BASE_WATER,
            waves: {
              type: "gerstner",
              level: 0,
              waves: Array.from({ length: count }, () => ({
                ...WAVE,
                amplitude: 0.2 / count,
                steepness: 0,
              })),
            },
          },
          GRAVITY,
        ),
      );
      const dispRun = observeBuffers(() =>
        AutoMoviePhysicsFluidWaves.prepareWater(
          {
            ...BASE_WATER,
            waves: {
              type: "gerstner",
              level: 0,
              waves: Array.from({ length: count }, () => ({
                ...WAVE,
                amplitude: 0.2 / count,
                steepness: 0.4 / count,
              })),
            },
          },
          GRAVITY,
        ),
      );
      assert.equal(flatRun.value.success, true);
      assert.equal(dispRun.value.success, true);
      assert.ok(
        flatRun.count <= 22 && flatRun.count < dispRun.count,
        `M=${count}: flat (${flatRun.count}) must allocate fewer buffers than displaced (${dispRun.count})`,
      );
      assert.ok(
        flatRun.bytes < dispRun.bytes,
        `M=${count}: flat bytes (${flatRun.bytes}) must stay below displaced (${dispRun.bytes})`,
      );
    }

    const f32Pos = new Float32Array([7, 8, 9]);
    const f32Norm = new Float32Array([4, 5, 6]);
    assert.throws(
      () => frameRun.value.sampleInto(2, f32Pos, 0, f32Norm, 0),
      RangeError,
    );
    assert.deepEqual(Array.from(f32Pos), [7, 8, 9]);
    assert.deepEqual(Array.from(f32Norm), [4, 5, 6]);
  });

  test("still water refuses a one-metre storage error before writing either vector", () => {
    const still = AutoMoviePhysicsFluidWaves.prepareWater(BASE_WATER, GRAVITY);
    assert.ok(still.success);
    const x = 2 ** 25 + 1;
    assert.equal(x - Math.fround(x), 1);
    const frame = still.value.lagrangian(Float64Array.of(x, 0))(0);
    const position = new Float64Array(3);
    frame.sampleInto(0, position);
    assert.deepEqual(Array.from(position), [x, 1.5, 0]);
    const held = new Float32Array([7, 8, 9]);
    const normal = new Float32Array([4, 5, 6]);
    assert.throws(() => frame.sampleInto(0, held, 0, normal, 0), RangeError);
    assert.deepEqual(Array.from(held), [7, 8, 9]);
    assert.deepEqual(Array.from(normal), [4, 5, 6]);
  });
});
