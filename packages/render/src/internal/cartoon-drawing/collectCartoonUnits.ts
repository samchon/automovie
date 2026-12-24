import type * as THREE from "three";

import type { IAutoMovieRenderCartoonForm } from "../../scene/mesh/IAutoMovieRenderCartoonForm";
import { isMorphRegionMesh } from "../scene-assembly/isMorphRegionMesh";
import { isMesh } from "../three-kinds/isMesh";
import type { ICartoonUnit } from "./ICartoonUnit";
import { MESH_CARTOON_FORMS } from "./MESH_CARTOON_FORMS";

/**
 * List the bodies a camera draws of a scene, in scene order.
 *
 * A morph region belongs to its part, so the joint between the two is neither
 * outlined nor shaded apart.
 */
export function collectCartoonUnits(
  scene: THREE.Scene,
  camera: THREE.Camera,
): ICartoonUnit[] {
  const units: Map<THREE.Object3D, ICartoonUnit & { pieces: THREE.Mesh[] }> =
    new Map();
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!isMesh(object) || !object.layers.test(camera.layers)) return;
    const owner: THREE.Object3D =
      isMorphRegionMesh(object) && object.parent !== null
        ? object.parent
        : object;
    const known: (ICartoonUnit & { pieces: THREE.Mesh[] }) | undefined =
      units.get(owner);
    if (known !== undefined) {
      known.pieces.push(object);
      return;
    }
    const form: IAutoMovieRenderCartoonForm =
      MESH_CARTOON_FORMS.get(owner as THREE.Mesh) ?? SURFACE;
    const count: number = units.size + 1;
    units.set(owner, {
      id: form.form === "mass" ? -count : count + kindOf(form),
      form,
      pieces: [object],
    });
  });
  return [...units.values()];
}

/** The fraction that tells the line program how a body is outlined. */
function kindOf({ form, smoothing = 0 }: IAutoMovieRenderCartoonForm): number {
  if (form === "flat") return 0.5;
  return smoothing > 0 ? 0.25 : 0;
}

/** A mesh nobody described. */
const SURFACE: IAutoMovieRenderCartoonForm = { form: "surface" };
