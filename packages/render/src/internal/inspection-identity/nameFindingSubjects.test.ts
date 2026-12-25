import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { AutoMovieRenderCollisionSource } from "../../scene/assembly/AutoMovieRenderCollisionSource";
import { nameFindingSubjects } from "./nameFindingSubjects";

function finding(...paths: string[]): IAutoMovieInspectionDiagnostics.IFinding {
  return {
    check: "collision",
    key: paths.join(),
    code: "scene-penetration",
    paths,
    category: "error",
    confidence: "confirmed",
    message: "Overlap.",
    witness: {},
  };
}

function box(name: string, x: number = 0): THREE.Mesh {
  const mesh: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1));
  mesh.name = name;
  mesh.position.x = x;
  return mesh;
}

function stage(...objects: THREE.Object3D[]): THREE.Scene {
  const scene: THREE.Scene = new THREE.Scene().add(...objects);
  scene.updateMatrixWorld(true);
  return scene;
}

/** The only subject of a finding about one path. */
function subject(
  scene: THREE.Object3D,
  path: string,
): IAutoMovieInspectionDiagnostics.ISubject | undefined {
  return nameFindingSubjects([finding(path)], scene)[0]?.subjects?.[0];
}

test("names the copy of a herd and its box alone", (): void => {
  const herd: THREE.InstancedMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    3,
  );
  herd.name = "herd";
  for (let index: number = 0; index < 3; ++index)
    herd.setMatrixAt(index, new THREE.Matrix4().makeTranslation(4 * index, 0, 0));
  herd.position.y = 10;
  const scene: THREE.Scene = stage(herd);
  assert.deepEqual(subject(scene, "herd/instance/2"), {
    path: "herd",
    part: {
      name: "instance",
      index: 2,
      bounds: { min: { x: 7.5, y: 9.5, z: -0.5 }, max: { x: 8.5, y: 10.5, z: 0.5 } },
    },
  });
  // A generator's own number and prefix replace the drawn order and the path.
  AutoMovieRenderCollisionSource.bindInstances(herd, { id: "riders", slots: [5, 17, 9] });
  assert.deepEqual(
    [subject(scene, "riders/slot/17")?.path, subject(scene, "riders/slot/17")?.part?.index],
    ["herd", 17],
  );
  assert.equal(subject(scene, "herd/instance/2"), undefined);
});

test("names the stretch of a rope", (): void => {
  const rope: THREE.Mesh = box("rope");
  AutoMovieRenderCollisionSource.bindCapsules(rope, {
    radius: 0.5,
    points: [0, 0, 0, 1, 0, 0, 1, 2, 0],
  });
  const named = subject(stage(rope), "rope/segment/1");
  assert.deepEqual([named?.path, named?.part?.name, named?.part?.index], ["rope", "segment", 1]);
  assert.deepEqual(named?.part?.bounds, {
    min: { x: 0.5, y: -0.5, z: -0.5 },
    max: { x: 1.5, y: 2.5, z: 0.5 },
  });
  assert.equal(subject(stage(rope), "rope/segment/2"), undefined);
});

test("tells wheels of one name apart and takes no name to pieces", (): void => {
  const car: THREE.Group = new THREE.Group();
  car.name = "car";
  car.add(box("wheel", 0), box("wheel", 5), box("wheel.front", 9));
  const scene: THREE.Scene = stage(car, box("a#b/c.d", 20), box("wheel", 30));
  const second = subject(scene, "car/wheel#1");
  assert.deepEqual([second?.path, second?.part?.name, second?.part?.index], ["car/wheel", "object", 1]);
  assert.equal(second?.part?.bounds?.min.x, 4.5);
  // An inspection path is its own subject, whatever it holds.
  for (const path of ["car/wheel.front", "a#b/c.d", "wheel", "wheel.front", "gone/slot/3"])
    assert.equal(subject(scene, path), undefined, path);
});

test("keeps the order of the paths and what a check named itself", (): void => {
  const own: IAutoMovieInspectionDiagnostics.IFinding = {
    ...finding("herd/instance/0"),
    subjects: [{ path: "herd", part: { name: "saddle" } }],
  };
  const herd: THREE.InstancedMesh = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial(),
    1,
  );
  herd.name = "herd";
  herd.setMatrixAt(0, new THREE.Matrix4());
  const [kept, pair, plain] = nameFindingSubjects(
    [own, finding("fence", "herd/instance/0"), finding("fence")],
    stage(herd, box("fence")),
  );
  assert.equal(kept, own);
  assert.deepEqual(pair?.subjects?.map(({ path, part }) => [path, part?.index]), [
    ["fence", undefined],
    ["herd", 0],
  ]);
  assert.equal(plain?.subjects, undefined);
});
