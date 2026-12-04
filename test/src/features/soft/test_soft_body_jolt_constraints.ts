import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSoftBody,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyBoundarySample,
  IAutoMovieSoftBodyBudget,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
  IAutoMovieWearableSoftBudget,
  IAutoMovieWearableSoftFrame,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { hasViolation, nclose } from "../internal/predicates";
import { softPanel } from "../internal/softPanel";

/**
 * Jolt's tethers, dihedral bending and skin back stop each remove a defect the
 * distance-only lattice solver shows.
 *
 * Each scenario solves the same domain with and without the new field, so the
 * gain is measured against the unrepaired solve, not asserted alone.
 *
 * Scenarios:
 *
 * 1. Tethers: a heavy sheet hung from its top row and solved with one sweep a step
 *    keeps every particle within its geodesic tether of its column's anchor;
 *    without tethers the same solve stretches past that length.
 * 2. Dihedral bending: one step after the held half of a hinged sheet turns by 0.1
 *    rad, the free half follows by the same share whether the sheet was flat or
 *    folded by 60 degrees at rest; the second-neighbour distance bend follows
 *    by clearly different shares.
 * 3. Skin back stop: a sheet skinned to a chest that lifts and turns, pulled into
 *    it by gravity, stays outside every back-stop sphere at every step; without
 *    the back stop the same sheet sinks into the body. With a body capsule
 *    lying on the chest that presses the sheet below the skinned surface after
 *    the sweeps, the back stop still holds at every step.
 * 4. Validation admits a well-formed skin and refuses a tether shorter than rest,
 *    dihedral bending on a cord or with negative compliance, skin weights that
 *    do not sum to one, a skinned anchor, a back stop with no skinned triangle,
 *    a skinned particle outside the lattice or listed twice, five weights, a
 *    bone weighted twice, a negative max distance, a negative back-stop
 *    distance and a zero back-stop radius.
 * 5. Held loads: a held tether root and two held corners of a dihedral bend bear
 *    the hand-computed lambda grad / dt^2; a compliant cord hung at one sweep
 *    from a tethered anchor reports the anchor bearing the cord's whole weight
 *    once it settles.
 * 6. Budgets count the dihedral bends that replace the distance bend, the tethers,
 *    the skinned particles and their weights, and the skin bones a wearable
 *    seek resolves at every step.
 * 7. A folded skin uses both unit face normals at its shared corner. Removing
 *    one face with a partial skin or collapsing that face leaves the back stop
 *    on the sole remaining face normal.
 * 8. Two runs from the same prepared panel use their own posed back stops.
 *    Rewinding a step and changing its chest height places the new sphere,
 *    including a particle starting exactly at the other run's sphere centre.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Lists the separate tether, bending, skin, validation, loads, budget and rewind cases.
 * @evidence contracts/development/testing.md#behavioral-verification Integrates actual skinned panels through the public soft-body operations, including independent advanced boundaries and a revised rewind.
 * @evidence contracts/development/testing.md#independent-expectations A horizontal sheet's back stop places a free corner at the known top of its posed sphere. Held lengths, hinge geometry and direct boundary references separately determine the remaining outcomes.
 */
export function test_soft_body_jolt_constraints(): void {
  tethersBoundStretch();
  dihedralIgnoresRestCurvature();
  backStopKeepsClothOutOfBody();
  validationRefusesMalformedFields();
  heldLoadsCountTethersAndBends();
  budgetsCountTheNewWork();
  foldedSkinUsesIncidentUnitNormals();
  backStopsFollowRevisedBoundary();
}

/** Standard gravity, m/s^2 (CGPM 1901). */
const G: number = 9.80665;

/** One step's frame of the posed chest bone. */
interface IChestPose {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

function tethersBoundStretch(): void {
  const columns: number = 4;
  const rows: number = 12;
  const spacing: number = 0.1;
  const anchors: IAutoMovieSoftAnchor[] = Array.from(
    { length: columns },
    (_: unknown, column: number): IAutoMovieSoftAnchor => ({
      id: `top-${column}`,
      particle: column,
      position: null,
    }),
  );
  function solve(tethered: boolean): number {
    const domain: IAutoMovieSoftBodyDomain = softPanel({
      columns,
      rows,
      spacing: { u: spacing, v: spacing },
      overrides: {
        solver: {
          fixedStepDuration: 1 / 60,
          gravity: { x: 0, y: -4 * G, z: 0 },
          drag: 0,
          iterations: 1,
          stiffness: { structural: 1, shear: 1, bend: 1 },
          compliance: { structural: 0, shear: 0, bend: 0 },
          referenceSpeed: 4,
          maxSteps: 120,
        },
        mass: new Array(columns * rows).fill(1),
        anchors,
        ...(tethered
          ? { tethers: { distance: "geodesic", stretch: 1 } as const }
          : {}),
      },
    });
    const positions: number[] = AutoMovieEngineSoftBody.prepareSimulateSoftBody(
      domain,
    )(120).positions;
    // The worst ratio of a particle's distance from its column's anchor to
    // the geodesic rest distance down the column, which is the shortest.
    let worst: number = 0;
    for (let row: number = 1; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column) {
        const particle: number = row * columns + column;
        const dx: number = positions[particle * 3]! - positions[column * 3]!;
        const dy: number =
          positions[particle * 3 + 1]! - positions[column * 3 + 1]!;
        const dz: number =
          positions[particle * 3 + 2]! - positions[column * 3 + 2]!;
        worst = Math.max(
          worst,
          Math.sqrt(dx * dx + dy * dy + dz * dz) / (row * spacing),
        );
      }
    return worst;
  }
  const untethered: number = solve(false);
  const tethered: number = solve(true);
  TestValidator.predicate(
    `one sweep stretches the untethered sheet past rest (${untethered})`,
    untethered > 1.05,
  );
  TestValidator.predicate(
    `tethers hold every particle within its rest distance (${tethered})`,
    tethered <= 1 + 1e-12,
  );
}

function dihedralIgnoresRestCurvature(): void {
  const h: number = 0.2;
  const s: number = 0.2;
  const delta: number = 0.1;
  const dt: number = 1 / 60;
  /*
   * A 3 x 2 sheet hinged along column 1 (the z axis): column 0 along -x, column
   * 2 turned `fold` from +x. Columns 0 and 1 are held, column 0 turned by
   * `delta` about the hinge, and the returned share is how far column 2 turns
   * after one step, as a share of `delta`.
   */
  function share(fold: number, dihedral: boolean): number {
    const angles: readonly number[] = [Math.PI, 0, fold];
    const rest: number[] = [];
    for (let row: number = 0; row < 2; ++row)
      for (let column: number = 0; column < 3; ++column)
        rest.push(
          column === 1 ? 0 : h * Math.cos(angles[column]!),
          column === 1 ? 0 : h * Math.sin(angles[column]!),
          row * s,
        );
    const anchors: IAutoMovieSoftAnchor[] = [0, 1, 3, 4].map(
      (particle: number): IAutoMovieSoftAnchor => ({
        id: `held-${particle}`,
        particle,
        position:
          particle % 3 === 0
            ? {
                x: h * Math.cos(Math.PI + delta),
                y: h * Math.sin(Math.PI + delta),
                z: rest[particle * 3 + 2]!,
              }
            : null,
      }),
    );
    const domain: IAutoMovieSoftBodyDomain = {
      ...softPanel({ columns: 3, rows: 2 }),
      solver: {
        fixedStepDuration: dt,
        gravity: { x: 0, y: 0, z: 0 },
        drag: 0,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: {
          structural: 0,
          shear: 0,
          bend: 1e-3,
          ...(dihedral ? { dihedral: 25 * dt * dt } : {}),
        },
        referenceSpeed: 1,
        maxSteps: 1,
      },
      rest,
      mass: new Array(6).fill(1),
      anchors,
    };
    const positions: number[] = AutoMovieEngineSoftBody.prepareSimulateSoftBody(
      domain,
    )(1).positions;
    let turned: number = 0;
    for (const particle of [2, 5])
      turned +=
        Math.atan2(positions[particle * 3 + 1]!, positions[particle * 3]!) -
        fold;
    return turned / 2 / delta;
  }
  const flat: number = share(0, true);
  const folded: number = share(Math.PI / 3, true);
  TestValidator.predicate(
    `the dihedral bend turns the free half (${flat})`,
    flat > 0.1 && flat < 1,
  );
  TestValidator.predicate(
    `the dihedral bend's share is the same flat and folded (${flat}, ${folded})`,
    Math.abs(flat - folded) <= 1e-9,
  );
  const distanceFlat: number = share(0, false);
  const distanceFolded: number = share(Math.PI / 3, false);
  TestValidator.predicate(
    `the distance bend's share depends on the rest fold (${distanceFlat}, ${distanceFolded})`,
    Math.abs(distanceFlat - distanceFolded) >
      0.25 * Math.max(Math.abs(distanceFlat), Math.abs(distanceFolded)),
  );
}

function backStopKeepsClothOutOfBody(): void {
  const columns: number = 3;
  const rows: number = 3;
  const steps: number = 30;
  const radius: number = 40;
  const chestAtBind: IAutoMovieVector3 = { x: 0, y: 0.8, z: 0 };
  // The sheet lies flat 0.1 m over the chest, its column direction (+x)
  // crossed with its row direction (-z) pointing up, away from the body.
  const base: IAutoMovieSoftBodyDomain = softPanel({
    columns,
    rows,
    spacing: { u: 0.1, v: 0.1 },
    origin: { x: -0.1, y: 0.9, z: 0.1 },
    axisU: { x: 1, y: 0, z: 0 },
    axisV: { x: 0, y: 0, z: -1 },
    overrides: {
      solver: {
        fixedStepDuration: 1 / 60,
        gravity: { x: 0, y: -4 * G, z: 0 },
        drag: 0,
        iterations: 4,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 1e-2 },
        referenceSpeed: 4,
        maxSteps: steps,
      },
    },
  });
  /** The chest lifts 0.05 m and turns 20 degrees about x over ten steps. */
  const tilt = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  function chest(step: number): IChestPose {
    const ramp: number = Math.min(1, step / 10);
    return {
      position: { x: 0, y: chestAtBind.y + 0.05 * ramp, z: 0 },
      rotation: tilt(20 * ramp),
    };
  }
  // An arm lies on the chest across the sheet's middle column, its capsule's
  // underside 0.03 m below the skinned surface, so each step's collider push
  // after the sweeps presses that column into its back stops.
  const armRadius: number = 0.05;
  const armHeight: number = 0.1 + armRadius - 0.03;
  /** A point in the chest's frame at a step, in the world. */
  function onChest(step: number, local: IAutoMovieVector3): IAutoMovieVector3 {
    const pose: IChestPose = chest(step);
    const moved: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      pose.rotation,
      local,
    );
    return {
      x: pose.position.x + moved.x,
      y: pose.position.y + moved.y,
      z: pose.position.z + moved.z,
    };
  }
  const frames: IAutoMovieWearableSoftFrame[] = Array.from(
    { length: steps + 1 },
    (_: unknown, step: number): IAutoMovieWearableSoftFrame => {
      const pose: IChestPose = chest(step);
      const bone: IAutoMovieResolvedBone = {
        bone: "chest",
        localRotation: pose.rotation,
        worldPosition: pose.position,
        worldRotation: pose.rotation,
      };
      const arm: IAutoMovieResolvedBone[] = (
        ["leftUpperArm", "leftLowerArm"] as const
      ).map(
        (
          name: "leftUpperArm" | "leftLowerArm",
          end: number,
        ): IAutoMovieResolvedBone => ({
          bone: name,
          localRotation: pose.rotation,
          worldPosition: onChest(step, {
            x: 0,
            y: armHeight,
            z: end === 0 ? 0.15 : -0.15,
          }),
          worldRotation: pose.rotation,
        }),
      );
      return {
        step,
        nodes: [],
        actors: [{ actor: "actor", bones: [bone, ...arm] }],
      };
    },
  );
  function skin(backStop: boolean): IAutoMovieSoftSkin {
    return {
      actor: "actor",
      particles: Array.from(
        { length: columns * rows },
        (_: unknown, particle: number): IAutoMovieSoftSkin.IParticle => ({
          particle,
          weights: [{ bone: "chest", weight: 1 }],
          maxDistance: 0.3,
          backStop: backStop ? { distance: 0, radius } : null,
        }),
      ),
    };
  }
  /** The deepest any particle reaches into its back-stop sphere, metres. */
  function depth(backStop: boolean, capsule: boolean): number {
    const domain: IAutoMovieSoftBodyDomain = {
      ...base,
      skin: skin(backStop),
      colliders: capsule
        ? [
            {
              kind: "body-capsule",
              id: "arm",
              actor: "actor",
              capsule: {
                from: "leftUpperArm",
                to: "leftLowerArm",
                radius: armRadius,
              },
            },
          ]
        : [],
    };
    TestValidator.predicate(
      "the skinned sheet is admitted",
      AutoMovieEngineSoftBody.validateSoftBodyDomain({ domain }).success,
    );
    let deepest: number = -Infinity;
    const simulate = AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody(
      {
        domain,
        subjectIndex: 0,
        maxSubjects: 1,
      },
    );
    for (let step: number = 1; step <= steps; ++step) {
      const positions: number[] = simulate({
        step,
        frames: frames.slice(0, step + 1),
      }).state.positions;
      const pose: IChestPose = chest(step);
      // A rigid chest carries the flat sheet's up normal and every rest point.
      const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        pose.rotation,
        { x: 0, y: 1, z: 0 },
      );
      for (let particle: number = 0; particle < columns * rows; ++particle) {
        const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          pose.rotation,
          {
            x: base.rest[particle * 3]! - chestAtBind.x,
            y: base.rest[particle * 3 + 1]! - chestAtBind.y,
            z: base.rest[particle * 3 + 2]! - chestAtBind.z,
          },
        );
        const center: IAutoMovieVector3 = {
          x: pose.position.x + local.x - normal.x * radius,
          y: pose.position.y + local.y - normal.y * radius,
          z: pose.position.z + local.z - normal.z * radius,
        };
        const dx: number = positions[particle * 3]! - center.x;
        const dy: number = positions[particle * 3 + 1]! - center.y;
        const dz: number = positions[particle * 3 + 2]! - center.z;
        deepest = Math.max(
          deepest,
          radius - Math.sqrt(dx * dx + dy * dy + dz * dz),
        );
      }
    }
    return deepest;
  }
  const without: number = depth(false, false);
  const withBackStop: number = depth(true, false);
  const underArm: number = depth(true, true);
  TestValidator.predicate(
    `without a back stop the sheet sinks into the body (${without} m)`,
    without > 0.01,
  );
  TestValidator.predicate(
    `the back stop keeps the sheet out at every step (${withBackStop} m)`,
    withBackStop <= 1e-12,
  );
  TestValidator.predicate(
    `the back stop holds under the arm's capsule push at every step (${underArm} m)`,
    underArm <= 1e-12,
  );
}

function foldedSkinUsesIncidentUnitNormals(): void {
  const dt: number = 1 / 64;
  const radius: number = 0.5;
  const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const chest: IAutoMovieResolvedBone = {
    bone: "chest",
    localRotation: identity,
    worldPosition: { x: 0, y: 0, z: 0 },
    worldRotation: identity,
  };
  const boundaries: IAutoMovieSoftBodyBoundarySample[] = [0, 1].map(
    (step): IAutoMovieSoftBodyBoundarySample => ({
      step,
      anchors: [],
      capsules: [],
      bones: [chest],
    }),
  );
  const panel: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2 });
  function corner(
    particles: readonly number[],
    secondFaceCorner: IAutoMovieVector3,
  ): number[] {
    const domain: IAutoMovieSoftBodyDomain = {
      ...panel,
      rest: [
        0,
        0,
        0,
        1,
        0,
        0,
        secondFaceCorner.x,
        secondFaceCorner.y,
        secondFaceCorner.z,
        0,
        0,
        1,
      ],
      solver: {
        ...panel.solver,
        fixedStepDuration: dt,
        gravity: { x: 64, y: 64, z: 0 },
        iterations: 1,
        stiffness: { structural: 0, shear: 0, bend: 0 },
      },
      skin: {
        actor: "actor",
        particles: particles.map(
          (particle): IAutoMovieSoftSkin.IParticle => ({
            particle,
            weights: [{ bone: "chest", weight: 1 }],
            maxDistance: 1,
            backStop: { distance: 0, radius },
          }),
        ),
      },
    };
    return AutoMovieEngineSoftBody.prepareSimulateSoftBodyWithBoundaries(domain)(
      1,
      boundaries,
    ).positions.slice(0, 3);
  }

  // The two unit face normals are -y and -x. Gravity moves the shared corner
  // toward their bisector, so the back stop brings that corner to its bind.
  const folded: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const full: number[] = corner([3, 1, 0, 2], folded);
  TestValidator.predicate(
    "the fold brings the shared corner back along the bisector",
    full.every((coordinate) => nclose(coordinate, 0, 1e-12)),
  );

  // With only the -y face left, project (dt, dt, 0) onto a radius-half sphere
  // centred at (0, radius, 0).
  const length: number = Math.hypot(dt, dt - radius);
  const expected: number[] = [
    (dt * radius) / length,
    radius + ((dt - radius) * radius) / length,
    0,
  ];
  for (const observed of [
    corner([3, 1, 0], folded),
    corner([3, 1, 0, 2], { x: 0, y: 0, z: 0.5 }),
  ])
    TestValidator.predicate(
      "an absent or collapsed face leaves the other face's back stop",
      observed.every((coordinate, axis) =>
        nclose(coordinate, expected[axis]!, 1e-12),
      ),
    );
}

function backStopsFollowRevisedBoundary(): void {
  const panel: IAutoMovieSoftBodyDomain = softPanel({
    columns: 2,
    rows: 2,
    axisV: { x: 0, y: 0, z: -1 },
  });
  const domain: IAutoMovieSoftBodyDomain = {
    ...panel,
    solver: {
      ...panel.solver,
      gravity: { x: 0, y: 0, z: 0 },
      iterations: 4,
      stiffness: { structural: 0, shear: 0, bend: 0 },
    },
    skin: {
      actor: "actor",
      particles: [0, 1, 2, 3].map(
        (particle): IAutoMovieSoftSkin.IParticle => ({
          particle,
          weights: [{ bone: "chest", weight: 1 }],
          maxDistance: Infinity,
          backStop: { distance: 0, radius: 0.5 },
        }),
      ),
    },
  };
  const rotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  function boundary(step: number, y: number): IAutoMovieSoftBodyBoundarySample {
    return {
      step,
      anchors: [],
      capsules: [],
      bones: [
        {
          bone: "chest",
          localRotation: rotation,
          worldPosition: { x: 0, y, z: 0 },
          worldRotation: rotation,
        },
      ],
    };
  }
  const begin: ReturnType<
    typeof AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries
  > = AutoMovieEngineSoftBody.prepareStepSoftBodyWithBoundaries(domain);
  const first: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = begin(
    boundary(0, 0),
  );
  const second: AutoMovieEngineSoftBody.ISoftBodyBoundaryIntegration = begin(
    boundary(0, 0),
  );
  first.advance(boundary(1, 0.125));
  second.advance(boundary(1, 0.5));
  // The rigid panel has a +y normal. The back-stop sphere's top equals the
  // chest height and each predicted corner is directly below its sphere's top.
  const firstHeight: number = first.read().positions[1]!;
  first.advance(boundary(2, 0.375), null, true);
  const initialHeight: number = first.read().positions[1]!;
  first.rewind();
  first.advance(boundary(2, 0.5));
  TestValidator.predicate(
    "independent integrations and a rewound step use their current spheres",
    nclose(firstHeight, 0.125, 1e-12) &&
      nclose(initialHeight, 0.375, 1e-12) &&
      nclose(first.read().positions[1]!, 0.5, 1e-12) &&
      nclose(second.read().positions[1]!, 0.5, 1e-12),
  );
}

function validationRefusesMalformedFields(): void {
  const sheet: IAutoMovieSoftBodyDomain = softPanel({ columns: 3, rows: 3 });
  const cord: IAutoMovieSoftBodyDomain = softPanel({ columns: 1, rows: 3 });
  const one: IAutoMovieSoftSkin.IParticle = {
    particle: 0,
    weights: [{ bone: "chest", weight: 1 }],
    maxDistance: 0.1,
  };
  /** The sheet with a skin. */
  function skinned(
    particles: IAutoMovieSoftSkin.IParticle[],
  ): IAutoMovieSoftBodyDomain {
    return { ...sheet, skin: { actor: "actor", particles } };
  }
  /**
   * A skinned corner triangle, particles 0, 1 and 4, with a back stop on
   * particle 0.
   */
  function surfaced(
    backStop: IAutoMovieSoftSkin.IBackStop,
  ): IAutoMovieSoftSkin.IParticle[] {
    return [
      { ...one, backStop },
      { ...one, particle: 1 },
      { ...one, particle: 4 },
    ];
  }
  // Each malformed field alone is refused; the well-formed skins it varies
  // from are admitted.
  TestValidator.predicate(
    "the well-formed skins are admitted",
    AutoMovieEngineSoftBody.validateSoftBodyDomain({
      domain: skinned(surfaced({ distance: 0, radius: 1 })),
    }).success &&
      AutoMovieEngineSoftBody.validateSoftBodyDomain({
        domain: skinned([one]),
      }).success,
  );
  const cases: readonly {
    title: string;
    domain: IAutoMovieSoftBodyDomain;
    kind: "type" | "range";
    path: string;
  }[] = [
    {
      title: "a tether shorter than rest",
      domain: { ...sheet, tethers: { distance: "euclidean", stretch: 0.9 } },
      kind: "range",
      path: "$input.tethers.stretch",
    },
    {
      title: "dihedral bending on a cord",
      domain: {
        ...cord,
        solver: {
          ...cord.solver,
          compliance: { structural: 0, shear: 0, bend: 0, dihedral: 0 },
        },
      },
      kind: "type",
      path: "$input.solver.compliance.dihedral",
    },
    {
      title: "skin weights that do not sum to one",
      domain: {
        ...sheet,
        skin: {
          actor: "actor",
          particles: [
            {
              ...one,
              weights: [
                { bone: "chest", weight: 0.5 },
                { bone: "spine", weight: 0.25 },
              ],
            },
          ],
        },
      },
      kind: "range",
      path: "$input.skin.particles[0].weights",
    },
    {
      title: "a skinned anchor",
      domain: {
        ...sheet,
        anchors: [{ id: "corner", particle: 0, position: null }],
        skin: { actor: "actor", particles: [one] },
      },
      kind: "type",
      path: "$input.skin.particles[0].particle",
    },
    {
      title: "a back stop with no skinned triangle",
      domain: {
        ...sheet,
        skin: {
          actor: "actor",
          particles: [{ ...one, backStop: { distance: 0, radius: 1 } }],
        },
      },
      kind: "type",
      path: "$input.skin.particles[0].backStop",
    },
    {
      title: "negative dihedral compliance",
      domain: {
        ...sheet,
        solver: {
          ...sheet.solver,
          compliance: { structural: 0, shear: 0, bend: 0, dihedral: -1 },
        },
      },
      kind: "range",
      path: "$input.solver.compliance.dihedral",
    },
    {
      title: "a skinned particle outside the lattice",
      domain: skinned([{ ...one, particle: 9 }]),
      kind: "type",
      path: "$input.skin.particles[0].particle",
    },
    {
      title: "a particle skinned twice",
      domain: skinned([one, one]),
      kind: "type",
      path: "$input.skin.particles[1].particle",
    },
    {
      title: "five skin weights",
      domain: skinned([
        {
          ...one,
          weights: (["hips", "spine", "chest", "neck", "head"] as const).map(
            (
              bone: "hips" | "spine" | "chest" | "neck" | "head",
            ): IAutoMovieSoftSkin.IWeight => ({ bone, weight: 0.2 }),
          ),
        },
      ]),
      kind: "range",
      path: "$input.skin.particles[0].weights",
    },
    {
      title: "a bone weighted twice",
      domain: skinned([
        {
          ...one,
          weights: [
            { bone: "chest", weight: 0.5 },
            { bone: "chest", weight: 0.5 },
          ],
        },
      ]),
      kind: "type",
      path: "$input.skin.particles[0].weights[1].bone",
    },
    {
      title: "a negative skin max distance",
      domain: skinned([{ ...one, maxDistance: -0.1 }]),
      kind: "range",
      path: "$input.skin.particles[0].maxDistance",
    },
    {
      title: "a negative back-stop distance",
      domain: skinned(surfaced({ distance: -0.1, radius: 1 })),
      kind: "range",
      path: "$input.skin.particles[0].backStop.distance",
    },
    {
      title: "a zero back-stop radius",
      domain: skinned(surfaced({ distance: 0, radius: 0 })),
      kind: "range",
      path: "$input.skin.particles[0].backStop.radius",
    },
  ];
  for (const entry of cases)
    TestValidator.predicate(
      `validation refuses ${entry.title}`,
      hasViolation(
        AutoMovieEngineSoftBody.validateSoftBodyDomain({
          domain: entry.domain,
        }),
        entry.kind,
        entry.path,
      ),
    );
}

function heldLoadsCountTethersAndBends(): void {
  /*
   * Particles 0 to 3 form one bend in the z = 0 plane: the shared edge from
   * the origin to (1, 0, 0), and (0.5, +-1, 0) opposite it. Both normals are
   * +z with unit squared length, so grad2 = |e| n1 = (0, 0, 1) and grad0 =
   * ((x2 - x1) . e n1 + (x3 - x1) . e n2) / |e| = (0, 0, -1). Particle 5
   * hangs 2 m below its tether root, particle 4. With dt = 0.5 s, 1 / dt^2 =
   * 4, so the bend's lambda of 0.25 pushes the held x0 with (0, 0, -1) N and
   * the held x2 with (0, 0, 1) N, and the tether's lambda of -0.5 pulls the
   * root down with -lambda n / dt^2 = (0, -2, 0) N.
   */
  const readLoads = AutoMovieEngineSoftBody.prepareSoftBodyHeldLoads({
    columns: 6,
    rows: 1,
    restLength: new Float64Array(6 * 12).fill(-1),
    dt: 0.5,
    vertices: new Int32Array([0, 1, 2, 3]),
  });
  const loads = readLoads({
    position: new Float64Array([
      0, 0, 0, 1, 0, 0, 0.5, 1, 0, 0.5, -1, 0, 3, 0, 0, 3, -2, 0,
    ]),
    inverseMass: new Float64Array([0, 1, 0, 1, 0, 1]),
    lambda: new Float64Array(6 * 12),
    tethers: {
      root: new Int32Array([-1, -1, -1, -1, -1, 4]),
      lambda: new Float64Array([0, 0, 0, 0, 0, -0.5]),
    },
    bendLambda: new Float64Array([0.25]),
  });
  TestValidator.equals(
    "the held particles bear their tether and dihedral shares",
    Array.from(loads.entries()).filter(([, load]) => load !== undefined),
    [
      [0, { x: 0, y: 0, z: -1 }],
      [2, { x: 0, y: 0, z: 1 }],
      [4, { x: 0, y: -2, z: 0 }],
    ],
  );

  /*
   * A settled cord hangs at rest: each step's prediction drops every free
   * particle by g dt^2 / (1 + dt drag), the drag dividing the step's velocity,
   * and the constraints lift it back. The lifts sum to the forces on the held
   * anchor times dt^2, so the anchor bears (rows - 1) m g / (1 + dt drag). At
   * one sweep the distance edges leave the cord stretched and the tethers
   * carry the rest of it, so the sum holds only with their share.
   */
  const rows: number = 6;
  const dt: number = 1 / 60;
  const drag: number = 10;
  const cord: IAutoMovieSoftBodyDomain = softPanel({
    columns: 1,
    rows,
    spacing: { u: 0.1, v: 0.1 },
    overrides: {
      solver: {
        fixedStepDuration: dt,
        gravity: { x: 0, y: -G, z: 0 },
        drag,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 0 },
        referenceSpeed: 1,
        maxSteps: 600,
      },
      mass: new Array(rows).fill(1),
      anchors: [{ id: "top", particle: 0, position: null }],
      tethers: { distance: "geodesic", stretch: 1 },
    },
  });
  let last: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  AutoMovieEngineSoftBody.prepareSimulateSoftBodyCore(cord, null)(
    600,
    null,
    {
        step: (
          _index: number,
          _positions: Float64Array<ArrayBufferLike>,
          _velocities: Float64Array<ArrayBufferLike>,
          held: readonly (IAutoMovieVector3 | undefined)[],
        ): void => {
          last = held[0] ?? { x: 0, y: 0, z: 0 };
        },
      },
  );
  const weight: number = ((rows - 1) * G) / (1 + dt * drag);
  TestValidator.predicate(
    `the tethered anchor bears the settled cord (${last.y} N of ${-weight} N)`,
    Math.abs(last.y + weight) <= 1e-6 * weight &&
      Math.abs(last.x) <= 1e-9 &&
      Math.abs(last.z) <= 1e-9,
  );
}

function budgetsCountTheNewWork(): void {
  const columns: number = 4;
  const rows: number = 3;
  const sheet: IAutoMovieSoftBodyDomain = softPanel({ columns, rows });
  const skin: IAutoMovieSoftSkin = {
    actor: "actor",
    particles: [
      {
        particle: 5,
        weights: [
          { bone: "chest", weight: 0.5 },
          { bone: "spine", weight: 0.5 },
        ],
        maxDistance: 0.1,
      },
      {
        particle: 6,
        weights: [
          { bone: "chest", weight: 0.5 },
          { bone: "spine", weight: 0.5 },
        ],
        maxDistance: 0.1,
      },
      { particle: 9, weights: [{ bone: "chest", weight: 1 }], maxDistance: 0 },
    ],
  };
  const declared: IAutoMovieSoftBodyDomain = {
    ...sheet,
    solver: {
      ...sheet.solver,
      compliance: { structural: 0, shear: 0, bend: 0, dihedral: 0 },
    },
    anchors: [
      { id: "left", particle: 0, position: null },
      { id: "right", particle: 3, position: null },
    ],
    tethers: { distance: "euclidean", stretch: 1 },
    skin,
  };
  const plain: IAutoMovieSoftBodyBudget =
    AutoMovieEngineSoftBody.softBodyBudget(sheet);
  const budget: IAutoMovieSoftBodyBudget =
    AutoMovieEngineSoftBody.softBodyBudget(declared);
  // A 4 x 3 sheet: 17 structural and 12 shear edges, 10 second-neighbour
  // bends, and 6 cells' diagonals plus 3 interior row edges and 4 interior
  // column edges as dihedral bends. Ten particles are not anchors.
  TestValidator.equals(
    "the budget counts the dihedral, tether and skin work",
    [
      plain.bend,
      plain.dihedral,
      plain.tethers,
      plain.skinned,
      plain.skinWeights,
      budget.bend,
      budget.dihedral,
      budget.tethers,
      budget.skinned,
      budget.skinWeights,
      budget.worstCaseGathers,
    ],
    [
      10,
      0,
      0,
      0,
      0,
      0,
      13,
      10,
      3,
      5,
      (2 * (17 + 12 + 10) + 4 * 13 + 3) *
        sheet.solver.iterations *
        sheet.solver.maxSteps,
    ],
  );
  TestValidator.equals(
    "a lone moving anchor leaves every other particle tethered",
    AutoMovieEngineSoftBody.softBodyBudget({
      ...sheet,
      anchors: [
        {
          id: "hand",
          particle: 0,
          position: null,
          binding: { kind: "node", node: "hand", offset: { x: 0, y: 0, z: 0 } },
        },
      ],
      tethers: { distance: "geodesic", stretch: 1 },
    }).tethers,
    columns * rows - 1,
  );

  // Two skin bones resolved at each of steps 0 to 2.
  const frames: IAutoMovieWearableSoftFrame[] = [0, 1, 2].map(
    (step: number): IAutoMovieWearableSoftFrame => ({
      step,
      nodes: [],
      actors: [
        {
          actor: "actor",
          bones: (["chest", "spine"] as const).map(
            (bone: "chest" | "spine"): IAutoMovieResolvedBone => ({
              bone,
              localRotation: { x: 0, y: 0, z: 0, w: 1 },
              worldPosition: { x: 0, y: bone === "chest" ? -0.4 : -0.6, z: 0 },
              worldRotation: { x: 0, y: 0, z: 0, w: 1 },
            }),
          ),
        },
      ],
    }),
  );
  const worn: IAutoMovieWearableSoftBudget =
    AutoMovieEngineSoftBody.prepareSimulateAutoMovieWearableSoftBody(
      {
        domain: { ...sheet, skin },
        subjectIndex: 0,
        maxSubjects: 1,
      },
    )(
      {
        step: 2,
        frames,
      },
    ).budget;
  TestValidator.equals(
    "the wearable budget counts the skin bones of every step",
    [worn.bonesPerStep, worn.boundaryRecords],
    [2, 6],
  );
}
