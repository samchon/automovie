import * as THREE from "three";

import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieRenderSceneResource } from "../index";

test("reports one retirement failure directly or groups several with their messages", () => {
  const first: Error = new Error("a");
  const second: Error = new Error("b");
  const retireFirst: () => never = (): never => { throw first; };
  const retireSecond: () => never = (): never => { throw second; };

  assert.throws(
    () => AutoMovieRenderSceneResource.reportRetirement([retireFirst]),
    (error: unknown): boolean => error === first,
  );
  assert.throws(
    () => AutoMovieRenderSceneResource.reportRetirement([retireFirst, retireSecond]),
    (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.equal(error.message, "Resource retirement failed: a; b");
      assert.equal(error.errors.length, 2);
      assert.equal(error.errors[0], first);
      assert.equal(error.errors[1], second);
      return true;
    },
  );
});

test("collectOwnedResources lists what a subtree must dispose", (): void => {
  const geometry: THREE.BoxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const map: THREE.Texture = new THREE.Texture();
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
    map,
  });
  const depth: THREE.MeshDepthMaterial = new THREE.MeshDepthMaterial();
  const distance: THREE.MeshDistanceMaterial = new THREE.MeshDistanceMaterial();
  const skeleton: THREE.Skeleton = new THREE.Skeleton([new THREE.Bone()]);
  skeleton.computeBoneTexture();
  const first: THREE.SkinnedMesh = new THREE.SkinnedMesh(geometry, material);
  const second: THREE.SkinnedMesh = new THREE.SkinnedMesh(geometry, material);
  first.bind(skeleton);
  second.bind(skeleton);
  first.customDepthMaterial = depth;
  second.customDepthMaterial = depth;
  second.customDistanceMaterial = distance;
  const root: THREE.Group = new THREE.Group();
  root.add(first, second, new THREE.Group());

  const resources: readonly { dispose(): void }[] = [
    geometry,
    material,
    depth,
    distance,
    skeleton,
  ];
  const borrowed: readonly { dispose(): void }[] =
    AutoMovieRenderSceneResource.collectOwnedResources(root);
  assert.equal(
    borrowed.length === resources.length &&
      resources.every((resource: { dispose(): void }): boolean =>
        borrowed.includes(resource),
      ),
    true,
    "shared geometry and auxiliary resources",
  );
  const owned: readonly { dispose(): void }[] =
    AutoMovieRenderSceneResource.collectOwnedResources(root, true);
  assert.equal(owned.length === 6 && owned.includes(map), true, "textures");

  const dispose: () => void =
    AutoMovieRenderSceneResource.createSubtreeRetirement(root);
  const events: string[] = [];
  const replacement: THREE.MeshStandardMaterial =
    new THREE.MeshStandardMaterial();
  first.material = replacement;
  geometry.addEventListener("dispose", (): void => {
    events.push("geometry");
    root.clear();
  });
  material.addEventListener("dispose", (): void => {
    events.push("material");
  });
  depth.addEventListener("dispose", (): void => {
    events.push("depth");
  });
  distance.addEventListener("dispose", (): void => {
    events.push("distance");
  });
  skeleton.boneTexture!.addEventListener("dispose", (): void => {
    events.push("bone texture");
  });
  map.addEventListener("dispose", (): void => {
    events.push("borrowed texture");
  });
  replacement.addEventListener("dispose", (): void => {
    events.push("temporary material");
  });
  dispose();
  dispose();
  assert.deepEqual(
    events,
    [
    "geometry",
    "material",
    "depth",
    "distance",
    "bone texture",
  ],
    "the model's resources retire once",
  );
  assert.equal(
    skeleton.boneTexture === null,
    true,
    "skeleton drops its bone texture",
  );
});
