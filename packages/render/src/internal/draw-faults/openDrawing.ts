import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import type * as THREE from "three";

import type { AutoMovieRenderDraw } from "../../draw/AutoMovieRenderDraw";
import { appendInspectionMarkFindings } from "../diagnostic-overlays/appendInspectionMarkFindings";
import { DRAWING } from "./DRAWING";
import { drawFaultRows } from "./drawFaultRows";
import { releaseSurfaceDrawing } from "./releaseSurfaceDrawing";

/**
 * Collect only this output's drawing events. A nested draw returns its
 * scene to the outer draw on release. No object or observer survives the
 * output. Storage and publication are linear in distinct findings.
 */
export function openDrawing(scene: THREE.Scene): AutoMovieRenderDraw.IDrawing {
  releaseSurfaceDrawing(scene);
  const active: Map<string, IAutoMovieInspectionDiagnostics.IFinding>[] =
    DRAWING.get(scene) ?? [];
  const findings: Map<string, IAutoMovieInspectionDiagnostics.IFinding> = new Map();
  if (active.length === 0) DRAWING.set(scene, active);
  active.push(findings);
  return {
    report: (packet, scope, time) =>
      findings.size === 0
        ? packet
        : appendInspectionMarkFindings(packet, scope, time, [
            drawFaultRows(findings),
          ]),
    dispose: () => {
      const index: number = active.lastIndexOf(findings);
      if (index < 0) return;
      active.splice(index, 1);
      if (active.length === 0) DRAWING.delete(scene);
    },
  };
}
