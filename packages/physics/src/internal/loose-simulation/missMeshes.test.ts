import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseMeshOrder } from "./ILooseMeshOrder";
import type { ILooseMeshShape } from "./ILooseMeshShape";
import type { ILooseMeshes } from "./ILooseMeshes";
import type { ILooseSweep } from "./ILooseSweep";
import type { IMissScratch } from "./IMissScratch";
import { createStrained } from "./createStrained";
import { missMeshes } from "./missMeshes";
import { orderMesh } from "./orderMesh";

describe("missMeshes pure-shear, all-held, inverted-tet, and scratch reuse guards", (): void => {
  const emptyF64: Float64Array = new Float64Array(0);

  function unitRightSheet(shearStiffness: number | null, stretchStiffness: number | null, contraction: number | null = 0) {
    // Unit right triangle (0,0), (1,0), (0,1):
    // slopes for (0,0),(1,0),(0,1): du = [-1, 1, 0], dv = [-1, 0, 1] -> [du0, dv0, du1, dv1, du2, dv2] = [-1,-1, 1,0, 0,1].
    const slopes: Float64Array = Float64Array.of(-1, -1, 1, 0, 0, 1);
    const meshes: Pick<ILooseMeshes, "sheets" | "volumes"> = {
      sheets: [{
        matter: 0,
        wear: 0,
        fabrics: [{
          material: "",
          density: 0.2,
          bend: 0,
          contraction,
          stretch: stretchStiffness,
          across: stretchStiffness,
          shear: shearStiffness,
          retardation: 0,
          thickness: 0.001,
        }],
      } as unknown as ILooseMeshes["sheets"][number]],
      volumes: [],
    };
    const shape: ILooseMeshShape = {
      sheets: [{
        first: 0,
        count: 3,
        areas: Float64Array.of(0.5),
        slopes,
        threads: [],
        single: [[0], [0]],
        mesh: { cells: Uint32Array.of(0, 1, 2), parents: Uint32Array.of(0) } as unknown as ILooseMeshShape["sheets"][number]["mesh"],
        sheet: {
          type: "sheet",
          id: "s",
          triangles: Uint32Array.of(0, 1, 2),
          thickness: 0.001,
          density: 0.2,
          stretch: stretchStiffness ?? 1000,
          shear: shearStiffness ?? 500,
          bend: 0,
          material: "m",
          damping: 0,
          rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
          fixed: [],
        },
      } as unknown as ILooseMeshShape["sheets"][number]],
      volumes: [],
    };
    return { meshes, shape };
  }

  function makeSweep(places: Float64Array): ILooseSweep {
    return {
      length: 1 / 960,
      places,
      before: places.slice(),
      lightness: new Float64Array(places.length / 3),
      forces: new Float64Array(places.length),
      states: emptyF64,
      inerts: emptyF64,
      thrusts: emptyF64,
      moved: emptyF64,
    };
  }

  test("reports nonzero residual on pure shear with one held root and on all-held stretched inextensible face", (): void => {
    // 1. One held root (vertex 0) on unit right triangle under pure shear F = [(1,0,0), (0.6,0.8,0)]:
    // branches are along (1,0) and (0,1) where u*v === 0, yet shear = 0.6 with nonzero shear stiffness must report nonzero miss.
    const { meshes, shape } = unitRightSheet(500, 1000, null);
    const orderOneHeld: ILooseMeshOrder = orderMesh(
      { count: 3, mesh: shape.sheets[0]!.mesh },
      new Set([0]),
      [],
    );
    const shearedPlaces: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0.6, 0.8, 0);
    const missShear: number = missMeshes(
      meshes,
      shape,
      [orderOneHeld],
      makeSweep(shearedPlaces),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
    );
    assert.ok(missShear > 0.25, `expected nonzero shear miss on pure shear (shear=0.6), got ${missShear}`);

    // 2. All-held stretched inextensible face (branches === []): must still report nonzero residual.
    const inext = unitRightSheet(null, null, 0);
    const orderAllHeld: ILooseMeshOrder = orderMesh(
      { count: 3, mesh: inext.shape.sheets[0]!.mesh },
      new Set([0, 1, 2]),
      [],
    );
    assert.equal(orderAllHeld.branches.length, 0);
    const stretchedPlaces: Float64Array = Float64Array.of(0, 0, 0, 1.2, 0, 0, 0, 1, 0);
    const missAllHeld: number = missMeshes(
      inext.meshes,
      inext.shape,
      [orderAllHeld],
      makeSweep(stretchedPlaces),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
    );
    assert.ok(missAllHeld > 0.15, `expected nonzero miss on all-held stretched inextensible face, got ${missAllHeld}`);
  });

  test("reports nonzero residual on an all-held inverted tetrahedron", (): void => {
    // Unit right tetrahedron (0,0,0), (1,0,0), (0,1,0), (0,0,1); 12 rest slopes [(-1,-1,-1), (1,0,0), (0,1,0), (0,0,1)].
    const slopes: Float64Array = Float64Array.of(-1, -1, -1, 1, 0, 0, 0, 1, 0, 0, 0, 1);
    const meshes: Pick<ILooseMeshes, "sheets" | "volumes"> = {
      sheets: [],
      volumes: [{ matter: 0, wear: 0 } as unknown as ILooseMeshes["volumes"][number]],
    };
    const shape: ILooseMeshShape = {
      sheets: [],
      volumes: [{
        first: 0,
        count: 4,
        sizes: Float64Array.of(1 / 6),
        slopes,
        mesh: { cells: Uint32Array.of(0, 1, 2, 3), parents: Uint32Array.of(0) } as unknown as ILooseMeshShape["volumes"][number]["mesh"],
        volume: {
          type: "volume",
          id: "v",
          tetrahedra: Uint32Array.of(0, 1, 2, 3),
          density: 1000,
          stiffness: 1e4,
          contraction: 0.25,
          material: "m",
          damping: 0,
          rest: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
          fixed: [],
        },
      } as unknown as ILooseMeshShape["volumes"][number]],
    };
    const orderAllHeld: ILooseMeshOrder = orderMesh(
      { count: 4, mesh: shape.volumes[0]!.mesh },
      new Set([0, 1, 2, 3]),
      [],
    );
    assert.equal(orderAllHeld.branches.length, 0);
    // Reflect corner 3 to z = -1 -> det(F) = -1 (inverted!); identity wear matrix for zero plastic deformation.
    const invertedPlaces: Float64Array = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, -1);
    const identityWear: Float64Array = Float64Array.of(1, 0, 0, 0, 1, 0, 0, 0, 1);
    const missTet: number = missMeshes(
      meshes,
      shape,
      [orderAllHeld],
      makeSweep(invertedPlaces),
      identityWear,
      { strains: [], sizes: [Float64Array.of(0)] },
      true,
    );
    assert.ok(missTet > 0.5, `expected nonzero miss on all-held inverted tetrahedron, got ${missTet}`);

    // Each edge on the long branch has length 13. The signed volume ratio
    // is +48 or -48, with a volume constraint offset of 1.5 and one third
    // of the residual per direction. No single edge spans 26.
    const chain: ILooseMeshOrder = {
      ...orderAllHeld,
      branches: [
        { cell: 0, parent: 0, point: 1 },
        { cell: 0, parent: 1, point: 2 },
        { cell: 0, parent: 0, point: 3 },
      ],
    };
    for (const [z, expected] of [[-2, 403], [2, 429]] as const) {
      const places: Float64Array = Float64Array.of(0, 0, 0, 3, 4, 12, 6, 0, 0, 0, 0, z);
      const miss: number = missMeshes(
        meshes,
        shape,
        [chain],
        makeSweep(places),
        identityWear,
        { strains: [], sizes: [Float64Array.of(0)] },
        true,
      );
      assert.ok(Math.abs(miss - expected) <= Number.EPSILON * expected, String(miss));
    }
  });

  test("reuses all four scratch buffers below high water and ignores poisoned inactive tails", (): void => {
    const { meshes, shape } = unitRightSheet(500, 1000, 0);
    const order: ILooseMeshOrder = orderMesh(
      { count: 3, mesh: shape.sheets[0]!.mesh },
      new Set([0]),
      [],
    );
    const places: Float64Array = Float64Array.of(0, 0, 0, 1.1, 0, 0, 0, 1, 0);
    const scratch: IMissScratch = {
      present: createStrained(),
      past: createStrained(),
      points: [0, 0, 0],
      lags: new Float64Array(12).fill(999),
      misses: new Float64Array(12).fill(999),
      wanted: new Float64Array(12).fill(999),
      far: new Float64Array(12).fill(999),
    };
    const { lags, misses, wanted, far } = scratch;
    const withScratch: number = missMeshes(
      meshes,
      shape,
      [order],
      makeSweep(places),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
      undefined,
      scratch,
    );
    const fresh: number = missMeshes(
      meshes,
      shape,
      [order],
      makeSweep(places),
      new Float64Array(3),
      { strains: [{ cells: new Float64Array(3), threads: [] }], sizes: [] },
      true,
    );
    assert.equal(scratch.lags, lags);
    assert.equal(scratch.misses, misses);
    assert.equal(scratch.wanted, wanted);
    assert.equal(scratch.far, far);
    assert.equal(withScratch, fresh);
  });
});
