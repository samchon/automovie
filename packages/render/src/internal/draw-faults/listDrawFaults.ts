import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

import { inspectionEntityPathOfImplementation } from "../inspection-identity/inspectionEntityPathOfImplementation";
import { isMesh } from "../three-kinds/isMesh";
import { DIRECT_DRAWINGS } from "./DIRECT_DRAWINGS";
import { DIRECT_FAULTS } from "./DIRECT_FAULTS";
import { drawFaultRows } from "./drawFaultRows";
import { readDrawFaults } from "./readDrawFaults";
import { recordDrawFault } from "./recordDrawFault";

/**
 * List everything beneath a root that is drawn otherwise than it was asked for.
 *
 * A fault of a material or a geometry names every object that draws it, once. What is hidden is
 * listed too, because its fault may be the reason that it is hidden. No fault
 * stops a delivery: the picture is there, and this says what is wrong with it.
 */
export function listDrawFaults(
  root: THREE.Object3D,
): Pick<IAutoMovieInspectionDiagnostics, "findings" | "coverage"> {
  // A transferred object may still carry the last observation of another
  // scene. Only this scene's own standalone draw can describe this picture.
  let scene: THREE.Object3D = root;
  while (scene.parent && !("isScene" in scene)) scene = scene.parent;
  const drawing = DIRECT_DRAWINGS.get(scene);
  const holders: Map<{ readonly userData: Readonly<Record<string, unknown>> }, Set<THREE.Object3D>> = new Map();
  function hold(
    holder: THREE.Object3D | THREE.Material | THREE.BufferGeometry,
    object: THREE.Object3D,
  ): void {
    if (holder.userData.automovieDrawFaults === undefined &&
        (!drawing || DIRECT_FAULTS.get(holder)?.drawing !== drawing)) return;
    const objects: Set<THREE.Object3D> = holders.get(holder) ?? new Set();
    holders.set(holder, objects.add(object));
  }
  root.traverse((object: THREE.Object3D): void => {
    hold(object, object);
    if (isMesh(object)) {
      hold(object.geometry, object);
      const material: THREE.Material | THREE.Material[] = object.material;
      if (Array.isArray(material)) {
        for (let i: number = 0; i < material.length; ++i)
          hold(material[i]!, object);
      } else {
        hold(material, object);
      }
    }
  });

  const frontiers: Map<THREE.Object3D, ReadonlyMap<string, readonly THREE.Object3D[]>> = new Map();
  const findings: Map<string, IAutoMovieInspectionDiagnostics.IFinding> = new Map();
  for (const [holder, objects] of holders) {
    const paths: readonly string[] = [...objects].map((object): string => inspectionEntityPathOfImplementation(root, object, frontiers))
      .sort(AutoMovieGeometryText.compareCodeUnits);
    const standalone: boolean = !!drawing &&
      DIRECT_FAULTS.get(holder)?.drawing === drawing;
    for (const fault of readDrawFaults(holder, standalone))
      recordDrawFault(findings, paths, fault);
  }
  return drawFaultRows(findings);
}
