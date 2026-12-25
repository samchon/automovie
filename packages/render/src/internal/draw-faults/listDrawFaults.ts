import { AutoMovieGeometryText } from "@automovie/geometry";
import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

import { inspectionEntityPathOfImplementation } from "../inspection-identity/inspectionEntityPathOfImplementation";
import { isMesh } from "../three-kinds/isMesh";
import type { IDrawFault } from "./IDrawFault";
import { readDrawFaults } from "./readDrawFaults";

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
  const holders: Map<{ readonly userData: Readonly<Record<string, unknown>> }, Set<THREE.Object3D>> = new Map();
  function hold(
    holder: THREE.Object3D | THREE.Material | THREE.BufferGeometry,
    object: THREE.Object3D,
  ): void {
    if (holder.userData.automovieDrawFaults === undefined) return;
    const objects: Set<THREE.Object3D> = holders.get(holder) ?? new Set();
    holders.set(holder, objects.add(object));
  }
  root.traverse((object: THREE.Object3D): void => {
    hold(object, object);
    if (isMesh(object))
      for (
      const part of
      [object.geometry, object.material].flat()
    )
      hold(part, object);
  });

  const frontiers: Map<THREE.Object3D, ReadonlyMap<string, readonly THREE.Object3D[]>> = new Map();
  const findings: Map<string, IAutoMovieInspectionDiagnostics.IFinding> = new Map();
  for (const [holder, objects] of holders) {
    const paths: readonly string[] = [...objects].map((object): string => inspectionEntityPathOfImplementation(root, object, frontiers))
      .sort(AutoMovieGeometryText.compareCodeUnits);
    for (
      const { code, about, message, category = "error" } of
      readDrawFaults(holder) as readonly IDrawFault[]
    ) {
      const key: string = JSON.stringify([code, about ?? null, ...paths]);
      // Two materials of one object may lack the same thing.
      if (!findings.has(key))
        findings.set(key, { check: CHECK, key, code, paths, category, blocks: false, confidence: "confirmed", message, witness: {} });
    }
  }
  return {
    findings: [...findings.values()],
    coverage: [...findings.values()].map((
      { key, paths },
    ): IAutoMovieInspectionDiagnostics.ICoverage =>
      ({ check: CHECK, key, paths, required: false, success: true })),
  };
}

const CHECK: string = "drawing";
