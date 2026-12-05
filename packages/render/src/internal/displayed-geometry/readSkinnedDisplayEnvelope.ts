import type { IAutoMovieSubjectBox } from "@automovie/interface";
import * as THREE from "three";
import type { AutoMovieRenderSkinnedMesh } from "../../scene/AutoMovieRenderSkinnedMesh";
import "../skeletal-pose/createDualQuaternionSkinningShaderPatch";
import { finiteAffine } from "./finiteAffine";

/**
 * Project the stock skin's owned conservative sphere by each world affine
 * row.
 */
export function readSkinnedDisplayEnvelope(
  mesh: AutoMovieRenderSkinnedMesh,
  admitExact: () => boolean,
): IAutoMovieSubjectBox | "budget" | null {
  if (!finiteAffine(mesh.matrixWorld)) return null;
  try {
    const sphere: THREE.Sphere | null = mesh.readBoundingSphere(admitExact);
    if (sphere === null) return "budget";
    const center = sphere.center.clone().applyMatrix4(mesh.matrixWorld);
    const e = mesh.matrixWorld.elements;
    const r: number = sphere.radius;
    const extent = new THREE.Vector3(
      r * Math.hypot(e[0], e[4], e[8]),
      r * Math.hypot(e[1], e[5], e[9]),
      r * Math.hypot(e[2], e[6], e[10]),
    );
    return r >= 0
      ? { min: center.clone().sub(extent), max: center.add(extent) }
      : null;
  } catch (_error) {
    return null;
  }
}
