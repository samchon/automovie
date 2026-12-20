import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieSoftAnchor,
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
  IAutoMovieSoftCollider,
} from "@automovie/interface";

import { softBodyParticleDistance } from "../soft-body-lattice/softBodyParticleDistance";
import { validateSoftBodyDomain } from "../soft-body-validation/validateSoftBodyDomain";
import { hasViolation } from "../test/archetypes/hasViolation";
import { seekableSoftPanel } from "../test/engine/seekableSoftPanel";
import { sewnSoftPanel } from "../test/engine/sewnSoftPanel";
import { softPanel } from "../test/engine/softPanel";
import { prepareSimulateSoftBody } from "./prepareSimulateSoftBody";
import { softBodyStateDigest } from "./softBodyStateDigest";

/** Two free particles one metre apart, falling under gravity. */
function pair(): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "pair",
    units: "meter",
    lattice: { columns: 2, rows: 1 },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: -9.8, z: 0 },
      drag: 0,
      iterations: 4,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 100,
    },
    rest: [0, 0, 0, 1, 0, 0],
    mass: [1, 1],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

test("reads the rest pose at step zero", () => {
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody(pair())(0);
  assert.equal(state.step, 0);
  assert.deepEqual(Array.from(state.positions), [0, 0, 0, 1, 0, 0]);
});

test("free-falls the pair one explicit step without moving boundaries", () => {
  // Semi-implicit Euler: v = g dt, y = v dt; the unit edge keeps its length.
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody(pair())(1);
  const fall: number = -9.8 * 0.01 * 0.01;
  assert.equal(state.step, 1);
  assert.deepEqual(
    [state.positions[0], state.positions[2], state.positions[3]],
    [0, 0, 1],
  );
  assert.equal(state.positions[1], fall);
  assert.equal(state.positions[4], fall);
});

test("drives a translating sheet by its start-of-step air speed and replays on a reverse seek", () => {
  // A weightless, unconstrained 1 m square of two triangles at y = 2 whose
  // mass is proportional to incidence, so every corner moves alike.
  const panel: IAutoMovieSoftBodyDomain = softPanel({ columns: 2, rows: 2, origin: { x: 0, y: 2, z: 0 }, spacing: { u: 1, v: 1 } });
  const domain: IAutoMovieSoftBodyDomain = {
    ...panel,
    solver: { ...panel.solver, gravity: { x: 0, y: 0, z: 0 }, stiffness: { structural: 0, shear: 0, bend: 0 } },
    mass: [1, 2, 2, 1],
    aerodynamics: { wind: { mean: { x: 0, y: 0, z: -2 } }, drag: 1, lift: 0, twoSided: false },
  };
  assert.ok(validateSoftBodyDomain({ domain }).success);
  const dt: number = domain.solver.fixedStepDuration;
  const rho: number = 1.225;
  const first: number = (rho * dt) / 3;
  const second: number = first + (rho * (2 - first) ** 2 * dt) / 12;
  const translate = prepareSimulateSoftBody(domain);
  const displaced = (state: IAutoMovieSoftBodyState, z: number): void =>
    state.positions.forEach((coordinate: number, i: number): void =>
      assert.ok(nclose(coordinate, domain.rest[i]! + (i % 3 === 2 ? z : 0), 1e-12), `coordinate ${i}`),
    );
  displaced(translate(2), -(first + second) * dt);
  displaced(translate(1), -first * dt);
});

describe("a strip dropped onto colliders", () => {
  /** A strip's solver at dt = 1/64 with the given vertical gravity, iterations and step budget. */
  const solver = (gravity: number, iterations: number, maxSteps: number): IAutoMovieSoftBodyDomain["solver"] => ({
    fixedStepDuration: 0.015625,
    gravity: { x: 0, y: gravity, z: 0 },
    drag: 0,
    iterations,
    stiffness: { structural: 1, shear: 1, bend: 1 },
    referenceSpeed: 4,
    maxSteps,
  });
  /** An unanchored two-particle strip a quarter metre long dropped onto the colliders for some steps. */
  const drop = (colliders: IAutoMovieSoftCollider[], steps: number = 64): IAutoMovieSoftBodyState =>
    prepareSimulateSoftBody(
      softPanel({ columns: 1, rows: 2, spacing: { u: 0.25, v: 0.25 }, overrides: { id: "dropper", solver: solver(-8, 2, 512), colliders } }),
    )(steps);

  test("holds a strip at a half-space offset with a non-unit normal normalized", () => {
    const floor = drop([{ kind: "plane", id: "floor", normal: { x: 0, y: 2, z: 0 }, offset: -0.5 }]);
    assert.ok(Object.is(floor.positions[4], -0.5));
    assert.ok(nclose(floor.positions[1]!, -0.25, 0.01));
    assert.equal(floor.contacts, 1);
  });

  test("escapes a tilted half-space along its own normal", () => {
    const ramp = drop([{ kind: "plane", id: "ramp", normal: { x: 1, y: 1, z: 0 }, offset: -0.5 }]);
    assert.ok(nclose(Math.SQRT1_2 * (ramp.positions[0]! + ramp.positions[1]!), -0.5, 1e-6));
    assert.ok(ramp.positions[0]! > 0 && ramp.positions[1]! < 0);
  });

  test("projects a resting particle to exactly a ball's radius", () => {
    const ball = drop([
      { kind: "sphere", id: "bolster", center: { x: 0, y: -1, z: 0 }, radius: 0.375 },
      { kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: -1 },
    ]);
    assert.ok(nclose(Math.hypot(ball.positions[3]!, ball.positions[4]! + 1, ball.positions[5]!), 0.375, 1e-6));
    assert.ok(Object.is(ball.positions[4], -0.625));
    assert.equal(ball.contacts, 1);
  });

  test("lifts a particle at a ball's centre upward, and refuses that authoring", () => {
    const buried: IAutoMovieSoftBodyDomain = softPanel({
      columns: 1,
      rows: 2,
      overrides: {
        id: "buried",
        solver: solver(0, 1, 8),
        colliders: [{ kind: "sphere", id: "core", center: { x: 0, y: 0, z: 0 }, radius: 0.5 }],
      },
    });
    assert.ok(Object.is(prepareSimulateSoftBody(buried)(1).positions[1], 0.5));
    assert.ok(hasViolation(validateSoftBodyDomain({ domain: buried }), "type", "colliders[0]"));
  });

  test("escapes a box by its least-penetrated face from either side and ignores a distant box", () => {
    const crate = drop([{ kind: "box", id: "crate", min: { x: -1, y: -1, z: -1 }, max: { x: 1, y: -0.5, z: 1 } }]);
    assert.ok(Object.is(crate.positions[4], -0.5));
    assert.ok(Object.is(crate.positions[3], 0));
    assert.equal(crate.contacts, 1);

    // Pressed upward into a beam, the strip leaves by the underside it entered.
    const canopy = prepareSimulateSoftBody(
      softPanel({
        columns: 1,
        rows: 2,
        overrides: {
          id: "canopy",
          solver: solver(8, 2, 512),
          colliders: [{ kind: "box", id: "beam", min: { x: -1, y: 0.5, z: -1 }, max: { x: 1, y: 1.5, z: 1 } }],
        },
      }),
    )(64);
    assert.ok(Object.is(canopy.positions[1], 0.5));
    assert.equal(canopy.contacts, 1);

    const missed = drop([{ kind: "box", id: "elsewhere", min: { x: 4, y: 4, z: 4 }, max: { x: 5, y: 5, z: 5 } }], 8);
    assert.equal(missed.contacts, 0);
    assert.ok(missed.positions[1]! < 0);
  });
});

test("keeps every particle of a one-sweep hung sheet within its geodesic tether, which the lattice alone overstretches", () => {
  // Jolt's long-range attachments; standard gravity, m/s^2 (CGPM 1901), quadrupled.
  const G: number = 9.80665;
  const [columns, rows, spacing] = [4, 12, 0.1];
  // The worst ratio of a particle's distance from its column's top anchor to the rest length down the column.
  const stretch = (tethered: boolean): number => {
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
        anchors: Array.from({ length: columns }, (_, column): IAutoMovieSoftAnchor => ({ id: `top-${column}`, particle: column, position: null })),
        ...(tethered ? { tethers: { distance: "geodesic", stretch: 1 } as const } : {}),
      },
    });
    const positions = prepareSimulateSoftBody(domain)(120).positions;
    let worst: number = 0;
    for (let row: number = 1; row < rows; ++row)
      for (let column: number = 0; column < columns; ++column)
        worst = Math.max(worst, softBodyParticleDistance(positions, column, row * columns + column) / (row * spacing));
    return worst;
  };
  assert.ok(stretch(false) > 1.05);
  assert.ok(stretch(true) <= 1 + 1e-12);
});

describe("dihedral bending", () => {
  // A 3 x 2 sheet hinged along column 1 (the z axis): column 0 along -x, column 2
  // turned `fold` from +x. Columns 0 and 1 are held with column 0 turned 0.1 rad
  // about the hinge; the share is how far column 2 follows in one step.
  const [h, s, delta, dt] = [0.2, 0.2, 0.1, 1 / 60];
  function share(fold: number, dihedral: boolean): number {
    const angles: readonly number[] = [Math.PI, 0, fold];
    const rest: number[] = [];
    for (let row: number = 0; row < 2; ++row)
      for (let column: number = 0; column < 3; ++column)
        rest.push(column === 1 ? 0 : h * Math.cos(angles[column]!), column === 1 ? 0 : h * Math.sin(angles[column]!), row * s);
    const positions = prepareSimulateSoftBody({
      ...softPanel({ columns: 3, rows: 2 }),
      solver: {
        fixedStepDuration: dt,
        gravity: { x: 0, y: 0, z: 0 },
        drag: 0,
        iterations: 1,
        stiffness: { structural: 1, shear: 1, bend: 1 },
        compliance: { structural: 0, shear: 0, bend: 1e-3, ...(dihedral ? { dihedral: 25 * dt * dt } : {}) },
        referenceSpeed: 1,
        maxSteps: 1,
      },
      rest,
      mass: new Array(6).fill(1),
      anchors: [0, 1, 3, 4].map((particle): IAutoMovieSoftAnchor => ({
        id: `held-${particle}`,
        particle,
        position: particle % 3 === 0 ? { x: h * Math.cos(Math.PI + delta), y: h * Math.sin(Math.PI + delta), z: rest[particle * 3 + 2]! } : null,
      })),
    })(1).positions;
    const turned = [2, 5].reduce((sum, particle) => sum + Math.atan2(positions[particle * 3 + 1]!, positions[particle * 3]!) - fold, 0);
    return turned / 2 / delta;
  }

  test("turns the free half by the same share whether the rest is flat or folded 60 degrees", () => {
    const [flat, folded] = [share(0, true), share(Math.PI / 3, true)];
    assert.ok(flat > 0.1 && flat < 1);
    assert.ok(nclose(flat, folded, 1e-9));
  });

  test("differs from the second-neighbour distance bend, whose share depends on the rest fold", () => {
    const [flat, folded] = [share(0, false), share(Math.PI / 3, false)];
    assert.ok(Math.abs(flat - folded) > 0.25 * Math.max(Math.abs(flat), Math.abs(folded)));
  });
});

describe("closed-form panels", () => {
  /** A panel's solver at dt = 1/64 with the given gravity, drag and iterations. */
  const solver = (gravity: number, drag: number, iterations: number): IAutoMovieSoftBodyDomain["solver"] => ({
    fixedStepDuration: 0.015625,
    gravity: { x: 0, y: gravity, z: 0 },
    drag,
    iterations,
    stiffness: { structural: 1, shear: 1, bend: 1 },
    referenceSpeed: 4,
    maxSteps: 512,
  });
  /** Whether a state's coordinates other than y are bit-identical to rest and its y differs by `drop`. */
  const fellBy = (positions: readonly number[], rest: readonly number[], drop: number): boolean =>
    positions.every((value: number, i: number): boolean => Object.is(value, i % 3 === 1 ? rest[i]! - drop : rest[i]));
  // A free 3 x 3 sheet falls rigidly, so every constraint stays satisfied
  // and the dyadic integrator is observable exactly.
  const sheet = (drag: number): IAutoMovieSoftBodyDomain => softPanel({ columns: 3, rows: 3, overrides: { id: "sheet", solver: solver(-8, drag, 3) } });

  test("falls by the semi-implicit Euler closed form g dt^2 n(n+1)/2", () => {
    const domain: IAutoMovieSoftBodyDomain = sheet(0);
    const fallen: IAutoMovieSoftBodyState = prepareSimulateSoftBody(domain)(8);
    assert.ok(fallen.velocities.every((value: number, i: number): boolean => Object.is(value, i % 3 === 1 ? -1 : 0)));
    assert.ok(fellBy(fallen.positions, domain.rest, 72 / 1024));
    assert.deepEqual([fallen.maxStrain, fallen.contacts, fallen.maxSpeed, fallen.time], [0, 0, 1, 8 / 64]);
  });

  test("slows a fall by implicit linear drag to its own closed form", () => {
    // dt k = 1 halves each step's gravity gain: v = dt g (1 - 2^-n) / 2.
    const domain: IAutoMovieSoftBodyDomain = sheet(64);
    const settled: IAutoMovieSoftBodyState = prepareSimulateSoftBody(domain)(4);
    const speed: number = 0.125 * (1 - 1 / 16);
    const drop: number = (4 - 1 + 1 / 16) / 512;
    assert.ok(Object.is(settled.velocities[1], -speed));
    assert.ok(Object.is(settled.maxSpeed, speed));
    assert.ok(fellBy(settled.positions, domain.rest, drop));
    const undamped: IAutoMovieSoftBodyDomain = sheet(0);
    assert.ok(drop < undamped.rest[1]! - prepareSimulateSoftBody(undamped)(4).positions[1]!);
  });

  test("holds an undisturbed panel bit-exactly at rest, with null anchors at their own coordinates", () => {
    const domain: IAutoMovieSoftBodyDomain = softPanel({
      columns: 4,
      rows: 3,
      overrides: {
        id: "still",
        solver: solver(0, 0, 4),
        anchors: [
          { id: "left", particle: 0, position: null },
          { id: "right", particle: 3, position: null },
        ],
      },
    });
    const settled: IAutoMovieSoftBodyState = prepareSimulateSoftBody(domain)(256);
    assert.deepEqual(settled.positions, domain.rest);
    assert.ok(settled.velocities.every((value: number): boolean => Object.is(value, 0)));
    assert.deepEqual([settled.maxStrain, settled.maxSpeed, settled.contacts], [0, 0, 0]);
    assert.equal(softBodyStateDigest(settled), softBodyStateDigest(prepareSimulateSoftBody(domain)(256)));
    const anchored: IAutoMovieSoftBodyState = prepareSimulateSoftBody(domain)(1);
    assert.deepEqual(anchored.positions.slice(9, 12), domain.rest.slice(9, 12));

    // The same panel under the default gravity does move.
    const falling: IAutoMovieSoftBodyState = prepareSimulateSoftBody(
      softPanel({ columns: 4, rows: 3, overrides: { id: "falling", anchors: [{ id: "left", particle: 0, position: null }] } }),
    )(64);
    assert.ok(falling.positions[10]! < -0.5);
    assert.ok(falling.maxStrain > 0);
  });

  test("keeps a symmetric curtain an exact mirror image through contact and wind", () => {
    const columns: number = 5;
    const rows: number = 4;
    // The odd column count puts a particle on the mirror plane x = 0.
    const symmetric = (): IAutoMovieSoftBodyDomain =>
      softPanel({
        columns,
        rows,
        origin: { x: -0.5, y: 0, z: 0 },
        overrides: {
          id: "mirror",
          solver: { ...solver(-8, 0.5, 3), stiffness: { structural: 1, shear: 0.5, bend: 0.25 } },
          anchors: [
            { id: "hook-left", particle: 0, position: null },
            { id: "hook-right", particle: columns - 1, position: null },
          ],
          colliders: [
            { kind: "plane", id: "floor", normal: { x: 0, y: 2, z: 0 }, offset: -0.78125 },
            { kind: "sphere", id: "bolster", center: { x: 0, y: -1, z: 0 }, radius: 0.25 },
          ],
          wind: { direction: { x: 0, y: 0, z: 1 }, acceleration: 0.5, gustAcceleration: 2, gustHz: 4 },
        },
      });
    const reflected = (values: readonly number[]): boolean => {
      for (let row: number = 0; row < rows; ++row)
        for (let column: number = 0; column < columns; ++column) {
          const here: number = (row * columns + column) * 3;
          const there: number = (row * columns + (columns - 1 - column)) * 3;
          if (values[there] !== -values[here]! || values[there + 1] !== values[here + 1] || values[there + 2] !== values[here + 2]) return false;
        }
      return true;
    };
    const solved: IAutoMovieSoftBodyState = prepareSimulateSoftBody(symmetric())(128);
    assert.ok(reflected(solved.positions));
    assert.ok(reflected(solved.velocities));
    for (let row: number = 0; row < rows; ++row) assert.ok(Object.is(solved.positions[(row * columns + 2) * 3], 0));
    assert.ok(solved.maxSpeed > 0 && solved.contacts > 0, "a live solve");

    const lopsided: IAutoMovieSoftBodyDomain = symmetric();
    lopsided.anchors[1] = { id: "hook-right", particle: columns - 1, position: { x: 0.25, y: 0, z: 0 } };
    assert.ok(!reflected(prepareSimulateSoftBody(lopsided)(128).positions));
  });

  describe("draught", () => {
    /** A weightless two-particle strip pushed only by the declared draught. */
    const breeze = (wind: NonNullable<IAutoMovieSoftBodyDomain["wind"]>): IAutoMovieSoftBodyDomain =>
      softPanel({ columns: 1, rows: 2, overrides: { id: "streamer", solver: { ...solver(0, 0, 2), maxSteps: 256 }, wind } });
    const GUST = { direction: { x: 1, y: 0, z: 0 }, acceleration: 0, gustAcceleration: 2, gustHz: 4 };

    test("integrates a triangular gust to its closed form and normalizes the direction", () => {
      const gusting: IAutoMovieSoftBodyDomain = breeze(GUST);
      const blown: IAutoMovieSoftBodyState = prepareSimulateSoftBody(gusting)(4);
      // Four steps of the 4 Hz triangle: v4 = 5/64, p4 = 15/4096.
      assert.ok(blown.velocities.every((value: number, i: number): boolean => Object.is(value, i % 3 === 0 ? 5 / 64 : 0)));
      assert.ok(blown.positions.every((value: number, i: number): boolean => Object.is(value, i % 3 === 0 ? gusting.rest[i]! + 15 / 4096 : gusting.rest[i])));
      assert.ok(Object.is(blown.maxStrain, 0));
      const scaled: IAutoMovieSoftBodyState = prepareSimulateSoftBody(breeze({ ...GUST, direction: { x: 2, y: 0, z: 0 } }))(4);
      assert.ok(Object.is(scaled.velocities[0], 5 / 64));
      assert.ok(Object.is(scaled.positions[0], blown.positions[0]));
      // By step 12 the signed gust has reversed.
      assert.ok(prepareSimulateSoftBody(gusting)(12).velocities[0]! < blown.velocities[0]!);
    });

    test("holds a zero-frequency gust at its peak and moves nothing in still air", () => {
      const steady: IAutoMovieSoftBodyDomain = breeze({ ...GUST, acceleration: 1, gustHz: 0 });
      const ramp: IAutoMovieSoftBodyState = prepareSimulateSoftBody(steady)(4);
      // Steady 1 plus full gust 2: a constant 3 m/s^2 ramp.
      assert.ok(Object.is(ramp.velocities[0], (3 * 4) / 64));
      assert.ok(Object.is(ramp.positions[0], steady.rest[0]! + (3 * (1 + 2 + 3 + 4)) / 4096));
      const still: IAutoMovieSoftBodyState = prepareSimulateSoftBody(
        softPanel({ columns: 1, rows: 2, overrides: { id: "still", solver: { ...solver(0, 0, 2), maxSteps: 256 } } }),
      )(4);
      assert.ok(still.velocities.every((value: number): boolean => Object.is(value, 0)));
    });
  });
});

describe("a stitched indexed panel", () => {
  test("holds an exactly static rest", () => {
    const domain: IAutoMovieIndexedSoftCloth = sewnSoftPanel();
    const rest: IAutoMovieSoftBodyState = prepareSimulateSoftBody(domain)(1);
    assert.ok(rest.positions.every((value: number, i: number): boolean => nclose(value, domain.rest[i]!, 1e-12)));
    assert.ok(rest.velocities.every((value: number): boolean => nclose(value, 0, 1e-12)));
  });

  test("projects every indexed particle of a falling panel onto a floor after one step", () => {
    const domain: IAutoMovieIndexedSoftCloth = sewnSoftPanel();
    const fallen: IAutoMovieSoftBodyState = prepareSimulateSoftBody({
      ...domain,
      solver: { ...domain.solver, gravity: { x: 0, y: -8, z: 0 } },
      colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: 0 }],
    })(1);
    assert.equal(fallen.contacts, 24);
    assert.ok(fallen.positions.every((value: number, i: number): boolean => i % 3 !== 1 || nclose(value, 0, 1e-12)));
  });
});

describe("absolute seek of a live panel", () => {
  const DOMAIN: IAutoMovieSoftBodyDomain = seekableSoftPanel();
  /** Assert a task throws with every message fragment. */
  const throwsWith = (task: () => unknown, fragments: string[]): void =>
    assert.throws(task, (error: unknown): boolean => error instanceof Error && fragments.every((fragment: string): boolean => error.message.includes(fragment)));

  test("returns the same state for a step regardless of earlier requests and repeats bit-exactly", () => {
    const simulate = prepareSimulateSoftBody(DOMAIN);
    const ascending: string[] = Array.from({ length: 17 }, (_, step: number): string => softBodyStateDigest(simulate(step)));
    assert.equal(new Set(ascending).size, ascending.length, "every step moves the state");
    for (const step of [13, 0, 7, 16, 2, 11, 4, 9, 15, 1, 6, 12, 3, 10, 5, 8, 14]) assert.equal(softBodyStateDigest(simulate(step)), ascending[step]);
    assert.deepEqual(simulate(48), simulate(48));
  });

  test("makes a named state part of a solved state's identity", () => {
    const plain: IAutoMovieSoftBodyState = prepareSimulateSoftBody(DOMAIN)(48);
    const simulateGathered = prepareSimulateSoftBody(DOMAIN, "gathered");
    const gathered: IAutoMovieSoftBodyState = simulateGathered(48);
    assert.notEqual(softBodyStateDigest(gathered), softBodyStateDigest(plain));
    assert.equal(softBodyStateDigest(simulateGathered(48)), softBodyStateDigest(gathered));
    assert.deepEqual([gathered.state, plain.state], ["gathered", null]);
  });

  test("refuses an unreachable seek and names a solve that leaves binary64", () => {
    const simulate = prepareSimulateSoftBody(DOMAIN);
    throwsWith(() => simulate(1.5), ["seekable", "non-negative integer"]);
    throwsWith(() => simulate(-1), ["non-negative integer"]);
    throwsWith(() => simulate(65), ["budget stops at 64"]);
    assert.equal(simulate(64).step, 64);
    throwsWith(() => prepareSimulateSoftBody(DOMAIN, "shut")(1), ['does not declare a named state "shut"']);
    const runaway: IAutoMovieSoftBodyDomain = softPanel({
      columns: 2,
      rows: 2,
      overrides: {
        id: "runaway",
        solver: { ...DOMAIN.solver, gravity: { x: 0, y: Number.NEGATIVE_INFINITY, z: 0 } },
        anchors: [],
        states: [],
        colliders: [],
        wind: null,
      },
    });
    throwsWith(() => prepareSimulateSoftBody(runaway)(1), ['soft body "runaway" overflowed binary64 at step 1']);
  });
});

describe("a pleated curtain's named states", () => {
  const COLUMNS: number = 5;
  const ROWS: number = 5;
  // Alternate columns stand 1/16 m out: the out-of-plane asymmetry buckling needs.
  const pleat = (column: number): number => (column % 2 === 0 ? 0.0625 : 0);

  /** A pleated curtain on five track rings over a floor; "open" gathers the rings left. */
  function curtain(): IAutoMovieSoftBodyDomain {
    const rest: number[] = softPanel({ columns: COLUMNS, rows: ROWS, origin: { x: -0.5, y: 0, z: 0 } }).rest.slice();
    for (let particle: number = 0; particle < COLUMNS * ROWS; ++particle) rest[particle * 3 + 2] = pleat(particle % COLUMNS);
    return softPanel({
      columns: COLUMNS,
      rows: ROWS,
      origin: { x: -0.5, y: 0, z: 0 },
      overrides: {
        id: "curtain",
        rest,
        solver: {
          fixedStepDuration: 0.015625,
          gravity: { x: 0, y: -8, z: 0 },
          drag: 1,
          iterations: 4,
          stiffness: { structural: 1, shear: 0.5, bend: 0.25 },
          referenceSpeed: 4,
          maxSteps: 512,
        },
        anchors: Array.from({ length: COLUMNS }, (_, column: number) => ({ id: `ring-${column}`, particle: column, position: null })),
        states: [
          {
            id: "open",
            anchors: Array.from({ length: COLUMNS }, (_, column: number) => ({
              anchor: `ring-${column}`,
              position: { x: -0.5 + column * 0.0625, y: 0, z: pleat(column) },
            })),
          },
        ],
        colliders: [{ kind: "plane", id: "floor", normal: { x: 0, y: 1, z: 0 }, offset: -0.9375 }],
      },
    });
  }

  /** The hem's extent along one axis. */
  function hemSpan(positions: readonly number[], axis: 0 | 1 | 2): number {
    const values: number[] = Array.from({ length: COLUMNS }, (_, column: number): number => positions[((ROWS - 1) * COLUMNS + column) * 3 + axis]!);
    return Math.max(...values) - Math.min(...values);
  }

  test("holds every ring, sags and gathers the hem, and keeps it above the floor", () => {
    const domain: IAutoMovieSoftBodyDomain = curtain();
    const closed: IAutoMovieSoftBodyState = prepareSimulateSoftBody(domain)(256);
    const open: IAutoMovieSoftBodyState = prepareSimulateSoftBody(domain, "open")(256);
    for (let column: number = 0; column < COLUMNS; ++column) {
      assert.deepEqual(closed.positions.slice(column * 3, column * 3 + 3), [-0.5 + column * 0.25, 0, pleat(column)]);
      assert.deepEqual(open.positions.slice(column * 3, column * 3 + 3), [-0.5 + column * 0.0625, 0, pleat(column)]);
    }
    const hemMiddleY: number = ((ROWS - 1) * COLUMNS + 2) * 3 + 1;
    assert.ok(closed.positions[hemMiddleY]! < -0.9 && open.positions[hemMiddleY]! < -0.9);
    // Position-based constraints approach inextensibility and report the residual.
    assert.ok(closed.maxStrain > 0 && closed.maxStrain < 0.1);
    // Drawing narrows the hem and pushes the fabric into deeper folds.
    assert.ok(hemSpan(open.positions, 0) < hemSpan(closed.positions, 0));
    assert.ok(hemSpan(closed.positions, 0) > 0.9);
    assert.ok(hemSpan(open.positions, 2) > 3 * hemSpan(closed.positions, 2));
    assert.ok(closed.positions.every((value: number, i: number): boolean => i % 3 !== 1 || value >= -0.9375));
    assert.ok(closed.contacts > 0);
    const unfloored: IAutoMovieSoftBodyState = prepareSimulateSoftBody({ ...domain, colliders: [] })(256);
    assert.ok(unfloored.positions.some((value: number, i: number): boolean => i % 3 === 1 && value < -0.9375));
    assert.deepEqual(prepareSimulateSoftBody(domain, "open")(256).positions, open.positions);
  });
});

test("skips the directionless constraint of coincident rest particles and stays finite", () => {
  // Particle 1 rests on particle 0, which validation refuses; a solve anyway skips that edge.
  const panel: IAutoMovieSoftBodyDomain = softPanel({ columns: 3, rows: 3 });
  const rest: number[] = panel.rest.slice();
  rest.splice(3, 3, rest[0]!, rest[1]!, rest[2]!);
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody({ ...panel, rest, wind: { direction: { x: 1, y: 0, z: 0 }, acceleration: 1, gustAcceleration: 1, gustHz: 2 } })(2);
  assert.ok(Object.is(state.positions[0], state.positions[3]));
});

test("refuses body capsules when the replay is read, not when it is prepared", () => {
  const simulate: (step: number) => IAutoMovieSoftBodyState =
    prepareSimulateSoftBody({
      ...pair(),
      colliders: [
        {
          kind: "body-capsule",
          id: "forearm",
          actor: "hero",
          capsule: { from: "leftLowerArm", to: "leftHand", radius: 0.04 },
        },
      ],
    });
  assert.throws(() => simulate(0), {
    message:
      'soft body "pair" needs resolved moving boundaries for body capsules',
  });
});

test("refuses a skin when the replay is read", () => {
  const simulate: (step: number) => IAutoMovieSoftBodyState =
    prepareSimulateSoftBody({
      ...pair(),
      skin: {
        actor: "hero",
        particles: [
          {
            particle: 0,
            weights: [{ bone: "chest", weight: 1 }],
            maxDistance: 0.1,
          },
        ],
      },
    });
  assert.throws(() => simulate(0), {
    message: 'soft body "pair" needs resolved moving boundaries for its skin',
  });
});

test("admits a null skin as no skin", () => {
  const state: IAutoMovieSoftBodyState = prepareSimulateSoftBody({
    ...pair(),
    skin: null,
  })(0);
  assert.equal(state.step, 0);
});
