import type { IAutoMovieFluidSurface } from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderFluidSurfaceObject } from "../../scene/IAutoMovieRenderFluidSurfaceObject";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { buildFluidSurface } from "./buildFluidSurface";

function surface(step: number, bounds: IAutoMovieFluidSurface["bounds"]): IAutoMovieFluidSurface {
  return {
    domain: "pond",
    step,
    mesh: {
      positions: [0, 0, 0, 1, 0, 0, 0, 0, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0],
      uvs: [0, 0, 1, 0, 0, 1],
      indices: [0, 2, 1],
      skin: null,
    },
    bounds,
    flow: [step, 0, 0, 0, 0, 0],
  };
}

const wet: IAutoMovieFluidSurface["bounds"] = { min: { x: -1, y: 0, z: -2 }, max: { x: 3, y: 0, z: 2 } };

describe("buildFluidSurface", (): void => {
  test("uploads the mesh, flow and step, and culls by the wet bounds' sphere", (): void => {
    const built: IAutoMovieRenderFluidSurfaceObject = buildFluidSurface({ surface: surface(4, wet), mode: "flowing" });
    const mesh: THREE.Mesh = built.object;
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const index: THREE.BufferAttribute | null = geometry.getIndex();
    const sphere: THREE.Sphere | null = geometry.boundingSphere;
    assert.ok(index !== null && sphere !== null);
    assert.deepEqual(Array.from(geometry.getAttribute("aFlow").array), [4, 0, 0, 0, 0, 0]);
    assert.deepEqual(Array.from(index.array), [0, 2, 1]);
    // Centre (1, 0, 0); radius half the diagonal |(4, 0, 4)|, 2√2.
    assert.deepEqual(sphere.center.toArray(), [1, 0, 0]);
    assert.ok(Math.abs(sphere.radius - 2 * Math.SQRT2) < 1e-12);
    assert.deepEqual([mesh.name, mesh.visible, mesh.userData.step, mesh.userData.flowing], ["water:pond", true, 4, true]);
  });

  test("hides a dry frame and rewrites the same storage for a frame of the same size", (): void => {
    const built: IAutoMovieRenderFluidSurfaceObject = buildFluidSurface({ surface: surface(1, wet) });
    const mesh: THREE.Mesh = built.object;
    const flow: THREE.TypedArray = mesh.geometry.getAttribute("aFlow").array;
    built.update(surface(2, null));
    assert.equal(mesh.geometry.getAttribute("aFlow").array, flow);
    assert.deepEqual(Array.from(flow), [2, 0, 0, 0, 0, 0]);
    // Without a mode the surface is not flowing, whatever later frames carry.
    assert.deepEqual([mesh.visible, mesh.geometry.boundingSphere?.radius, mesh.userData.step, mesh.userData.flowing], [false, 0, 2, false]);
  });

  test("refuses a surface of another domain", (): void => {
    const built: IAutoMovieRenderFluidSurfaceObject = buildFluidSurface({ surface: surface(1, wet) });
    assert.throws((): void => built.update({ ...surface(2, wet), domain: "lake" }), /cannot upload a surface of "lake"/u);
  });

  test("disposes the material it created and leaves a borrowed one", (): void => {
    const borrowed: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    let borrowedDisposed: boolean = false;
    borrowed.addEventListener("dispose", (): void => {
      borrowedDisposed = true;
    });
    const sharing: IAutoMovieRenderFluidSurfaceObject = buildFluidSurface({ surface: surface(1, wet), material: borrowed });
    sharing.dispose();
    assert.equal(borrowedDisposed, false);
    const owning: IAutoMovieRenderFluidSurfaceObject = buildFluidSurface({ surface: surface(1, wet) });
    const owned: THREE.Material | THREE.Material[] = owning.object.material;
    assert.ok(owned instanceof THREE.Material);
    let ownedDisposed: boolean = false;
    owned.addEventListener("dispose", (): void => {
      ownedDisposed = true;
    });
    owning.dispose();
    assert.equal(ownedDisposed, true);
  });
});
