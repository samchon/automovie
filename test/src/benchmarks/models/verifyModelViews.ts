import type { AutoMovieArchetype } from "@automovie/archetypes";
import {
  AutoMovieRenderSceneLayout,
  AutoMovieRenderThreeKind,
  type IAutoMovieRenderModelObject,
} from "@automovie/render";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as THREE from "three";

/**
 * Compare triangle coverage, first-hit depths and picked part identities at
 * identical orthographic pixel centres. These CPU rays do not shade fragments
 * or evaluate opacity. Derive the camera only from the independent control.
 */
export function verifyModelViews(
  direct: AutoMovieArchetype,
  compiled: AutoMovieArchetype,
  slab?: { length: number; depth: number; height: number },
): void {
  const size: number = 64;
  const original: IAutoMovieRenderModelObject = AutoMovieRenderSceneLayout.buildModel(
    direct,
  );
  const models: IAutoMovieRenderModelObject[] = [original];
  try {
    models.push(AutoMovieRenderSceneLayout.buildModel(compiled));
    for (const model of models) {
      assert.deepEqual(
        [...model.parts.keys()],
        direct.parts.map((part) => part.id),
      );
      assert.equal(model.geometryFindings?.size ?? 0, 0);
      model.object.updateMatrixWorld(true);
    }
    const bounds: THREE.Box3 = new THREE.Box3().setFromObject(
      original.object,
      true,
    );
    const centre: THREE.Vector3 = bounds.getCenter(new THREE.Vector3());
    const radius: number = bounds.getSize(new THREE.Vector3()).length() / 2;
    assert.ok(Number.isFinite(radius) && radius > 0);
    // Enclose the bounding sphere with a full exterior ring of samples.
    const half: number = radius * size / (size - 2);
    for (const view of ["top", "side"] as const) {
      const camera: THREE.OrthographicCamera =
        new THREE.OrthographicCamera(-half, half, half, -half, 0, 4 * half);
      camera.position.copy(centre);
      if (view === "top") {
        camera.position.y += 2 * half;
        camera.up.set(0, 0, -1);
      } else camera.position.z += 2 * half;
      camera.lookAt(centre);
      camera.updateMatrixWorld(true);
      function sample(
        built: IAutoMovieRenderModelObject,
        omitTop: boolean,
      ): Float64Array {
        const meshes: THREE.Mesh[] = [];
        const parts: Map<THREE.Object3D, number> = new Map();
        for (const [ordinal, part] of direct.parts.entries()) {
          if (omitTop && part.id === "top") continue;
          built.parts.get(part.id)!.traverseVisible(
            (object: THREE.Object3D): void => {
              if (AutoMovieRenderThreeKind.isMesh(object)) {
                meshes.push(object);
                parts.set(object, ordinal);
              }
            },
          );
        }
        const rays: THREE.Raycaster = new THREE.Raycaster();
        const pixel: THREE.Vector2 = new THREE.Vector2();
        const output: Float64Array = new Float64Array(2 * size * size);
        let hits: number = 0;
        for (let row: number = 0; row < size; ++row)
          for (let column: number = 0; column < size; ++column) {
            pixel.set((2 * column + 1) / size - 1, 1 - (2 * row + 1) / size);
            rays.setFromCamera(pixel, camera);
            const hit: THREE.Intersection | undefined = rays.intersectObjects(
              meshes,
              false,
            )[0];
            if (view === "top" && slab && !omitTop) {
              const { x, z } = rays.ray.origin;
              assert.equal(
                hit !== undefined,
                Math.abs(x) < slab.length / 2 && Math.abs(z) < slab.depth / 2,
              );
              // One binary32 ulp at a metre bounds the box vertex conversion.
              if (hit)
                assert.ok(Math.abs(hit.point.y - slab.height) <= 2 ** -23);
            }
            if (!hit) continue;
            assert.ok(
              Number.isFinite(hit.distance) && hit.distance > 0 && hit.distance < camera.far,
            );
            const offset: number = 2 * (row * size + column);
            output[offset] = parts.get(hit.object)! + 1;
            output[offset + 1] = hit.distance;
            ++hits;
          }
        if (!omitTop) assert.ok(hits > 0 && hits < size * size);
        return output;
      }
      const reference: Float64Array = sample(original, false);
      const alternative: Float64Array = sample(models[1]!, false);
      assert.deepEqual(alternative, reference, direct.id + " " + view);
      if (view === "top" && slab)
        assert.notDeepEqual(sample(original, true), reference);
      let covered: number = 0;
      for (let at: number = 0; at < reference.length; at += 2)
        if (reference[at] !== 0) ++covered;
      console.log(
        JSON.stringify({
          subject: direct.id,
          view,
          size,
          covered,
          backend: "three-raycaster",
          worldToView: camera.matrixWorldInverse.elements,
          projection: camera.projectionMatrix.elements,
          pickDepth: createHash("sha256").update(reference).digest("hex"),
        }),
      );
    }
  } finally {
    for (const model of models)
      model.object.traverse((object: THREE.Object3D): void => {
        if (!AutoMovieRenderThreeKind.isMesh(object)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      });
  }
}
