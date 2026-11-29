import { AutoMovieEngineHumanoidSurfaceRegions } from "@automovie/engine";
import type {
  IAutoMovieHumanBindBone,
  IAutoMovieHumanoidSurfaceRegions,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { AutoMovieRenderHumanCartoon } from "../../AutoMovieRenderHumanCartoon";

/* Resolve the registered face sites once against the actual stock shell. */
export function resolveHumanPolygonFaceAnchors(
  bones: ReadonlyMap<string, IAutoMovieHumanBindBone>,
  geometry: THREE.BufferGeometry,
  box: THREE.Box3,
): AutoMovieRenderHumanCartoon.IHeadAnchors | undefined {
  function projection(
    bone: IAutoMovieHumanBindBone,
    head: IAutoMovieHumanBindBone,
  ): [number, number] {
    return [
      bone.position[1] - head.position[1],
      bone.position[2] - head.position[2],
    ];
  }
  const head: IAutoMovieHumanBindBone | undefined = bones.get("head");
  const leftEye: IAutoMovieHumanBindBone | undefined = bones.get("leftEye");
  const rightEye: IAutoMovieHumanBindBone | undefined = bones.get("rightEye");
  if (head === undefined || leftEye === undefined || rightEye === undefined)
    return undefined;
  // The ray starts where the engine starts the region's ray, read in the
  // drawing's head frame, whose origin is the head joint: a share of the way
  // up to the drawn head's top for a `top` station, or the drawn bounds'
  // centre.
  function station(site: "nose" | "mouth"): THREE.Vector3 {
    const at: IAutoMovieHumanoidSurfaceRegions.IOrigin =
      AutoMovieEngineHumanoidSurfaceRegions.TABLE[site]!.station;
    return at.type === "station" && at.toward === "top"
      ? new THREE.Vector3(0, at.share * box.max.y, 0)
      : box.getCenter(new THREE.Vector3());
  }
  const position: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    geometry.getAttribute("position");
  const index: THREE.BufferAttribute = geometry.getIndex()!;
  const a: THREE.Vector3 = new THREE.Vector3();
  const b: THREE.Vector3 = new THREE.Vector3();
  const c: THREE.Vector3 = new THREE.Vector3();
  const hit: THREE.Vector3 = new THREE.Vector3();
  const offset: THREE.Vector3 = new THREE.Vector3();
  function front(site: "nose" | "mouth"): [number, number] | undefined {
    const d: IAutoMovieVector3 =
      AutoMovieEngineHumanoidSurfaceRegions.TABLE[site]!.direction;
    // The engine directions are canonical. Reflect them into the drawing's
    // head frame, then use the same station on its actual triangles.
    const direction: THREE.Vector3 = new THREE.Vector3(
      d.z,
      d.y,
      d.x,
    ).normalize();
    const centre: THREE.Vector3 = station(site);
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
        point = [hit.y, hit.z];
      }
    }
    return point;
  }
  const nose: [number, number] | undefined = front("nose");
  const mouth: [number, number] | undefined = front("mouth");
  return nose === undefined || mouth === undefined
    ? undefined
    : {
        leftEye: projection(leftEye, head),
        rightEye: projection(rightEye, head),
        nose,
        mouth,
      };
}
