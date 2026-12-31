import assert from "node:assert/strict";
import { describe, it } from "vitest";
import type { IAutoMovieVector3, IAutoMovieWind } from "@automovie/interface";

import { AutoMoviePhysicsWind } from "../../physics/dynamics/AutoMoviePhysicsWind";
import { AIR_DENSITY } from "../physical-air/AIR_DENSITY";
import { prepareWindShare } from "./prepareWindShare";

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

  it("tells a field without a density and takes the air for it", () => {
    const beam = { ...BEAM, drag: 1 };
    const field: AutoMoviePhysicsWind.IField = { at: () => CROSSWIND, peak: 8 };
    const thin: AutoMoviePhysicsWind.IField = { ...field, density: 0 };
    const [swayed, turned] = [AutoMoviePhysicsWind.sway(beam, thin), AutoMoviePhysicsWind.plates(beam, thin)];
    for (const answer of [swayed, turned]) {
      assert.ok(!answer.success);
      assert.deepEqual(answer.errors.map(({ cause, axis }) => [cause, axis]), [["wind", "field.density"]]);
    }
    assert.equal(swayed.value.peak, sway(beam, field).peak);
    assert.equal(turned.value.peak(3), AutoMoviePhysicsWind.plates(beam, field).value.peak(3));
  });

  it("warns of a wind that can bend the tip to a slope of 1, and not under shear, where the height decides", () => {
    const beam = { ...BEAM, drag: 1 };
    // The slope by hand is ρ v² A L³ / (12 E I) with 0.4 square metres over the length of 2.
    const limit: number = Math.sqrt((12 * RIGIDITY) / (AIR_DENSITY * 0.4 * 2 ** 3));
    for (const [share, axes] of [[0.999, []], [1.001, ["beam.stiffness"]]] as const) {
      const mean = { x: share * limit, y: 0, z: 0 };
      for (const { warnings = [] } of [
        AutoMoviePhysicsWind.sway(beam, wind({ mean })),
        AutoMoviePhysicsWind.plates(beam, { mean }),
      ]) {
        assert.deepEqual(warnings.map(({ axis }) => axis), axes);
        for (const { value } of warnings) assert.ok(Math.abs(value - share * share) < 1e-12);
      }
      const sheared = AutoMoviePhysicsWind.plates(beam, { mean, shear: { height: 1, exponent: 0.2 } });
      assert.deepEqual(sheared.warnings ?? [], []);
      assert.equal(sheared.value.peak(1) >= 45, share > 1);
    }
  });

  it("turns within s³ / 2 of a bent beam under a load that keeps its way, and within 3 s³ / 2 under a press that turns with it", () => {
    for (const slope of [0.1, 0.3, 0.6, 0.9]) {
      const speed: number = Math.sqrt((slope * 12 * RIGIDITY) / (AIR_DENSITY * 0.4 * 2 ** 3));
      const bend = sway({ ...BEAM, drag: 1 }, wind({ mean: { x: speed, y: 0, z: 0 } }))(0);
      const turn: number = (bend.angle(1) * Math.PI) / 180;
      assert.ok(Math.abs(Math.tan(turn) - slope) < 1e-12);
      for (const [turns, power, bound] of [[false, 1, slope ** 3 / 2], [true, 3, (3 * slope ** 3) / 2]] as const) {
        const { tip: bent, middle } = bentTurns(slope, turns);
        assert.ok(bent <= slope + 1e-5 && bent >= slope * Math.cos(slope) ** power - 1e-5);
        assert.ok(Math.abs(turn - bent) <= bound + 1e-5, `${slope}: ${turn} for ${bent}`);
        // An even load gives a straight cylinder 7/8 of the slope of its tip halfway along.
        const half: number = (7 / 8) * slope;
        assert.ok(middle <= half + 1e-5 && middle >= half * Math.cos(slope) ** power - 1e-5);
        const halfTurn: number = (bend.angle(0.5) * Math.PI) / 180;
        assert.ok(Math.abs(halfTurn - middle) <= (7 / 8) * bound + 1e-5, `${slope}: ${halfTurn} for ${middle}`);
      }
    }
  });

  it("holds the static slope of an uneven load between those of its weakest and its strongest metre", () => {
    const shear = { height: 1, exponent: 0.2 };
    // The beam stands on the ground, where the shear leaves no wind, and its own width shrinks to the tip.
    const { length, stiffness, area } = BEAM;
    const base = { ...BEAM.base, y: 0 };
    for (const tip of [0.1, 0.05]) {
      const radius = (u: number): number => 0.1 + (tip - 0.1) * u;
      const press = (u: number, even: boolean): number => {
        const speed: number = 8 * ((even ? 0.5 : u) * length) ** shear.exponent;
        const width: number = even ? 0.1 + tip : 2 * radius(u);
        return 0.5 * AIR_DENSITY * speed * speed * (width + area / length);
      };
      const slope = (even: boolean): number => tipSlope((u) => press(u, even), radius, length, stiffness);
      const beam = { ...BEAM, base, tip, drag: 1 };
      const law: number = Math.tan((sway(beam, wind({ mean: CROSSWIND, shear }))(0).angle(1) * Math.PI) / 180);
      // An even load is what the law itself takes.
      assert.ok(Math.abs(slope(true) / law - 1) < 1e-5);
      const shares = Array.from({ length: 1001 }, (_, i) => press(i / 1000, false) / press(0.5, true));
      const ratio: number = slope(false) / law;
      assert.ok(ratio > Math.min(...shares) && ratio < Math.max(...shares));
      assert.ok(Math.abs(ratio - 1) > 0.01);
    }
  });

  it("sways in gusts by the stiffness, the mass and the mode that the law writes out", () => {
    const gusts = { intensity: 0.2, length: 4, seed: "law" };
    const field = wind({ mean: CROSSWIND, gusts });
    const { harmonics } = prepareWindShare(CROSSWIND.x, undefined, gusts);
    const stalk = { ...BEAM, length: 0.4, radius: 0.002, tip: 0.0005, stiffness: 2e9, density: 500, area: 0.002 };
    for (const beam of [BEAM, { ...BEAM, tip: 0.05 }, stalk]) {
      const { length, radius, tip, stiffness, density, area, damping } = beam;
      const taper: number = tip / radius;
      const rest: number = 1 - taper;
      const rigidity: number = (stiffness * Math.PI * radius ** 4) / 4;
      const load: number = 0.5 * AIR_DENSITY * (radius + tip + area / length);
      const mass: number = (density * Math.PI * length * (radius * radius + radius * tip + tip * tip)) / 3;
      const omega: number = Math.sqrt((3 * rigidity * taper) / (mass * length ** 3));
      const compliance: number = rest === 0
        ? 1 / 4
        : (-Math.log(taper) - rest * (1 + rest * (1 / 2 + rest / 3))) / rest ** 4;
      const steady: number = CROSSWIND.x ** 2;
      const read = sway({ ...beam, drag: 1 }, field);
      for (const t of [0, 0.7, 3.1, 9.4]) {
        let pressure: number = steady;
        for (let i: number = 0; i < harmonics.length; i += 4) {
          const x: number = harmonics[i + 2]! / omega;
          const [stiff, damped] = [1 - x * x, 2 * damping * x];
          const phase: number = harmonics[i + 1]! * beam.base.x + harmonics[i + 3]! + Math.atan2(damped, stiff);
          pressure += (2 * steady * harmonics[i]! * Math.cos(phase - harmonics[i + 2]! * t)) / Math.hypot(stiff, damped);
        }
        const slope: number = (pressure * load * length ** 3) / (6 * rigidity * taper);
        const out: number = (pressure * load * length ** 4 * compliance) / (2 * rigidity * Math.hypot(1, slope));
        const bend = read(t);
        assert.ok(Math.abs(bend.angle(1) / degrees(slope) - 1) < 1e-12, `${bend.angle(1)} for ${degrees(slope)}`);
        assert.ok(Math.abs(bend.tip.x / out - 1) < 1e-12, `${bend.tip.x} for ${out}`);
        const half: number = slope * (1 - 1 / (1 + taper) ** 3);
        assert.ok(Math.abs(bend.angle(0.5) / degrees(half) - 1) < 1e-12);
        // The displacement tilts down by half the turn of the tip.
        const down: number = out * Math.tan(Math.atan(slope) / 2);
        assert.ok(Math.abs(bend.tip.y / down + 1) < 1e-12);
        assert.equal(bend.tip.z, 0);
        assert.deepEqual(bend.axis, { x: 0, y: 0, z: -1 });
      }
    }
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

/**
 * The turns of a bent cylinder at its tip and halfway along, whose moments are taken where its parts have moved to,
 * in radians.
 *
 * @param slope The slope of the tip by the moments of the straight beam under the same even load.
 * @param turns Whether the load presses square to each piece by the square of its share of the wind.
 */
function bentTurns(slope: number, turns: boolean): { readonly tip: number; readonly middle: number } {
  const count: number = 400;
  const step: number = 1 / count;
  let angles: number[] = Array.from({ length: count }, () => 0);
  let tip: number = 0;
  for (let round: number = 0; round < 80; ++round) {
    // Sum the force and its moment from the tip down, both over the bending stiffness.
    let across: number = 0;
    let along: number = 0;
    let moment: number = 0;
    const bends: number[] = [];
    for (let i: number = count - 1; i >= 0; --i) {
      const [sine, cosine] = [Math.sin(angles[i]!), Math.cos(angles[i]!)];
      const press: number = 6 * slope * step * (turns ? cosine * cosine : 1);
      const [sideways, down] = turns ? [press * cosine, press * sine] : [press, 0];
      // The half of the piece beyond its middle has the half of its load.
      const lever = (a: number, d: number): number => (a * cosine + d * sine) * (step / 2);
      moment += lever(across + sideways / 4, along + down / 4);
      bends[i] = moment;
      moment += lever(across + (3 * sideways) / 4, along + (3 * down) / 4);
      across += sideways;
      along += down;
    }
    tip = 0;
    // Half of the way to the new shape, so that a weaker press cannot make the rounds swing.
    angles = angles.map((angle, i) => {
      const middle: number = tip + (bends[i]! * step) / 2;
      tip += bends[i]! * step;
      return (angle + middle) / 2;
    });
  }
  // The two pieces that meet halfway have their middles half a piece to each side of it.
  return { tip, middle: (angles[count / 2 - 1]! + angles[count / 2]!) / 2 };
}

/** The slope of the tip of a straight round beam under a load for each metre, by sums over small pieces. */
function tipSlope(
  load: (share: number) => number,
  radius: (share: number) => number,
  length: number,
  stiffness: number,
): number {
  const count: number = 4000;
  const step: number = length / count;
  let force: number = 0;
  let moment: number = 0;
  let slope: number = 0;
  for (let i: number = count - 1; i >= 0; --i) {
    const share: number = (i + 0.5) / count;
    const piece: number = load(share) * step;
    // The moment at the middle of the piece, from what lies beyond it.
    const middle: number = moment + (force * step) / 2 + (piece * step) / 8;
    slope += (middle * step) / (stiffness * circle(radius(share)));
    moment += force * step + (piece * step) / 2;
    force += piece;
  }
  return slope;
}

/** The second moment of area of a disc. */
function circle(radius: number): number {
  return (Math.PI * radius ** 4) / 4;
}

function degrees(slope: number): number {
  return (Math.atan(slope) * 180) / Math.PI;
}
