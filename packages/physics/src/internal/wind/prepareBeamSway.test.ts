import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";

describe("prepareBeamSway", () => {
  it.each([8, 16])("reads no custom velocity for %i zero-drag bends", (count) => {
    let reads: number = 0;
    const field = {
      peak: 8,
      at: () => {
        ++reads;
        return CROSSWIND;
      },
    };
    const response = sway({ ...BEAM, drag: 0 }, field);
    for (let i: number = 0; i < count; ++i) {
      const bend = response(i);
      assert.deepEqual(bend.tip, { x: 0, y: 0, z: 0 });
      assert.equal(bend.angle(1), 0);
      assert.throws(() => bend.angle(2), RangeError);
    }
    assert.equal(response.peak, 0);
    assert.equal(reads, 0);
  });

  it("bends a cylindrical beam under a uniform crosswind", () => {
    const response = sway(BEAM, wind({ mean: CROSSWIND }))(5);
    const load = 0.5 * AIR_DENSITY * 8 ** 2 * 0.4;
    const slope = (load * 2 ** 3) / (6 * RIGIDITY);
    const sag = (load * 2 ** 4) / (8 * RIGIDITY);
    const stretch = Math.hypot(1, slope);

    assert.deepEqual(response.axis, { x: 0, y: 0, z: -1 });
    assert.ok(Math.abs(response.tip.x - sag / stretch) < 1e-12);
    assert.ok(Math.abs(response.tip.y + (sag * (1 - 1 / stretch)) / slope) < 1e-12);
    assert.equal(response.tip.z, 0);
    assert.equal(response.angle(0), 0);
    assert.ok(Math.abs(response.angle(0.5) - degrees((slope * 7) / 8)) < 1e-12);
    assert.ok(Math.abs(response.angle(1) - degrees(slope)) < 1e-12);
  });

  it("bends by the density of what flows and by its own drag", () => {
    const turn = (drag: number, density?: number): number =>
      Math.tan((sway({ ...BEAM, drag }, wind({ mean: CROSSWIND, ...(density === undefined ? {} : { density }) }))(1).angle(1) * Math.PI) / 180);
    const plain = turn(1);
    assert.ok(Math.abs(turn(1.2) - 1.2 * plain) < 1e-12);
    // A current of water at the speed that gives the same pressure.
    const slow = Math.sqrt(AIR_DENSITY / 1025);
    const current = sway(BEAM, wind({ mean: { x: slow * CROSSWIND.x, y: 0, z: slow * CROSSWIND.z }, density: 1025 }))(1);
    assert.ok(Math.abs(Math.tan((current.angle(1) * Math.PI) / 180) - plain) < 1e-12);
  });

  it("reads no transverse load under axial flow and reads shear at the midpoint", () => {
    const parallel = sway(BEAM, wind({ mean: { x: 0, y: 8, z: 0 } }))(1);
    assert.deepEqual(parallel.tip, { x: 0, y: 0, z: 0 });
    assert.equal(parallel.angle(1), 0);

    const base = { ...BEAM.base, y: 0 };
    const shear = wind({ mean: CROSSWIND, shear: { height: 1, exponent: 0.2 } });
    const bent = sway({ ...BEAM, base }, shear)(5);
    const reference = sway(BEAM, wind({ mean: CROSSWIND }))(5);
    assert.deepEqual(bent.tip, reference.tip);
  });

  it("reads a custom field once at the tapered beam's midpoint and query time", () => {
    const calls: [IAutoMovieVector3, number][] = [];
    const read = sway(
      { ...BEAM, tip: 0.05 },
      {
        peak: 8,
        at: (point, time) => {
          calls.push([{ ...point }, time]);
          return CROSSWIND;
        },
      },
    );
    assert.deepEqual(calls, []);
    const bend = read(2);
    const load = 0.5 * AIR_DENSITY * 8 ** 2 * 0.35;
    const slope = (load * 2 ** 3) / (3 * RIGIDITY);
    // The compliance integral of u³/(1-u/2) from zero to one.
    const sag = (load * 2 ** 4 * (16 * Math.LN2 - 32 / 3)) / (2 * RIGIDITY);

    assert.deepEqual(calls, [[{ x: 3, y: 2, z: 2 }, 2]]);
    assert.ok(Math.abs(bend.tip.x - sag / Math.hypot(1, slope)) < 1e-12);
    assert.ok(Math.abs(bend.angle(1) - degrees(slope)) < 1e-12);
  });

  it("keeps the prepared gust phase during out-of-order reads", () => {
    const gusts = { intensity: 0.12, length: 4, seed: "breeze" };
    const first = sway(BEAM, wind({ mean: CROSSWIND, gusts }));
    const same = sway(BEAM, wind({ mean: CROSSWIND, gusts: { ...gusts } }));
    const other = sway(
      BEAM,
      wind({ mean: CROSSWIND, gusts: { ...gusts, seed: "wind" } }),
    );
    const initial = first(2).tip;
    assert.ok(Math.abs(first(9).tip.x - initial.x) > 1e-8);
    assert.ok(Math.abs(other(2).tip.x - initial.x) > 1e-8);
    assert.deepEqual(same(2).tip, initial);
    assert.deepEqual(first(2).tip, initial);
  });

  it("preserves bound velocities and bends across gust and damping edits and undo", () => {
    const air = { mean: { ...CROSSWIND }, gusts: { intensity: 0.15, length: 4, seed: "north" } };
    const beam = { ...BEAM, damping: 0.2 };
    const bind = (input: IAutoMovieWind, model: AutoMoviePhysicsWind.ICantilever) => {
      const field = wind(input);
      const response = sway(model, field);
      return (t: number) => {
        const bend = response(t);
        return {
          velocity: field.at(BEAM.base, t), peak: response.peak,
          tip: bend.tip, axis: bend.axis, angle: bend.angle(0.75),
        };
      };
    };
    const held = bind(air, beam);
    const baseline = bind(structuredClone(air), structuredClone(beam));
    for (const edited of [true, false]) {
      air.gusts.seed = edited ? "south" : "north";
      beam.damping = edited ? 0.8 : 0.2;
      const current = bind(air, beam);
      const fresh = bind(structuredClone(air), structuredClone(beam));
      for (const t of [1.25, 0, 1.25]) {
        assert.deepEqual(current(t), fresh(t));
        assert.deepEqual(held(t), baseline(t));
        if (edited) {
          assert.notDeepEqual(current(t).velocity, held(t).velocity);
          assert.notDeepEqual(current(t).tip, held(t).tip);
        } else assert.deepEqual(current(t), held(t));
      }
    }
  });

  it("bounds the tip's turn at every second by its greatest load", () => {
    const steady = sway(BEAM, wind({ mean: CROSSWIND }));
    assert.ok(Math.abs(steady.peak - steady(0).angle(1)) < 1e-12);
    assert.equal(sway(BEAM, wind({ mean: { x: 0, y: 8, z: 0 } })).peak, 0);

    const gusts = { intensity: 0.3, length: 4, seed: "breeze" };
    const gusty = sway(BEAM, wind({ mean: CROSSWIND, gusts }));
    let greatest: number = 0;
    for (let t: number = 0; t < 600; t += 0.05)
      greatest = Math.max(greatest, Math.abs(gusty(t).angle(1)));
    assert.ok(greatest > steady.peak && greatest <= gusty.peak);

    // A field that only promises its speed may blow across at all of it.
    const custom = sway(BEAM, { at: () => CROSSWIND, peak: 8 });
    assert.ok(Math.abs(custom.peak - custom(0).angle(1)) < 1e-12);
    assert.equal(sway(BEAM, { at: () => CROSSWIND, peak: Infinity }).peak, 90);
  });

  it("tells each number without a meaning and sways as the rest allows", () => {
    const steady = wind({ mean: CROSSWIND });
    const plain = sway(BEAM, steady)(1).angle(1);
    const upright = { ...BEAM, direction: { x: 0, y: 0, z: 0 } };
    for (const [beam, axis, turn] of [
      [{ ...BEAM, tip: 0 }, "beam.tip", 0],
      [{ ...BEAM, length: -2 }, "beam.length", 0],
      [{ ...BEAM, stiffness: 0 }, "beam.stiffness", 0],
      [{ ...BEAM, density: 0 }, "beam.density", plain],
      [{ ...BEAM, damping: 0 }, "beam.damping", plain],
      [{ ...BEAM, drag: -1 }, "beam.drag", plain],
      [upright, "beam.direction", plain],
    ] as const) {
      const result = AutoMoviePhysicsWind.sway(beam, steady);
      assert.ok(!result.success);
      assert.deepEqual(result.errors.map((error) => [error.cause, error.axis]), [["beam", axis]]);
      assert.equal(result.value(1).angle(1), turn);
      assert.equal(result.value.peak, turn);
    }
  });

  it("warns of a drag that nobody states and of a field that is read as a steady load", () => {
    const custom: AutoMoviePhysicsWind.IField = { at: () => CROSSWIND, peak: 8 };
    const known = wind({ mean: CROSSWIND });
    const stated = { ...BEAM, drag: 1 };
    // Without a mass the beam has no swing of its own, so it does follow every load at once.
    const massless = { ...stated, density: 0 };
    for (const [beam, field, axes] of [
      [BEAM, known, ["beam.drag"]],
      [BEAM, custom, ["beam.drag", "field.at"]],
      [stated, custom, ["field.at"]],
      [stated, known, []],
      [massless, custom, []],
    ] as const) {
      const { warnings = [] } = AutoMoviePhysicsWind.sway(beam, field);
      assert.deepEqual(warnings.map(({ axis }) => axis), axes);
      assert.ok(warnings.every(({ kind, severity }) => kind === "missing" && severity === "warning"));
    }
    // The swings a second up to which the reading holds: sqrt(3 E I / (m L³)) over a turn, at a mass of ρ π r² L.
    const own = Math.sqrt((3 * RIGIDITY) / (600 * Math.PI * 0.1 ** 2 * 2 * 2 ** 3)) / (2 * Math.PI);
    const { warnings } = AutoMoviePhysicsWind.sway(stated, custom);
    assert.ok(Math.abs(warnings![0]!.value - own) < 1e-12);
  });

  it("follows each gust at once without a mass and damps it more beyond the critical ratio", () => {
    const gusts = { intensity: 0.3, length: 4, seed: "breeze" };
    const gusty = wind({ mean: CROSSWIND, gusts });
    const light = AutoMoviePhysicsWind.sway({ ...BEAM, density: 0 }, gusty).value;
    const steady = sway(BEAM, wind({ mean: CROSSWIND }))(0).angle(1);
    const slope = (angle: number): number => Math.tan((angle * Math.PI) / 180);
    const middle = { x: 3, y: 2, z: 2 };
    for (const t of [0, 1.3, 7]) {
      const swell = gusty.at(middle, t).x / CROSSWIND.x - 1;
      // The load is linear in the gust about its mean.
      assert.ok(Math.abs(slope(light(t).angle(1)) - slope(steady) * (1 + 2 * swell)) < 1e-12);
    }
    assert.ok(sway({ ...BEAM, damping: 2 }, gusty).peak < sway(BEAM, gusty).peak);
  });

  it("refuses out-of-range length ratios on angle()", () => {
    const active = sway(BEAM, wind({ mean: CROSSWIND }))(1);
    const calm = sway(BEAM, wind({ mean: { x: 0, y: 0, z: 0 } }))(1);
    for (const bend of [active, calm]) {
      for (const bad of [-0.01, 1.01])
        assert.throws(() => bend.angle(bad), RangeError);
    }
  });

  it("rescales prepare, sway, and plates consistently across length, time, and mass units", () => {
    const sL: number = 2.5;
    const sT: number = 1.6;
    const sM: number = 3.2;
    const sV: number = sL / sT;
    const sRho: number = sM / (sL ** 3);
    const sE: number = sM / (sL * sT * sT);

    const baseWind: IAutoMovieWind = {
      mean: CROSSWIND,
      density: AIR_DENSITY,
      shear: { height: 2, exponent: 0.2 },
      gusts: { intensity: 0.2, length: 4, seed: "scale" },
    };
    const scaledWind: IAutoMovieWind = {
      mean: { x: CROSSWIND.x * sV, y: CROSSWIND.y * sV, z: CROSSWIND.z * sV },
      density: AIR_DENSITY * sRho,
      shear: { height: 2 * sL, exponent: 0.2 },
      gusts: { intensity: 0.2, length: 4 * sL, seed: "scale" },
    };
    const scaledBeam: AutoMoviePhysicsWind.ICantilever = {
      base: { x: BEAM.base.x * sL, y: BEAM.base.y * sL, z: BEAM.base.z * sL },
      direction: BEAM.direction,
      length: BEAM.length * sL,
      radius: BEAM.radius * sL,
      tip: BEAM.tip * sL,
      stiffness: BEAM.stiffness * sE,
      density: BEAM.density * sRho,
      area: BEAM.area * sL * sL,
      damping: BEAM.damping,
    };

    const f0 = wind(baseWind);
    const f1 = wind(scaledWind);
    const v0 = f0.at({ x: 3, y: 2, z: 2 }, 1.5);
    const v1 = f1.at({ x: 3 * sL, y: 2 * sL, z: 2 * sL }, 1.5 * sT);
    assert.ok(Math.abs(v1.x - v0.x * sV) < 1e-11);
    assert.ok(Math.abs(v1.y - v0.y * sV) < 1e-11);
    assert.ok(Math.abs(v1.z - v0.z * sV) < 1e-11);

    const sw0 = sway(BEAM, f0);
    const sw1 = sway(scaledBeam, f1);
    assert.ok(Math.abs(sw1.peak - sw0.peak) < 1e-10);
    const b0 = sw0(1.5);
    const b1 = sw1(1.5 * sT);
    assert.ok(Math.abs(b1.angle(0.5) - b0.angle(0.5)) < 1e-10);
    assert.ok(Math.abs(b1.angle(1) - b0.angle(1)) < 1e-10);
    assert.ok(Math.abs(b1.tip.x - b0.tip.x * sL) < 1e-10);
    assert.ok(Math.abs(b1.tip.y - b0.tip.y * sL) < 1e-10);

    const p0 = AutoMoviePhysicsWind.plates(BEAM, baseWind);
    const p1 = AutoMoviePhysicsWind.plates(scaledBeam, scaledWind);
    assert.ok(p0.success && p1.success);
    assert.ok(Math.abs(p1.value.slope / p0.value.slope - (sT * sT) / (sL * sL)) < 1e-10);
    assert.ok(Math.abs(p1.value.peak(5 * sL) - p0.value.peak(5)) < 1e-10);
  });
});

const BEAM: AutoMoviePhysicsWind.ICantilever = {
  base: { x: 3, y: 1, z: 2 },
  direction: { x: 0, y: 1, z: 0 },
  length: 2,
  radius: 0.1,
  tip: 0.1,
  stiffness: 1e7,
  density: 600,
  area: 0.4,
  damping: 0.2,
};
const CROSSWIND: IAutoMovieVector3 = { x: 8, y: 0, z: 0 };
const RIGIDITY: number = (BEAM.stiffness * Math.PI * 0.1 ** 4) / 4;

function wind(props: IAutoMovieWind): AutoMoviePhysicsWind.IField {
  const result = AutoMoviePhysicsWind.prepare(props);
  assert.ok(result.success);
  return result.value;
}

function sway(
  beam: AutoMoviePhysicsWind.ICantilever,
  field: AutoMoviePhysicsWind.IField,
): AutoMoviePhysicsWind.ISway {
  const result = AutoMoviePhysicsWind.sway(beam, field);
  assert.ok(result.success);
  return result.value;
}

function degrees(slope: number): number {
  return (Math.atan(slope) * 180) / Math.PI;
}
