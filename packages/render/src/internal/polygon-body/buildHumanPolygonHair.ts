import * as THREE from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";

/**
 * Draw a faceted cap around the upper quarter of the head, with an optional
 * bun at the back. The proportions are drawing conventions in head axes.
 * Sweep the front edge up to leave room for the raised polygon brows.
 */
export function buildHumanPolygonHair(
  bounds: THREE.Box3,
  hair: AutoMovieRenderHumanPolygon.IHair,
  attach: (
    bone: string,
    object: THREE.Object3D,
    release: () => void,
  ) => () => void,
): () => void {
  const size: THREE.Vector3 = bounds.getSize(new THREE.Vector3());
  const centre: THREE.Vector3 = bounds.getCenter(new THREE.Vector3());
  const geometry: THREE.SphereGeometry = new THREE.SphereGeometry(1, 12, 8);
  const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({
    color: hair.color,
    flatShading: true,
    roughness: 0.9,
  });
  const group: THREE.Group = new THREE.Group();
  group.name = "human.polygon.hair";
  const cap: THREE.Mesh = new THREE.Mesh(geometry, material);
  cap.name = "crown";
  cap.scale.set(size.x * 0.47, size.y * 0.19, size.z * 0.48);
  cap.position.set(centre.x, centre.y + size.y * 0.4, centre.z - size.z * 0.14);
  cap.rotation.x = -Math.PI / 6;
  group.add(cap);
  if (hair.style === "bun") {
    const bun: THREE.Mesh = new THREE.Mesh(geometry, material);
    bun.name = "bun";
    bun.scale.setScalar(size.x * 0.23);
    bun.position.set(centre.x, centre.y + size.y * 0.37, bounds.min.z);
    group.add(bun);
  }
  return attach("head", group, (): void => {
    geometry.dispose();
    material.dispose();
  });
}
