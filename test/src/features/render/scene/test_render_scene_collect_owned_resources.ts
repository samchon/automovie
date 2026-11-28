import { AutoMovieRenderSceneResource } from "@automovie/render";
import { TestValidator } from "@nestia/e2e";
import * as THREE from "three";

/**
 * `collectOwnedResources` lists what a subtree must dispose.
 *
 * Scenarios:
 *
 * 1. Two meshes sharing one geometry and one material list the geometry and the
 *    material once; objects that are not meshes add nothing.
 * 2. A mesh's custom depth material is listed too.
 * 3. Textures a material holds are listed only when the caller owns textures.
 * 4. A subtree retirement disposes the built model's shared geometry, material,
 *    auxiliary materials and skeleton once, leaves a borrowed texture and a
 *    later replacement material alone, and survives a disposal event that
 *    clears the subtree.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names shared resource deduplication, custom depth material and optional texture ownership.
 * @evidence contracts/development/testing.md#behavioral-verification Traverses a native model subtree through the public resource collector. Compares the actual returned resource references with owned and borrowed texture settings.
 * @evidence contracts/development/testing.md#independent-expectations Two meshes use the same geometry and material instances, so each appears once. Their declared custom depth material is included. A borrowed texture is excluded unless the caller enables texture ownership.
 */
export function test_render_scene_collect_owned_resources(): void {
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
  TestValidator.predicate(
    "shared geometry and auxiliary resources",
    borrowed.length === resources.length &&
      resources.every((resource: { dispose(): void }): boolean =>
        borrowed.includes(resource),
      ),
  );
  const owned: readonly { dispose(): void }[] =
    AutoMovieRenderSceneResource.collectOwnedResources(root, true);
  TestValidator.predicate(
    "textures",
    owned.length === 6 && owned.includes(map),
  );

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
  TestValidator.equals("the model's resources retire once", events, [
    "geometry",
    "material",
    "depth",
    "distance",
    "bone texture",
  ]);
  TestValidator.predicate(
    "skeleton drops its bone texture",
    skeleton.boneTexture === null,
  );
}
