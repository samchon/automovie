import { nclose } from "@automovie/config";
import type { IAutoMovieRigMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBeamMechanics } from "../index";
import { acceptedProperty as accepted } from "../internal/test/acceptedProperty";

const ZERO = { x: 0, y: 0, z: 0 };
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function pointMass(mass: number, x: number): IAutoMovieRigMass {
  return { mass, centre: { x, y: 0, z: 0 }, moments: ZERO, products: ZERO };
}

describe("Tapered beam elasticity, subtree turning inertia, and critical damping", (): void => {
  const beam: AutoMoviePhysicsBeamMechanics.ITaperedBeam = {
    length: 2,
    radius: 0.02,
    tip: 0.01,
    stiffness: 1e9,
  };

  test("balances large and small radii without forming a fourth power", () => {
    for (const radius of [2 ** 280, 2 ** -280]) {
      const value = accepted(AutoMoviePhysicsBeamMechanics.hingeStiffness({
        radius, tip: 1 / radius, length: radius, stiffness: 1 / radius,
      }));
      assert.equal(value, 3 * Math.PI / 4);
    }
  });

  test("restores beam section, stiffness, damping, inertia and hinge after edits and skips uncarried work", () => {
    const law = AutoMoviePhysicsBeamMechanics;
    const baseI = law.circularSecondMoment(0.02);
    assert.notDeepEqual(law.circularSecondMoment(0.04), baseI);
    assert.deepEqual(law.circularSecondMoment(0.02), baseI);

    const beamInput = { ...beam };
    const baseK = law.hingeStiffness(beamInput);
    beamInput.radius = 0.04;
    const editedK = law.hingeStiffness(beamInput);
    assert.notDeepEqual(editedK, baseK);
    assert.deepEqual(editedK, law.hingeStiffness(structuredClone(beamInput)));
    beamInput.radius = beam.radius;
    assert.deepEqual(law.hingeStiffness(beamInput), baseK);

    const dampInput = { stiffness: 100, inertia: 4, damping: 0.25 };
    const baseC = law.criticalDamping(dampInput);
    dampInput.damping = 0;
    const undamped = law.criticalDamping(dampInput);
    assert.deepEqual(undamped, { success: true, value: 0 });
    dampInput.damping = 0.25;
    assert.deepEqual(law.criticalDamping(dampInput), baseC);
    assert.deepEqual(law.criticalDamping(dampInput), law.criticalDamping(structuredClone(dampInput)));

    for (const count of [8, 16]) {
      let reads = 0;
      const masses = Array.from({ length: count }, () => pointMass(2, 3));
      const links = Array.from({ length: count }, (_, i) => ({
        id: String(i),
        get mass() {
          ++reads;
          return masses[i]!;
        },
      }));
      const props = {
        ...beam,
        damping: 0.1,
        link: "0",
        axis: { x: 0, y: 1, z: 0 },
        joints: [],
        links,
      };
      const first = law.beamHinge(props);
      assert.equal(reads, 1);
      masses[0] = pointMass(0, 0);
      const zeroInertia = law.beamHinge(props);
      assert.equal(zeroInertia.success, true);
      assert.equal(zeroInertia.value.inertia, 0);
      assert.equal(zeroInertia.value.damping, 0);
      masses[0] = pointMass(2, 3);
      const restored = law.beamHinge(props);
      assert.equal(reads, 3);
      assert.deepEqual(restored, first);
      assert.deepEqual(restored, law.beamHinge({
        ...beam,
        damping: 0.1,
        link: "0",
        axis: { x: 0, y: 1, z: 0 },
        joints: [],
        links: Array.from({ length: count }, (_, i) => ({ id: String(i), mass: pointMass(2, 3) })),
      }));
    }
  });

  test.each([8, 16])("reads only carried masses among %i link declarations", (count) => {
    let reads = 0;
    const links = Array.from({ length: count }, (_, i) => ({
      id: String(i),
      get mass() {
        ++reads;
        return pointMass(2, 3);
      },
    }));
    const value = accepted(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
      link: "0", axis: { x: 0, y: 1, z: 0 }, joints: [], links,
    }));
    assert.equal(value, 18);
    assert.equal(reads, 1);
  });

  test("refuses a negative principal minor or triangle-inequality violation even when the selected axis has positive inertia", () => {
    const invalidTensors: readonly { readonly moments: { x: number; y: number; z: number }; readonly products: { x: number; y: number; z: number } }[] = [
      { moments: { x: 1, y: 1, z: 1 }, products: { x: 2, y: 0, z: 0 } },
      { moments: { x: 1, y: 1, z: 1 }, products: { x: -0.75, y: 0.75, z: 0.75 } },
      // Principal moments (1, 2, 4) violate the rigid-body triangle inequality (1 + 2 < 4).
      { moments: { x: 1, y: 2, z: 4 }, products: ZERO },
      { moments: { x: 1, y: 2, z: 4 }, products: { x: 0.5, y: 0.25, z: -0.3 } },
      // Positive definite rotated tensor with eigenvalues (0.9, 2, 3.1): 0.9 + 2 < 3.1.
      { moments: { x: 2, y: 2, z: 2 }, products: { x: 1.1, y: 0, z: 0 } },
    ];
    for (const { moments, products } of invalidTensors) {
      const mass = { mass: 1, centre: ZERO, moments, products };
      const result = AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
        link: "base", axis: { x: 1, y: 0, z: 0 }, joints: [],
        links: [{ id: "base", mass }],
      });
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0]!.kind, "range");
      const hinged = AutoMoviePhysicsBeamMechanics.beamHinge({
        ...beam, damping: 0.1, link: "base", axis: { x: 1, y: 0, z: 0 }, joints: [],
        links: [{ id: "base", mass }],
      });
      assert.ok(!hinged.success);
      assert.equal(hinged.value.inertia, null);
      assert.equal(hinged.value.damping, null);
      assert.equal(hinged.errors[0]!.kind, "range");
    }
    // Boundary physical tensors (thin rod, flat plate, 45-degree rotated plate) remain accepted.
    for (const { moments, products } of [
      { moments: { x: 1, y: 1, z: 0 }, products: ZERO },
      { moments: { x: 1, y: 1, z: 2 }, products: ZERO },
      { moments: { x: 1, y: 1.5, z: 1.5 }, products: { x: 0.5, y: 0, z: 0 } },
    ]) {
      const ok = AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
        link: "base", axis: { x: 1, y: 0, z: 0 }, joints: [],
        links: [{ id: "base", mass: { mass: 1, centre: ZERO, moments, products } }],
      });
      assert.equal(ok.success, true);
      assert.equal(ok.value, 1);
    }
  });

  test("distinguishes an undamped hinge from invalid section, elastic and damping inputs", (): void => {
    const law = AutoMoviePhysicsBeamMechanics;
    assert.equal(accepted(law.criticalDamping({ stiffness: 1, inertia: 2, damping: 0 })), 0);
    for (const [result, fields] of [
      [law.circularSecondMoment(-1), ["radius"]],
      [law.hingeStiffness({ length: -1, radius: -1, tip: -1, stiffness: -1 }),
        ["length", "radius", "tip", "stiffness"]],
      [law.criticalDamping({ stiffness: -1, inertia: -1, damping: -1 }),
        ["stiffness", "inertia", "damping"]],
    ] as const) {
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map(({ kind }) => kind), fields.map(() => "range"));
      result.errors.forEach(({ reason }, index) => assert.ok(reason.startsWith(fields[index]!)));
    }
    // A limit value is a stated input. Only what the law makes of it can lie outside the range.
    for (const overflow of [
      law.circularSecondMoment(1e100),
      law.circularSecondMoment(Infinity),
      law.hingeStiffness({ ...beam, stiffness: Infinity }),
      law.criticalDamping({ stiffness: Infinity, inertia: 2, damping: 0.5 }),
    ]) {
      assert.equal(overflow.success, false);
      assert.equal(overflow.value, null);
      assert.deepEqual(overflow.errors.map(({ kind, value }) => [kind, value]), [["range", null]]);
    }
    // An unboundedly long beam has no stiffness left at its hinge.
    assert.equal(accepted(law.hingeStiffness({ ...beam, length: Infinity })), 0);
  });

  test("reports missing and invalid carried masses together and scales inertia with mass and squared length", (): void => {
    const law = AutoMoviePhysicsBeamMechanics;
    const props = {
      link: "a", axis: { x: 0, y: 0, z: 1 },
      joints: [{ parent: "a", child: "b", frame: { position: ZERO, rotation: IDENTITY } }],
    };
    const mixed = law.subtreeTurningInertia({
      ...props, links: [{ id: "a", mass: null }, { id: "b", mass: pointMass(-2, 1) }],
    });
    assert.equal(mixed.success, false);
    assert.equal(mixed.value, null);
    assert.deepEqual(mixed.errors.map(({ kind }) => kind), ["range"]);
    assert.deepEqual(mixed.warnings?.map(({ kind }) => kind), ["missing"]);
    for (const [mass, length] of [[1, 1], [3, 2.5]] as const) {
      const result = law.subtreeTurningInertia({
        ...props,
        links: [{ id: "a", mass: pointMass(mass, length) }, { id: "b", mass: pointMass(2 * mass, 2 * length) }],
      });
      assert.ok(nclose(accepted(result), 9 * mass * length * length, 1e-12));
    }
  });

  test("matches numerical tip deflection integration of a tapered round cantilever", (): void => {
    const k: number = accepted(AutoMoviePhysicsBeamMechanics.hingeStiffness(beam));
    let aside: number = 0;
    const steps: number = 20_000;
    for (let step: number = 0; step < steps; ++step) {
      const left: number = beam.length - ((step + 0.5) * beam.length) / steps;
      const radius: number =
        beam.tip + ((beam.radius - beam.tip) * left) / beam.length;
      const second: number = accepted(AutoMoviePhysicsBeamMechanics.circularSecondMoment(radius));
      aside += ((left * left) / (beam.stiffness * second)) * (beam.length / steps);
    }
    assert.ok(nclose((beam.length * beam.length) / k / aside, 1, 0.001));
  });

  test("aggregates carried subtree turning inertia regardless of joint ordering and computes critical damping", (): void => {
    const joints: readonly AutoMoviePhysicsBeamMechanics.IJointEdge[] = [
      // Deliberately list child joint before parent joint to confirm order independence.
      { parent: "cap", child: "tip", frame: { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY } },
      { parent: "rod", child: "cap", frame: { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY } },
      { parent: "root", child: "rod", frame: { position: { x: 3, y: 0, z: 0 }, rotation: IDENTITY } },
    ];
    const links: readonly AutoMoviePhysicsBeamMechanics.ILinkMass[] = [
      { id: "root", mass: null },
      { id: "rod", mass: pointMass(1, 1) },
      { id: "cap", mass: pointMass(2, 0) },
      { id: "tip", mass: pointMass(0.5, 0) },
    ];
    // 1 kg at 1 m + 2 kg at 2 m + 0.5 kg at 3 m = 1 + 8 + 4.5 = 13.5 kg·m².
    const inertia: number | null = accepted(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
      link: "rod",
      axis: { x: 0, y: 0, z: 5 },
      joints,
      links,
    }));
    assert.ok(inertia !== null && nclose(inertia, 13.5, 1e-12));

    const result = AutoMoviePhysicsBeamMechanics.beamHinge({
      ...beam,
      damping: 0.1,
      link: "rod",
      axis: { x: 0, y: 0, z: 1 },
      joints,
      links,
    });
    assert.equal(result.success, true);
    assert.equal(result.warnings, undefined);
    assert.equal(result.value.friction, 0);
    assert.ok(result.value.damping !== null);
    assert.ok(
      nclose(
        result.value.damping,
        2 * 0.1 * Math.sqrt(result.value.stiffness * 13.5),
        1e-12,
      ),
    );
  });

  test("reports a missing warning and leaves damping null when any carried link has no mass", (): void => {
    const result = AutoMoviePhysicsBeamMechanics.beamHinge({
      ...beam,
      damping: 0.1,
      link: "rod",
      axis: { x: 0, y: 0, z: 1 },
      joints: [
        { parent: "root", child: "rod", frame: { position: { x: 3, y: 0, z: 0 }, rotation: IDENTITY } },
        { parent: "rod", child: "cap", frame: { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY } },
      ],
      links: [
        { id: "root", mass: null },
        { id: "rod", mass: pointMass(1, 1) },
        { id: "cap", mass: null },
      ],
    });
    assert.equal(result.success, true);
    assert.ok(result.value.stiffness > 0);
    assert.equal(result.value.inertia, null);
    assert.equal(result.value.damping, null);
    assert.deepEqual(
      (result.warnings ?? []).map(({ kind }) => kind),
      ["missing"],
    );
  });

  test("rescales second moment, hinge stiffness, inertia, and critical damping by physical units", (): void => {
    const sL: number = 2.5;
    const sM: number = 3.0;
    const sT: number = 0.8;
    const baseI: number = accepted(AutoMoviePhysicsBeamMechanics.circularSecondMoment(beam.radius));
    const scaledI: number = accepted(AutoMoviePhysicsBeamMechanics.circularSecondMoment(beam.radius * sL));
    assert.ok(nclose(scaledI / baseI, sL ** 4, 1e-12));

    const baseK: number = accepted(AutoMoviePhysicsBeamMechanics.hingeStiffness(beam));
    const scaledK: number = accepted(AutoMoviePhysicsBeamMechanics.hingeStiffness({
      length: beam.length * sL,
      radius: beam.radius * sL,
      tip: beam.tip * sL,
      stiffness: beam.stiffness * (sM / (sL * sT * sT)),
    }));
    assert.ok(nclose(scaledK / baseK, (sM * sL * sL) / (sT * sT), 1e-12));

    const baseJ: number = 9;
    const scaledJ: number = baseJ * sM * sL * sL;
    const baseC: number = accepted(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: baseK,
      inertia: baseJ,
      damping: 0.15,
    }));
    const scaledC: number = accepted(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: scaledK,
      inertia: scaledJ,
      damping: 0.15,
    }));
    assert.ok(nclose(scaledC / baseC, (sM * sL * sL) / sT, 1e-12));

    // Extreme-scale overflow/underflow regression for criticalDamping and circularSecondMoment.
    const hugeDamping: number = accepted(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: 1e200,
      inertia: 1e200,
      damping: 0.5,
    }));
    assert.ok(Number.isFinite(hugeDamping), `expected 1e200, got ${hugeDamping}`);
    assert.ok(Math.abs(hugeDamping - 1e200) <= 1e-12 * 1e200);

    const tinyDamping: number = accepted(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: 1e-200,
      inertia: 1e-200,
      damping: 0.5,
    }));
    assert.ok(tinyDamping > 0 && Number.isFinite(tinyDamping), `expected 1e-200, got ${tinyDamping}`);
    assert.ok(Math.abs(tinyDamping - 1e-200) <= 1e-12 * 1e-200);

    const hugeMoment: number = accepted(AutoMoviePhysicsBeamMechanics.circularSecondMoment(1e77));
    const expectedMoment: number = (Math.PI / 4) * 1e154 * 1e154;
    assert.ok(Number.isFinite(hugeMoment), `expected finite moment, got ${hugeMoment}`);
    assert.ok(Math.abs(hugeMoment - expectedMoment) <= 1e-12 * expectedMoment);
  });

  test("projects rotated link inertia tensors with nonzero moments and off-diagonal products", (): void => {
    // Child frame rotated +90 deg about X: maps child Y -> parent Z, child Z -> parent -Y.
    // Axis along parent (0, 1/sqrt(2), 1/sqrt(2)) rotates via R^T into child (0, 1/sqrt(2), -1/sqrt(2)).
    const rotX90 = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const inertia: number | null = accepted(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
      link: "base",
      axis: { x: 0, y: 1, z: 1 },
      joints: [
        { parent: "base", child: "arm", frame: { position: { x: 2, y: 0, z: 0 }, rotation: rotX90 } },
      ],
      links: [
        {
          id: "base",
          mass: {
            mass: 0,
            centre: ZERO,
            moments: { x: 2.5, y: 2, z: 4 },
            products: { x: 0.5, y: 0.25, z: -0.3 },
          },
        },
        {
          id: "arm",
          mass: {
            mass: 3,
            centre: { x: 0, y: 1, z: 0 },
            moments: { x: 5, y: 6, z: 8 },
            products: { x: 1.2, y: -0.4, z: 0.7 },
          },
        },
      ],
    }));
    // Base: u = (0, s, s), s = 1/sqrt(2) -> 2*(0.5) + 4*(0.5) + 2*0.5*(0.5) = 3.5.
    // Arm local axis: R^T u = (0, s, -s) -> 6*(0.5) + 8*(0.5) + 2*1.2*(-0.5) = 7 - 1.2 = 5.8.
    // Arm centre in base frame: (2, 0, 0) + R(0, 1, 0) = (2, 0, 1).
    // u x r = (0, s, s) x (2, 0, 1) = (s, 2s, -2s) -> |u x r|^2 = 0.5 + 2 + 2 = 4.5 -> parallel = 3 * 4.5 = 13.5.
    const expected: number = 3.5 + 5.8 + 13.5;
    assert.ok(inertia !== null && nclose(inertia, expected, 1e-12));
  });

  test("reports range errors and returns null inertia on a zero axis or invalid beam inputs", (): void => {
    assert.equal(
      AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
        link: "rod",
        axis: ZERO,
        joints: [],
        links: [{ id: "rod", mass: pointMass(1, 1) }],
      }).value,
      null,
    );

    const invalid = AutoMoviePhysicsBeamMechanics.beamHinge({
      length: -1,
      radius: 0,
      tip: -0.01,
      stiffness: -1e9,
      damping: -0.2,
      link: "rod",
      axis: ZERO,
      joints: [],
      links: [{ id: "rod", mass: pointMass(1, 1) }],
    });
    assert.equal(invalid.success, false);
    assert.equal(invalid.value.stiffness, 0);
    assert.equal(invalid.value.inertia, null);
    assert.equal(invalid.value.damping, null);
    assert.equal(invalid.errors.length, 6);
    assert.ok(invalid.errors.every(({ kind }) => kind === "range"));
    assert.equal(invalid.warnings, undefined);
  });

  test("terminates cleanly on cyclic joint graphs and counts each carried link once", (): void => {
    const inertia: number | null = accepted(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
      link: "a",
      axis: { x: 0, y: 0, z: 1 },
      joints: [
        { parent: "a", child: "b", frame: { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY } },
        { parent: "b", child: "a", frame: { position: { x: -2, y: 0, z: 0 }, rotation: IDENTITY } },
      ],
      links: [
        { id: "a", mass: pointMass(1, 1) },
        { id: "b", mass: pointMass(2, 0) },
      ],
    }));
    // a: 1 kg at (1,0,0) -> 1; b: 2 kg at (2,0,0) -> 8; total = 9.
    assert.ok(inertia !== null && nclose(inertia, 9, 1e-12));
  });

  test("rejects a negative mass or moment of a carried link in subtreeTurningInertia and beamHinge", (): void => {
    for (const badMass of [
      pointMass(-2, 1),
      { mass: 1, centre: ZERO, moments: { x: -1, y: 0, z: 0 }, products: ZERO },
    ]) {
      assert.equal(
        AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
          link: "rod",
          axis: { x: 0, y: 0, z: 1 },
          joints: [],
          links: [{ id: "rod", mass: badMass }],
        }).value,
        null,
      );
      const hinged = AutoMoviePhysicsBeamMechanics.beamHinge({
        ...beam,
        damping: 0.1,
        link: "rod",
        axis: { x: 0, y: 0, z: 1 },
        joints: [],
        links: [{ id: "rod", mass: badMass }],
      });
      assert.equal(hinged.success, false);
      assert.equal(hinged.value.inertia, null);
      assert.equal(hinged.value.damping, null);
      assert.deepEqual(
        hinged.errors.map(({ kind }) => kind),
        ["range"],
      );
    }
  });
});
