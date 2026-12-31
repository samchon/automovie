import { nclose } from "@automovie/config";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigMass, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBeamMechanics, AutoMoviePhysicsLinkInertia } from "../index";
import { acceptedProperty } from "../internal/test/acceptedProperty";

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
      const value = acceptedProperty(AutoMoviePhysicsBeamMechanics.hingeStiffness({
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
    const value = acceptedProperty(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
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
    assert.equal(acceptedProperty(law.criticalDamping({ stiffness: 1, inertia: 2, damping: 0 })), 0);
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
    assert.equal(acceptedProperty(law.hingeStiffness({ ...beam, length: Infinity })), 0);
    const limp = law.beamHinge({
      ...beam, length: Infinity, damping: 0.1, link: "a", axis: { x: 0, y: 0, z: 1 },
      joints: [], links: [{ id: "a", mass: pointMass(2, 3) }],
    });
    assert.equal(limp.success, true);
    assert.deepEqual(limp.value, { stiffness: 0, inertia: 18, damping: 0, friction: 0 });
  });

  test("refuses a positive property that rounds to zero", (): void => {
    const law = AutoMoviePhysicsBeamMechanics;
    for (const result of [
      law.circularSecondMoment(1e-100),
      law.hingeStiffness({ length: 1e200, radius: 1e-60, tip: 1e-60, stiffness: 1 }),
      law.criticalDamping({ stiffness: Number.MIN_VALUE, inertia: Number.MIN_VALUE, damping: 0.1 }),
    ]) {
      assert.equal(result.success, false);
      assert.equal(result.value, null);
      assert.deepEqual(result.errors.map(({ kind, value }) => [kind, value]), [["range", null]]);
    }
  });

  test("admits a rod and a plate that a rotation or a sum of links has rounded", (): void => {
    const law = AutoMoviePhysicsBeamMechanics;
    const turn = AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0.36, y: 0.48, z: 0.8 })(37);
    /** Turning inertia of parts that lie along the turned third axis, each with its moments and its place there. */
    const about = (parts: readonly (readonly [IAutoMovieVector3, number])[], axis: IAutoMovieVector3): number =>
      acceptedProperty(law.subtreeTurningInertia({
        link: "a",
        axis: AutoMovieGeometryQuaternion.rotateVector(turn, axis),
        joints: [],
        links: [{ id: "a", mass: AutoMoviePhysicsLinkInertia.combine({ parts: parts.map(([inertia, z]) => ({
          mass: 1, inertia, inertiaRotation: turn,
          centerOfMass: AutoMovieGeometryQuaternion.rotateVector(turn, { x: 0, y: 0, z }),
        })) }) }],
      }));
    // Two halves of a rod. It turns freely about itself, and rounding must not make that inertia negative.
    const half = { x: 0.1, y: 0.1, z: 0 };
    const rod = [[half, -0.5], [half, 0.5]] as const;
    const along: number = about(rod, { x: 0, y: 0, z: 1 });
    assert.ok(along >= 0 && along <= 1e-12);
    // Across itself each half has its own 0.1 kg·m² and 1 kg at half a metre.
    assert.ok(nclose(about(rod, { x: 1, y: 0, z: 0 }), 0.7, 1e-12));
    // The largest moment of a plate is the sum of the other two.
    assert.ok(nclose(about([[{ x: 0.3, y: 0.4, z: 0.7 }, 0]], { x: 0, y: 0, z: 1 }), 0.7, 1e-12));
  });

  test("lists each unusable mass once, a link before the links it carries, in joint order", (): void => {
    const frame = { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY };
    const joints = [
      { parent: "trunk", child: "left", frame }, { parent: "trunk", child: "right", frame },
      { parent: "left", child: "leaf", frame },
    ];
    const links = ["leaf", "right", "left", "trunk"].map((id) => ({ id, mass: null }));
    const result = AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
      link: "trunk", axis: { x: 0, y: 1, z: 0 }, joints, links,
    });
    assert.equal(result.success, true);
    assert.equal(result.value, null);
    assert.deepEqual(
      result.warnings?.map(({ reason }) => reason.match(/"(\w+)"/)?.[1]),
      ["trunk", "left", "leaf", "right"],
    );
  });

  test("gives every beam of a rig the answer of a single call and reads each carried mass once", (): void => {
    const law = AutoMoviePhysicsBeamMechanics;
    const axis = { x: 0, y: 0, z: 1 };
    const frame = { position: { x: 1, y: 0, z: 0 }, rotation: IDENTITY };
    for (const count of [8, 16]) {
      let reads: number = 0;
      const joints = Array.from({ length: count - 1 }, (_, i) => ({ parent: String(i), child: String(i + 1), frame }));
      const links = Array.from({ length: count }, (_, i) => ({
        id: String(i), get mass() { ++reads; return pointMass(1 + i, 0.5); },
      }));
      // Nested beams from the tip to the trunk, one of them asked for twice and one refused.
      const beams: AutoMoviePhysicsBeamMechanics.IHingedBeam[] = [
        ...links.map(({ id }) => ({ ...beam, damping: 0.1, link: id, axis })).reverse(),
        { ...beam, damping: 0.1, link: "1", axis },
        { ...beam, radius: -1, damping: 0.1, link: "2", axis },
      ];
      const shared = law.beamHinges({ joints, links, beams });
      // Admission and joining read a mass once for each link, however many beams carry it.
      const once: number = reads;
      assert.equal(once, count);
      reads = 0;
      const single = beams.map((own) => law.beamHinge({ joints, links, ...own }));
      assert.ok(reads > 2 * once);
      assert.equal(shared.length, beams.length);
      for (const [at, own] of shared.entries()) {
        const alone = single[at]!;
        assert.equal(own.success, alone.success);
        assert.deepEqual(own.success ? [] : own.errors, alone.success ? [] : alone.errors);
        assert.equal(own.value.stiffness, alone.value.stiffness);
        // The link i lies i metres out, and its mass half a metre farther.
        const first: number = Number(beams[at]!.link);
        const inertia: number = links.reduce((sum, _, i) =>
          i < first ? sum : sum + (1 + i) * (i - first + 0.5) * (i - first + 0.5), 0);
        for (const value of [own.value.inertia, alone.value.inertia])
          assert.ok(value !== null && nclose(value / inertia, 1, 1e-12));
        if (own.value.damping === null) assert.equal(alone.value.damping, null);
        else assert.ok(alone.value.damping !== null && nclose(own.value.damping / alone.value.damping, 1, 1e-12));
      }
      assert.deepEqual(shared.map(({ success }) => success), beams.map(({ radius }) => radius > 0));
      assert.equal(shared[shared.length - 1]!.value.stiffness, null);
    }
    // Without a beam nothing asks for the rig, so no joint is indexed.
    let indexed: number = 0;
    const joints = [{ get parent() { ++indexed; return "a"; }, get child() { ++indexed; return "b"; }, frame }];
    const links = [{ id: "a", mass: pointMass(1, 1) }, { id: "b", mass: pointMass(1, 1) }];
    assert.deepEqual(law.beamHinges({ beams: [], joints, links }), []);
    assert.equal(indexed, 0);
    law.beamHinges({ beams: [{ ...beam, damping: 0.1, link: "a", axis }], joints, links });
    assert.ok(indexed > 0);
  });

  test("counts a link with two parents once for each beam that reaches it", (): void => {
    const at = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: IDENTITY });
    const answers = AutoMoviePhysicsBeamMechanics.beamHinges({
      joints: [
        { parent: "a", child: "b", frame: at(1) }, { parent: "a", child: "c", frame: at(2) },
        { parent: "b", child: "d", frame: at(3) }, { parent: "c", child: "d", frame: at(5) },
      ],
      links: ["a", "b", "c", "d"].map((id) => ({ id, mass: pointMass(id === "d" ? 1 : 0, 0) })),
      beams: ["d", "c", "b", "a"].map((link) => ({ ...beam, damping: 0.1, link, axis: { x: 0, y: 0, z: 1 } })),
    });
    // From "a" the first way to "d" goes through "b", 1 + 3 metres.
    assert.deepEqual(answers.map(({ value }) => value.inertia), [0, 25, 9, 16]);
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
      assert.ok(nclose(acceptedProperty(result), 9 * mass * length * length, 1e-12));
    }
  });

  test("matches numerical tip deflection integration of a tapered round cantilever", (): void => {
    const k: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.hingeStiffness(beam));
    let aside: number = 0;
    const steps: number = 20_000;
    for (let step: number = 0; step < steps; ++step) {
      const left: number = beam.length - ((step + 0.5) * beam.length) / steps;
      const radius: number =
        beam.tip + ((beam.radius - beam.tip) * left) / beam.length;
      const second: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.circularSecondMoment(radius));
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
    const inertia: number | null = acceptedProperty(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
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
    assert.ok(result.value.damping !== null && result.value.stiffness !== null);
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
    assert.ok(result.value.stiffness !== null && result.value.stiffness > 0);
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
    const baseI: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.circularSecondMoment(beam.radius));
    const scaledI: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.circularSecondMoment(beam.radius * sL));
    assert.ok(nclose(scaledI / baseI, sL ** 4, 1e-12));

    const baseK: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.hingeStiffness(beam));
    const scaledK: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.hingeStiffness({
      length: beam.length * sL,
      radius: beam.radius * sL,
      tip: beam.tip * sL,
      stiffness: beam.stiffness * (sM / (sL * sT * sT)),
    }));
    assert.ok(nclose(scaledK / baseK, (sM * sL * sL) / (sT * sT), 1e-12));

    const baseJ: number = 9;
    const scaledJ: number = baseJ * sM * sL * sL;
    const baseC: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: baseK,
      inertia: baseJ,
      damping: 0.15,
    }));
    const scaledC: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: scaledK,
      inertia: scaledJ,
      damping: 0.15,
    }));
    assert.ok(nclose(scaledC / baseC, (sM * sL * sL) / sT, 1e-12));

    // Extreme-scale overflow/underflow regression for criticalDamping and circularSecondMoment.
    const hugeDamping: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: 1e200,
      inertia: 1e200,
      damping: 0.5,
    }));
    assert.ok(Number.isFinite(hugeDamping), `expected 1e200, got ${hugeDamping}`);
    assert.ok(Math.abs(hugeDamping - 1e200) <= 1e-12 * 1e200);

    const tinyDamping: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: 1e-200,
      inertia: 1e-200,
      damping: 0.5,
    }));
    assert.ok(tinyDamping > 0 && Number.isFinite(tinyDamping), `expected 1e-200, got ${tinyDamping}`);
    assert.ok(Math.abs(tinyDamping - 1e-200) <= 1e-12 * 1e-200);

    const hugeMoment: number = acceptedProperty(AutoMoviePhysicsBeamMechanics.circularSecondMoment(1e77));
    const expectedMoment: number = (Math.PI / 4) * 1e154 * 1e154;
    assert.ok(Number.isFinite(hugeMoment), `expected finite moment, got ${hugeMoment}`);
    assert.ok(Math.abs(hugeMoment - expectedMoment) <= 1e-12 * expectedMoment);
  });

  test("projects rotated link inertia tensors with nonzero moments and off-diagonal products", (): void => {
    // Child frame rotated +90 deg about X: maps child Y -> parent Z, child Z -> parent -Y.
    // Axis along parent (0, 1/sqrt(2), 1/sqrt(2)) rotates via R^T into child (0, 1/sqrt(2), -1/sqrt(2)).
    const rotX90 = { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 };
    const inertia: number | null = acceptedProperty(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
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
    // Zero is the stiffness of a beam without end, so a refused beam has none.
    assert.equal(invalid.value.stiffness, null);
    assert.equal(invalid.value.inertia, null);
    assert.equal(invalid.value.damping, null);
    assert.equal(invalid.errors.length, 6);
    assert.ok(invalid.errors.every(({ kind }) => kind === "range"));
    assert.equal(invalid.warnings, undefined);
  });

  test("terminates cleanly on cyclic joint graphs and counts each carried link once", (): void => {
    const inertia: number | null = acceptedProperty(AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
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
