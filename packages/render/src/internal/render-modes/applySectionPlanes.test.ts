import type { IAutoMovieSectionPlane } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRenderSectionRenderer } from "../../scene/IAutoMovieRenderSectionRenderer";
import { applySectionPlanes } from "./applySectionPlanes";

describe("applySectionPlanes", (): void => {
  function scene(): { root: THREE.Group; materials: THREE.Material[] } {
    const root: THREE.Group = new THREE.Group();
    const single: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial();
    const pair: THREE.Material[] = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), single));
    root.add(new THREE.Mesh(new THREE.BoxGeometry(), pair));
    root.add(new THREE.Object3D());
    return { root, materials: [single, ...pair] };
  }

  test("keeps the half space behind each authored normal and assigns one shared list to every drawn material", (): void => {
    const { root, materials } = scene();
    const renderer: IAutoMovieRenderSectionRenderer = { localClippingEnabled: false };
    const built: THREE.Plane[] = applySectionPlanes({
      renderer,
      root,
      planes: [{ normal: { x: 0, y: 2, z: 0 }, point: { x: 0, y: 1, z: 0 } }],
    });
    // three clips points with a negative distance, so the kept side is y <= 1.
    assert.deepEqual(
      built.map((plane: THREE.Plane): number[] => [
        ...plane.normal.toArray(),
        plane.constant,
        plane.distanceToPoint(new THREE.Vector3(0, 0, 0)),
        plane.distanceToPoint(new THREE.Vector3(0, 2, 0)),
      ]),
      [[-0, -1, -0, 1, 1, -1]],
    );
    assert.equal(renderer.localClippingEnabled, true);
    for (const material of materials) {
      assert.equal(material.clippingPlanes, built);
      assert.equal(material.clipIntersection, false);
      assert.equal(material.version, 1);
    }
  });

  test("clears the planes and recompiles only materials whose plane count changed", (): void => {
    const { root, materials } = scene();
    const renderer: IAutoMovieRenderSectionRenderer = { localClippingEnabled: false };
    const plane: IAutoMovieSectionPlane = { normal: { x: 1, y: 0, z: 0 }, point: { x: 0, y: 0, z: 0 } };
    applySectionPlanes({ renderer, root, planes: [plane] });
    applySectionPlanes({ renderer, root, planes: [plane] });
    for (const material of materials) assert.equal(material.version, 1);
    assert.deepEqual(applySectionPlanes({ renderer, root, planes: [] }), []);
    assert.equal(renderer.localClippingEnabled, false);
    for (const material of materials) {
      assert.equal(material.clippingPlanes, null);
      assert.equal(material.version, 2);
    }
  });
});
