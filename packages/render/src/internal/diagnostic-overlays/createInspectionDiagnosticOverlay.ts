import type {
  IAutoMovieInspectionLegendEntry,
  IAutoMovieMark,
  IAutoMovieVector3,
} from "@automovie/interface";
import * as THREE from "three";

import type { IAutoMovieRenderInspectionDiagnosticOverlay } from "../../scene/IAutoMovieRenderInspectionDiagnosticOverlay";
import type { IAutoMovieRenderInspectionDiagnosticsProps } from "../../scene/IAutoMovieRenderInspectionDiagnosticsProps";
import type { IAutoMovieRenderInspectionOverlay } from "../../scene/IAutoMovieRenderInspectionOverlay";
import { isMesh } from "../three-kinds/isMesh";
import type { ICreateInspectionDiagnosticOverlayWitness } from "./ICreateInspectionDiagnosticOverlayWitness";
import type { IKeptInspectionMark } from "./IKeptInspectionMark";
import type { IKeptInspectionOverlay } from "./IKeptInspectionOverlay";
import { buildInspectionMarks } from "./buildInspectionMarks";
import { cube } from "./cube";
import { legendOf } from "./legendOf";
import { placeInspectionCube } from "./placeInspectionCube";
import { select } from "./select";

/**
 * Create a witness-cube overlay that review pictures share.
 *
 * Each picture draws a translucent red wire cube at every confirmed error's
 * measured point and an amber one at every possible error's, in world space,
 * through the existing stroke renderer. Findings with interval-only or
 * other-time evidence remain in the report for review at their own time.
 * While the number of cubes, their colours and the stroke stay the same, the
 * cubes are moved by rewriting their vertices in place; otherwise they are
 * built again and the previous ones released. The overlay is attached to the
 * scene only for the caller's render, including when it throws.
 *
 * @returns The overlay; dispose it when the pictures end.
 */
export function createInspectionDiagnosticOverlay(): IAutoMovieRenderInspectionDiagnosticOverlay {
  let kept: IKeptInspectionOverlay | undefined;
  return {
    render: (
      props: IAutoMovieRenderInspectionDiagnosticsProps,
    ): IAutoMovieInspectionLegendEntry[] => {
      const witnesses: ICreateInspectionDiagnosticOverlayWitness[] = select(
        props.diagnostics,
      );
      if (witnesses.length === 0) {
        props.render();
        return [];
      }
      const signature: string = `${props.stroke}|${witnesses
        .map(({ color }: { color: number }): number => color)
        .join(",")}`;
      if (kept === undefined || kept.signature !== signature) {
        kept?.overlay.dispose();
        kept = undefined;
        const marks: IKeptInspectionMark[] = witnesses.map(
          (
            witness: { point: IAutoMovieVector3; color: number },
            index: number,
          ): { mark: IAutoMovieMark; color: number } => ({
            mark: cube(witness.point, index, witness.color),
            color: witness.color,
          }),
        );
        const overlay: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
          [{ anchor: null, marks }],
          {
            stroke: props.stroke,
            xray: true,
          },
        );
        for (const child of overlay.object.children)
          if (isMesh(child))
            for (const material of [child.material].flat())
              material.opacity = 0.78;
        kept = { overlay, marks, signature, width: 0, height: 0 };
      } else
        witnesses.forEach(
          (
            witness: { point: IAutoMovieVector3; color: number },
            index: number,
          ): void => placeInspectionCube(kept!.marks[index]!.mark, witness.point),
        );
      if (kept.width !== props.width || kept.height !== props.height) {
        kept.overlay.resize(props.width, props.height);
        kept.width = props.width;
        kept.height = props.height;
      }
      const object: THREE.Object3D = kept.overlay.object;
      props.scene.add(object);
      try {
        object.updateWorldMatrix(true, false);
        kept.overlay.update();
        props.render();
      } finally {
        props.scene.remove(object);
      }
      return legendOf(witnesses);
    },
    dispose: (): void => {
      kept?.overlay.dispose();
      kept = undefined;
    },
  };
}
