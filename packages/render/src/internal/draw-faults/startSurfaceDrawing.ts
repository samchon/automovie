import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

import { inspectionEntityPathOfImplementation } from "../inspection-identity/inspectionEntityPathOfImplementation";
import { DIRECT_DRAWINGS } from "./DIRECT_DRAWINGS";
import { DIRECT_FAULTS } from "./DIRECT_FAULTS";
import { DRAWING } from "./DRAWING";
import type { IDrawFault } from "./IDrawFault";
import { recordDrawFault } from "./recordDrawFault";
import { releaseSurfaceDrawing } from "./releaseSurfaceDrawing";

/**
 * Name objects while they still belong to this particular placement. A later
 * layer can reuse the very same mesh under a different path. Resolve each
 * sibling set once per affected draw, without another traversal of the scene.
 */
export function startSurfaceDrawing(scene: THREE.Scene): (
  object: THREE.Mesh | THREE.Camera, fault: IDrawFault,
) => void {
  releaseSurfaceDrawing(scene);
  const findings: Map<string, IAutoMovieInspectionDiagnostics.IFinding> | undefined =
    DRAWING.get(scene)?.at(-1);
  let frontiers: Parameters<typeof inspectionEntityPathOfImplementation>[2];
  return (object, fault) => {
    if (findings !== undefined) {
      const path: string = "isCamera" in object
        ? "camera"
        : inspectionEntityPathOfImplementation(
            scene,
            object,
            frontiers ??= new Map(),
          );
      recordDrawFault(findings, [path], fault);
    } else {
      let drawing = DIRECT_DRAWINGS.get(scene);
      if (!drawing) {
        drawing = { active: true };
        DIRECT_DRAWINGS.set(scene, drawing);
      }
      let direct = DIRECT_FAULTS.get(object);
      if (direct?.drawing !== drawing) {
        direct = { drawing, faults: new Map() };
        DIRECT_FAULTS.set(object, direct);
      }
      direct.faults.set(
        JSON.stringify([fault.code, fault.about ?? null]),
        fault,
      );
    }
  };
}
