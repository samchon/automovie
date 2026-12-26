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
  const units: Map<THREE.Object3D, IBody> = new Map();
  scene.traverseVisible((object: THREE.Object3D): void => {
    if (!isMesh(object) || !object.layers.test(camera.layers)) return;
    const owner: THREE.Object3D =
      isMorphRegionMesh(object) && object.parent !== null
        ? object.parent
        : object;
    let unit: IBody | undefined = units.get(owner);
    if (unit === undefined) {
      const form: IAutoMovieRenderCartoonForm =
        MESH_CARTOON_FORMS.get(owner as THREE.Mesh) ?? SURFACE;
      const count: number = units.size + 1;
      unit = {
        id: form.form === "mass" ? -count : count + kindOf(form),
        form,
        pieces: [],
        slots: 0,
        hasInk: false,
      };
      units.set(owner, unit);
    }
    unit.pieces.push(object);
    const { material }: THREE.Mesh = object;
    unit.slots += Array.isArray(material) ? material.length : 1;
    unit.hasInk ||= Array.isArray(material) ? material.some(inked) : inked(material);
  });
  return [...units.values()];
}

interface IBody extends ICartoonUnit {
  pieces: THREE.Mesh[];
  slots: number;
  hasInk: boolean;
}

function inked(material: THREE.Material): boolean {
  return material.userData.automovieCartoonInk !== undefined;
}

/** The fraction that tells the line program how a body is outlined. */
function kindOf({ form, smoothing = 0 }: IAutoMovieRenderCartoonForm): number {
  if (form === "flat") return 0.5;
  return smoothing > 0 ? 0.25 : 0;
}

/** A mesh nobody described. */
const SURFACE: IAutoMovieRenderCartoonForm = { form: "surface" };
