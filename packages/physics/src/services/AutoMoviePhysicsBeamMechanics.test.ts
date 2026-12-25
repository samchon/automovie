import { nclose } from "@automovie/config";
import type { IAutoMovieRigMass } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMoviePhysicsBeamMechanics } from "../index";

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

  test("matches numerical tip deflection integration of a tapered round cantilever", (): void => {
    const k: number = AutoMoviePhysicsBeamMechanics.hingeStiffness(beam);
    let aside: number = 0;
    const steps: number = 20_000;
    for (let step: number = 0; step < steps; ++step) {
      const left: number = beam.length - ((step + 0.5) * beam.length) / steps;
      const radius: number =
        beam.tip + ((beam.radius - beam.tip) * left) / beam.length;
      const second: number = AutoMoviePhysicsBeamMechanics.circularSecondMoment(radius);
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
    const inertia: number | null = AutoMoviePhysicsBeamMechanics.subtreeTurningInertia({
      link: "rod",
      axis: { x: 0, y: 0, z: 5 },
      joints,
      links,
    });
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
    const baseI: number = AutoMoviePhysicsBeamMechanics.circularSecondMoment(beam.radius);
    const scaledI: number = AutoMoviePhysicsBeamMechanics.circularSecondMoment(beam.radius * sL);
    assert.ok(nclose(scaledI / baseI, sL ** 4, 1e-12));

    const baseK: number = AutoMoviePhysicsBeamMechanics.hingeStiffness(beam);
    const scaledK: number = AutoMoviePhysicsBeamMechanics.hingeStiffness({
      length: beam.length * sL,
      radius: beam.radius * sL,
      tip: beam.tip * sL,
      stiffness: beam.stiffness * (sM / (sL * sT * sT)),
    });
    assert.ok(nclose(scaledK / baseK, (sM * sL * sL) / (sT * sT), 1e-12));

    const baseJ: number = 9;
    const scaledJ: number = baseJ * sM * sL * sL;
    const baseC: number = AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: baseK,
      inertia: baseJ,
      damping: 0.15,
    });
    const scaledC: number = AutoMoviePhysicsBeamMechanics.criticalDamping({
      stiffness: scaledK,
      inertia: scaledJ,
      damping: 0.15,
    });
    assert.ok(nclose(scaledC / baseC, (sM * sL * sL) / sT, 1e-12));
  });
});
