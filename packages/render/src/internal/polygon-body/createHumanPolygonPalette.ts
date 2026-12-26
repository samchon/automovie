import * as THREE from "three";

import type { IPrimaryFailure } from "../render-modes/IPrimaryFailure";
import { reportSceneRetirement } from "../scene-assembly/reportSceneRetirement";
import type { IHumanPolygonPalette } from "./IHumanPolygonPalette";
import { validateHumanPolygonColors } from "./validateHumanPolygonColors";

/**
 * Own the optional part-colour materials beside an existing polygon drawing.
 *
 * Geometry and the default clay belong to the caller. Each replacement builds
 * all assignments, takes ownership of the new RGB pool, then retires the old
 * pool. A failed build or retirement refuses further replacements and retains
 * bounded uncertain owners without retrying their attempted cleanup.
 *
 * The drawing's guarded disposer invokes dispose inside its existing fan-out,
 * passes failure as that collector's primary cause, and calls
 * completeRetirement only after the entire drawing retires successfully. This
 * preserves resource attempt order, one-attempt semantics and uncertain
 * ownership on failure.
 *
 * @param material Borrowed default clay, also used as the clone template.
 * @param partMeshes Existing meshes indexed by their actual emitted bone names.
 * @param sheets Open surfaces that need a material visible from both sides.
 * @returns Colour replacement and the drawing owner's retirement hooks.
 */
export function createHumanPolygonPalette(
  material: THREE.MeshStandardMaterial,
  partMeshes: ReadonlyMap<string, THREE.Mesh>,
  sheets?: ReadonlySet<string>,
): IHumanPolygonPalette {
  let colorMaterials: Map<number | string, THREE.MeshStandardMaterial> = new Map();
  let colorFailure: IPrimaryFailure | undefined;
  const uncertainMaterials: Set<THREE.MeshStandardMaterial> = new Set();

  /**
   * Preserve complete palette replacement before retiring the previous pool.
   */
  function setPartColors(colors?: Readonly<Record<string, number>>): void {
    if (colorFailure !== undefined) throw colorFailure.error;
    validateHumanPolygonColors(colors);
    const next: Map<number | string, THREE.MeshStandardMaterial> = new Map();
    const assignments: [THREE.Mesh, THREE.MeshStandardMaterial][] = [];
    try {
      for (const [name, mesh] of partMeshes) {
        const value: number | undefined = colors?.[name];
        let selected: THREE.MeshStandardMaterial = material;
        const sheet = sheets?.has(name);
        const key = sheet ? `sheet/${value ?? "default"}` : value;
        if (key !== undefined) {
          if (!next.has(key)) {
            const tinted: THREE.MeshStandardMaterial = material.clone();
            next.set(key, tinted);
            if (sheet) tinted.side = THREE.DoubleSide;
            if (value !== undefined) tinted.color.setHex(value);
          }
          selected = next.get(key)!;
        }
        assignments.push([mesh, selected]);
      }
    } catch (error: unknown) {
      for (const tinted of next.values()) uncertainMaterials.add(tinted);
      try {
        reportSceneRetirement(
          [...next.values()].map(
            (tinted: THREE.MeshStandardMaterial): (() => void) =>
              (): void =>
                tinted.dispose(),
          ),
          { error },
        );
      } catch (cause: unknown) {
        colorFailure = { error: cause };
        throw cause;
      }
    }
    const previous = colorMaterials;
    colorMaterials = next;
    for (const [mesh, selected] of assignments) mesh.material = selected;
    try {
      reportSceneRetirement(
        [...previous.values()].map(
          (tinted: THREE.MeshStandardMaterial): (() => void) =>
            (): void =>
              tinted.dispose(),
        ),
      );
    } catch (error: unknown) {
      for (const tinted of previous.values()) uncertainMaterials.add(tinted);
      colorFailure = { error };
      throw error;
    }
  }

  return {
    setPartColors,
    get failure(): { error: unknown } | undefined {
      return colorFailure;
    },
    dispose: (): void => {
      reportSceneRetirement(
        [...colorMaterials.values()].map(
          (tinted: THREE.MeshStandardMaterial): (() => void) =>
            (): void =>
              tinted.dispose(),
        ),
      );
    },
    completeRetirement: (): void => {
      colorMaterials.clear();
      uncertainMaterials.clear();
    },
  };
}
