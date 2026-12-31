import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";

import type { PosedSkinnedMesh } from "../skeletal-pose/PosedSkinnedMesh";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { finiteAffine } from "./finiteAffine";

/**
 * Project the stock skin's owned conservative sphere by each world affine
 * row. A skin whose sphere is infinite answers with its exact box, because a pair
 * of bodies is sought by finite boxes. It is `"undecided"` where that box holds a
 * vertex that the engine may blend to another place.
 */
export function readSkinnedDisplayEnvelope(
  mesh: PosedSkinnedMesh,
  admitExact: () => boolean,
): IAutoMovieSubjectBox | "budget" | "undecided" | null {
  if (!finiteAffine(mesh.matrixWorld)) return null;
  try {
    const sphere: THREE.Sphere | null = mesh.readBoundingSphere(admitExact);
    if (sphere === null) return "budget";
    if (sphere.radius === Infinity) {
      if (!admitExact()) return "budget";
      if (!mesh.decides("body")) return "undecided";
      mesh.computeBoundingBox();
      const { min, max } = mesh.boundingBox.clone().applyMatrix4(
        mesh.matrixWorld,
      );
      return min.x <= max.x ? { min, max } : null;
    }
    const center = sphere.center.clone().applyMatrix4(mesh.matrixWorld);
    const e = mesh.matrixWorld.elements;
    const r: number = sphere.radius;
    const extent = new THREE.Vector3(
      r * AutoMovieGeometryMath.hypot(e[0], e[4], e[8]),
      r * AutoMovieGeometryMath.hypot(e[1], e[5], e[9]),
      r * AutoMovieGeometryMath.hypot(e[2], e[6], e[10]),
    );
    return r >= 0
      ? { min: center.clone().sub(extent), max: center.add(extent) }
      : null;
  } catch (_error) {
    return null;
  }
}
