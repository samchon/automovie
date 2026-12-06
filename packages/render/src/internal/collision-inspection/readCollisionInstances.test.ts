import type { IAutoMovieSceneCollision } from "@automovie/interface";
import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ICollisionGeometryReadings } from "./ICollisionGeometryReadings";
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

  function read(
    mesh: THREE.InstancedMesh,
    parts?: number,
    readings: ICollisionGeometryReadings = { boxes: new Map(), rigid: new Map() },
  ): { stopped: boolean; added: IAutoMovieSceneCollision.IPart[] } {
    const added: IAutoMovieSceneCollision.IPart[] = [];
    const stopped: boolean = readCollisionInstances(
      mesh,
      "batch",
      { posedVertices: 1_000_000, ...(parts === undefined ? {} : { parts }) },
      (part: IAutoMovieSceneCollision.IPart): void => void added.push(part),
      readings,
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

  test("proves a shared geometry's box once per reader and keeps the proof in the reader's readings", (): void => {
    // Two batches drawing one geometry leave one proof; a second batch read
    // through the same readings uses it even after a raw coordinate edit,
    // because a reader serves one placed instant.
    const first: THREE.InstancedMesh = batch();
    const second: THREE.InstancedMesh = new THREE.InstancedMesh(first.geometry, first.material, 1);
    second.setMatrixAt(0, new THREE.Matrix4().makeTranslation(-2, 0, 0));
    second.updateMatrixWorld(true);
    const readings: ICollisionGeometryReadings = { boxes: new Map(), rigid: new Map() };
    assert.deepEqual(centres(read(first, undefined, readings).added), [0, 3]);
    const positions = first.geometry.getAttribute("position");
    for (let i: number = 0; i < positions.count; ++i) positions.setX(i, positions.getX(i) + 1);
    assert.deepEqual(centres(read(second, undefined, readings).added), [-2]);
    assert.deepEqual([...readings.boxes.keys()], [first.geometry]);
    assert.equal(readings.rigid.size, 0);
  });

  test("stops before an eligible instance once the part allowance is spent", (): void => {
    assert.deepEqual(read(batch(), 0), { stopped: true, added: [] });
  });
});
