import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { softPanel } from "../test/engine/softPanel";
import { prepareSoftBodySurfaceGeometry } from "./prepareSoftBodySurfaceGeometry";

function lattice(columns: number, rows: number): IAutoMovieSoftBodyDomain {
  return {
    version: 1,
    id: "rug",
    units: "meter",
    lattice: { columns, rows },
    solver: {
      fixedStepDuration: 0.01,
      gravity: { x: 0, y: 0, z: 0 },
      drag: 0,
      iterations: 1,
      stiffness: { structural: 1, shear: 1, bend: 1 },
      referenceSpeed: 1,
      maxSteps: 1,
    },
    rest: [],
    mass: [],
    anchors: [],
    states: [],
    colliders: [],
    wind: null,
    selfCollision: false,
  };
}

function state(step: number, positions: number[]): IAutoMovieSoftBodyState {
  return {
    domain: "rug",
    state: null,
    step,
    time: 0,
    positions,
    velocities: [],
    maxSpeed: 0,
    maxStrain: 0,
    contacts: 0,
  };
}

test("meshes a flat 2 x 2 sheet with upward normals and its bounds", () => {
  const surface = prepareSoftBodySurfaceGeometry(lattice(2, 2))(
    state(4, [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1]),
  );
  assert.deepEqual(surface, {
    domain: "rug",
    step: 4,
    mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      uvs: [0, 0, 1, 0, 0, 1, 1, 1],
      indices: [0, 2, 1, 1, 2, 3],
      skin: null,
    },
    bounds: { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 0, z: 1 } },
  });
});

test("gives a cord upward normals and no bounds", () => {
  const surface = prepareSoftBodySurfaceGeometry(lattice(3, 1))(
    state(0, [0, 0, 0, 1, 2, 3, 4, 5, 6]),
  );
  assert.deepEqual(surface.mesh.normals, [0, 1, 0, 0, 1, 0, 0, 1, 0]);
  assert.deepEqual(surface.mesh.uvs, [0, 0, 0.5, 0, 1, 0]);
  assert.deepEqual(surface.mesh.indices, []);
  assert.equal(surface.bounds, null);
});

describe("authored panels at rest", () => {
  /** A rest snapshot supplied directly at the geometry boundary. */
  const restSnapshot = (domain: IAutoMovieSoftBodyDomain): IAutoMovieSoftBodyState => ({
    domain: domain.id,
    state: null,
    step: 0,
    time: 0,
    positions: domain.rest.slice(),
    velocities: new Array<number>(domain.rest.length).fill(0),
    maxSpeed: 0,
    maxStrain: 0,
    contacts: 0,
  });
  /** Whether every value matches the expected one at its index within 1e-12. */
  const closeAll = (values: ArrayLike<number> | null | undefined, expected: (index: number) => number): boolean =>
    values !== null && values !== undefined && Array.from(values).every((value, i): boolean => nclose(value, expected(i), 1e-12));
  const rug = (): IAutoMovieSoftBodyDomain => softPanel({ columns: 3, rows: 3, axisV: { x: 0, y: 0, z: 1 }, overrides: { id: "rug" } });

  test("emits a rug's row-major quads, particle-order positions, +Y normals and normalized UVs", () => {
    const domain: IAutoMovieSoftBodyDomain = rug();
    const snapshot: IAutoMovieSoftBodyState = restSnapshot(domain);
    const surface = prepareSoftBodySurfaceGeometry(domain)(snapshot);
    assert.deepEqual([surface.domain, surface.step, surface.mesh.skin], ["rug", 0, null]);
    assert.deepEqual(surface.mesh.indices, [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 7, 4, 7, 5, 5, 7, 8]);
    assert.equal(surface.mesh.positions.length, 27);
    assert.ok(closeAll(surface.mesh.positions, (i) => snapshot.positions[i]!));
    assert.equal(surface.mesh.normals?.length, 27);
    assert.ok(closeAll(surface.mesh.normals, (i) => (i % 3 === 1 ? 1 : 0)));
    const uvs: ArrayLike<number> = surface.mesh.uvs!;
    assert.equal(uvs.length, 18);
    // Corner (0, 0), centre (1/2, 1/2), far corner (1, 1).
    assert.ok(closeAll([uvs[0]!, uvs[1]!, uvs[8]!, uvs[9]!, uvs[16]!, uvs[17]!], (i) => [0, 0, 0.5, 0.5, 1, 1][i]!));
  });

  test("returns fresh arrays and current bounds for each snapshot of one preparation", () => {
    const domain: IAutoMovieSoftBodyDomain = rug();
    const extract = prepareSoftBodySurfaceGeometry(domain);
    const snapshot: IAutoMovieSoftBodyState = restSnapshot(domain);
    const raised: IAutoMovieSoftBodyState = { ...snapshot, positions: snapshot.positions.map((value, i) => (i % 3 === 1 ? value + 1 : value)) };
    const surface = extract(snapshot);
    const lifted = extract(raised);
    assert.notEqual(surface.mesh.positions, snapshot.positions);
    assert.notEqual(lifted.mesh.positions, raised.positions);
    assert.notEqual(lifted.mesh.positions, surface.mesh.positions);
    assert.notEqual(lifted.mesh.normals, surface.mesh.normals);
    assert.notEqual(lifted.mesh.uvs, surface.mesh.uvs);
    assert.notEqual(lifted.mesh.indices, surface.mesh.indices);
    assert.ok(surface.bounds !== null && lifted.bounds !== null);
    assert.ok(closeAll([surface.bounds.min.y, surface.bounds.max.y, lifted.bounds.min.y, lifted.bounds.max.y], (i) => [0, 0, 1, 1][i]!));
  });

  test("faces a hanging curtain +Z across its authored XY extent", () => {
    const curtain: IAutoMovieSoftBodyDomain = softPanel({ columns: 3, rows: 3 });
    const hanging = prepareSoftBodySurfaceGeometry(curtain)(restSnapshot(curtain));
    assert.ok(hanging.bounds !== null);
    const { min, max } = hanging.bounds;
    assert.ok(closeAll([min.x, max.x, min.y, max.y], (i) => [0, 0.5, -0.5, 0][i]!));
    assert.equal(hanging.mesh.normals?.length, 27);
    assert.ok(closeAll(hanging.mesh.normals, (i) => (i % 3 === 2 ? 1 : 0)));
  });

  test("keeps a one-column or one-row cord's vertices and surviving-axis UVs without triangles", () => {
    for (const [columns, rows] of [
      [1, 4],
      [4, 1],
    ] as const) {
      const cord: IAutoMovieSoftBodyDomain = softPanel({ columns, rows });
      const line = prepareSoftBodySurfaceGeometry(cord)(restSnapshot(cord));
      assert.deepEqual([line.mesh.indices, line.bounds, line.mesh.positions.length], [[], null, 12]);
      assert.equal(line.mesh.normals?.length, 12);
      assert.ok(closeAll(line.mesh.normals, (i) => (i % 3 === 1 ? 1 : 0)), "normals fall back to +Y");
      assert.equal(line.mesh.uvs?.length, 8);
      const along: number = columns === 1 ? 1 : 0;
      assert.ok(closeAll(line.mesh.uvs, (i) => (i % 2 === along ? Math.floor(i / 2) / 3 : 0)));
    }
  });
});

test("hands out fresh arrays at every read", () => {
  const read = prepareSoftBodySurfaceGeometry(lattice(2, 2));
  const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 0, 1, 1, 0, 1];
  const first = read(state(0, positions));
  // A lattice surface is always indexed and carries its UVs.
  assert.ok(first.mesh.indices !== null);
  assert.ok(first.mesh.uvs !== null);
  first.mesh.indices[0] = 9;
  first.mesh.uvs[0] = 9;
  first.mesh.positions[0] = 9;
  const second = read(state(1, positions));
  assert.deepEqual(second.mesh.indices, [0, 2, 1, 1, 2, 3]);
  assert.ok(second.mesh.uvs !== null);
  assert.deepEqual([second.mesh.uvs.length, second.mesh.uvs[0]], [8, 0]);
  assert.equal(positions[0], 0);
});
