import type { AutoMovieHumanModel } from "@automovie/human";
import type {
  IAutoMovieFigureBone,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../scene/skeletal/AutoMovieRenderHumanCartoon";

/** Resolve the registered face sites once against the actual stock shell. */
export function resolveHumanPolygonFaceAnchors(
  bones: ReadonlyMap<string, IAutoMovieFigureBone>,
  roles: Pick<AutoMovieHumanModel.IRings["parts"], "head" | "eyes" | "sites">,
  geometry: THREE.BufferGeometry,
  box: THREE.Box3,
): AutoMovieRenderHumanCartoon.IHeadAnchors | undefined {
  function projection(
    bone: IAutoMovieFigureBone,
    head: IAutoMovieFigureBone,
  ): [number, number] {
    return [
      bone.position[0] - head.position[0],
      bone.position[1] - head.position[1],
    ];
  }
  const head: IAutoMovieFigureBone | undefined = bones.get(roles.head);
  const leftEye: IAutoMovieFigureBone | undefined = bones.get(
    roles.eyes.left,
  );
  const rightEye: IAutoMovieFigureBone | undefined = bones.get(
    roles.eyes.right,
  );
  if (head === undefined || leftEye === undefined || rightEye === undefined)
    return undefined;
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const index: THREE.BufferAttribute = geometry.getIndex()!;
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const hit: THREE.Vector3 = new THREE.Vector3();
  const offset: THREE.Vector3 = new THREE.Vector3();
  function front(d: IAutoMovieVector3): [number, number] | undefined {
    const direction: THREE.Vector3 = new THREE.Vector3(
      d.x,
      d.y,
      d.z,
    ).normalize();
    const ray: THREE.Ray = new THREE.Ray(centre, direction);
    let far: number = -Infinity;
    let point: [number, number] | undefined;
    for (let i: number = 0; i < index.count; i += 3) {
      const intersection: THREE.Vector3 | null = ray.intersectTriangle(
        a.fromBufferAttribute(position, index.getX(i)),
        b.fromBufferAttribute(position, index.getX(i + 1)),
        c.fromBufferAttribute(position, index.getX(i + 2)),
        false,
        hit,
      );
      if (intersection === null) continue;
      const t: number = offset.subVectors(hit, centre).dot(direction);
      if (t > far) {
        far = t;
        point = [hit.x, hit.y];
      }
    }
    return point;
  }
  const nose: [number, number] | undefined = front(roles.sites.nose);
  const mouth: [number, number] | undefined = front(roles.sites.mouth);
  return nose === undefined || mouth === undefined
    ? undefined
    : {
        leftEye: projection(leftEye, head),
        rightEye: projection(rightEye, head),
        nose,
        mouth,
      };
}
