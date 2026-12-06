import type { IAutoMovieSampledChannel } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { applySampledObjectMotion } from "./applySampledObjectMotion";

describe("applySampledObjectMotion", (): void => {
  /** One point with `count` relative shape positions. */
  function morphGeometry(count: number): THREE.BufferGeometry {
    const geometry: THREE.BufferGeometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(3), 3),
    );
    geometry.morphAttributes.position = Array.from(
      { length: count },
      (): THREE.BufferAttribute =>
        new THREE.BufferAttribute(new Float32Array(3), 3),
    );
    return geometry;
  }

  function sample(
    node: string,
    path: "translation" | "rotation" | "scale" | "weights",
    value: number[],
  ): IAutoMovieSampledChannel {
    return { channel: { kind: "node", node, path }, value };
  }

  test("writes translation, rotation and scale as parent-local fields", (): void => {
    const parent: THREE.Group = new THREE.Group();
    const node: THREE.Group = new THREE.Group();
    parent.position.set(100, 0, 0);
    parent.add(node);
    applySampledObjectMotion(
      [
        sample("part", "translation", [2, -3, 4]),
        sample("part", "rotation", [0.5, -0.5, 0.5, 0.5]),
        sample("part", "scale", [0.5, 2, 4]),
      ],
      (): THREE.Object3D => node,
    );
    // The parent's offset stays out of the written local position.
    assert.deepEqual(node.position.toArray(), [2, -3, 4]);
    assert.deepEqual(node.quaternion.toArray(), [0.5, -0.5, 0.5, 0.5]);
    assert.deepEqual(node.scale.toArray(), [0.5, 2, 4]);
  });

  test("resolves only node channels and skips holes and unresolved nodes", (): void => {
    const resolved: string[] = [];
    applySampledObjectMotion(
      [
        undefined,
        sample("absent", "translation", [7, 8, 9]),
        {
          channel: {
            kind: "pointer",
            pointer: "/nodes/part/translation",
            valueType: "vec3",
          },
          value: [9, 8, 7],
        },
        sample("part", "scale", [2, 2, 2]),
      ],
      (node: string): THREE.Object3D | undefined => {
        resolved.push(node);
        return undefined;
      },
    );
    assert.deepEqual(resolved, ["absent", "part"]);
  });

  test("drives morph influences by index, up to each descendant's count", (): void => {
    const node: THREE.Group = new THREE.Group();
    const mesh: THREE.Mesh = new THREE.Mesh(morphGeometry(1));
    const line: THREE.Line = new THREE.Line(morphGeometry(2));
    const points: THREE.Points = new THREE.Points(morphGeometry(3));
    points.morphTargetInfluences = [0, 0, 0.75];
    // Neither a plain object nor a mesh without targets takes weights.
    const plain: THREE.Mesh = new THREE.Mesh();
    node.add(mesh, line, points, new THREE.Object3D(), plain);
    applySampledObjectMotion(
      [sample("part", "weights", [0.25, 0.5])],
      (): THREE.Object3D => node,
    );
    assert.deepEqual(mesh.morphTargetInfluences, [0.25]);
    assert.deepEqual(line.morphTargetInfluences, [0.25, 0.5]);
    // The entry past the vector keeps its earlier value.
    assert.deepEqual(points.morphTargetInfluences, [0.25, 0.5, 0.75]);
    assert.equal(plain.morphTargetInfluences, undefined);
  });

  test("clears a skinned mesh's bounds only when a weight changes", (): void => {
    const skinned: THREE.SkinnedMesh = new THREE.SkinnedMesh(morphGeometry(2));
    const apply = (value: number[]): void =>
      applySampledObjectMotion(
        [sample("part", "weights", value)],
        (): THREE.Object3D => skinned,
      );
    apply([0.25, 0.5]);
    const box: THREE.Box3 = new THREE.Box3();
    const sphere: THREE.Sphere = new THREE.Sphere();
    skinned.boundingBox = box;
    skinned.boundingSphere = sphere;
    // The same vector again leaves the computed bounds in place.
    apply([0.25, 0.5]);
    assert.equal(skinned.boundingBox, box);
    assert.equal(skinned.boundingSphere, sphere);
    apply([0.25, 1]);
    assert.equal(skinned.boundingBox, null);
    assert.equal(skinned.boundingSphere, null);
  });
});
