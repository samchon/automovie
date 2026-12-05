import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { readCollisionInstances } from "./readCollisionInstances";

describe("readCollisionInstances", (): void => {
  /** A stock box batch with one instance at the origin and one 3 m along +x. */
  function batch(): THREE.InstancedMesh {
    const mesh: THREE.InstancedMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 3);
    mesh.setMatrixAt(0, new THREE.Matrix4());
    // A withdrawn member draws nothing and yields no part.
    mesh.setMatrixAt(1, new THREE.Matrix4().makeScale(0, 0, 0));
    mesh.setMatrixAt(2, new THREE.Matrix4().makeTranslation(3, 0, 0));
    mesh.updateMatrixWorld(true);
    return mesh;
  }

  function read(mesh: THREE.InstancedMesh, parts?: number): { stopped: boolean; added: IAutoMovieSceneCollision.IPart[] } {
    const added: IAutoMovieSceneCollision.IPart[] = [];
    const stopped: boolean = readCollisionInstances(
      mesh,
      "batch",
      { posedVertices: 1_000_000, ...(parts === undefined ? {} : { parts }) },
      (part: IAutoMovieSceneCollision.IPart): void => void added.push(part),
    );
    return { stopped, added };
  }

  function centres(added: readonly IAutoMovieSceneCollision.IPart[]): (number | undefined)[] {
    return added.map(({ geometry }) => (geometry?.kind === "shape" ? geometry.collider.pose.position.x : undefined));
  }

  test("reads each drawn stock box instance as an exact displayed solid named by its index", (): void => {
    const { stopped, added } = read(batch());
    assert.equal(stopped, false);
    assert.deepEqual(added.map(({ id }) => id), ["batch/instance/0", "batch/instance/2"]);
    assert.deepEqual(centres(added), [0, 3]);
  });

  test("reads the shared box again on each call, so a raw coordinate edit moves every instance", (): void => {
    const mesh: THREE.InstancedMesh = batch();
    const positions = mesh.geometry.getAttribute("position");
    for (let i: number = 0; i < positions.count; ++i) positions.setX(i, positions.getX(i) + 1);
    assert.deepEqual(centres(read(mesh).added), [1, 4]);
  });

  test("stops before an eligible instance once the part allowance is spent", (): void => {
    assert.deepEqual(read(batch(), 0), { stopped: true, added: [] });
  });
});
