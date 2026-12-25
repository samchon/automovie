import * as THREE from "three";

import type { AutoMovieRenderHumanPolygon } from "../../scene/skeletal/AutoMovieRenderHumanPolygon";
import { HUMAN_POLYGON_BUNS } from "./HUMAN_POLYGON_BUNS";

/**
 * Draw a faceted cap around the upper quarter of the head, with the bun that the
 * hair states or that its style has.
 */
export function buildHumanPolygonHair(
  bounds: THREE.Box3,
  hair: AutoMovieRenderHumanPolygon.IHair,
  attach: (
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
  cap.scale.copy(size).multiply(CAP.radii);
  cap.position.copy(size).multiply(CAP.offset).add(centre);
  cap.rotation.x = CAP.tilt;
  group.add(cap);
  const bun: AutoMovieRenderHumanPolygon.IBun | null =
    hair.bun === undefined ? HUMAN_POLYGON_BUNS[hair.style] : hair.bun;
  if (bun !== null) {
    const ball: THREE.Mesh = new THREE.Mesh(geometry, material);
    ball.name = "bun";
    ball.scale.setScalar(size.x * bun.radius);
    ball.position.set(
      centre.x,
      centre.y + size.y * bun.rise,
      centre.z - size.z * bun.back,
    );
    group.add(ball);
  }
  return attach(group, (): void => {
    geometry.dispose();
    material.dispose();
  });
}

/**
 * The cap in shares of the head's extents: a drawing convention, measured on nobody.
 * Its tilt sweeps the front edge up and leaves room for the raised brows.
 */
const CAP: {
  readonly radii: THREE.Vector3;
  readonly offset: THREE.Vector3;
  readonly tilt: number;
} = {
  radii: new THREE.Vector3(0.47, 0.19, 0.48),
  offset: new THREE.Vector3(0, 0.4, -0.14),
  tilt: -Math.PI / 6,
};
