import type { IAutoMovieRenderInspectionDiagnosticsProps } from "../../scene/inspection/IAutoMovieRenderInspectionDiagnosticsProps";
import type { IAutoMovieRenderInspectionOverlay } from "../../scene/inspection/IAutoMovieRenderInspectionOverlay";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import type { IKeptInspectionMark } from "./IKeptInspectionMark";
import { buildInspectionMarks } from "./buildInspectionMarks";

/** Draw a picture with the outlines of the parts its findings concern. */
export function withPartOutlines<T>(
  props: IAutoMovieRenderInspectionDiagnosticsProps,
  marks: IKeptInspectionMark[],
  draw: () => T,
): T {
  if (marks.length === 0) return draw();
  const overlay: IAutoMovieRenderInspectionOverlay = buildInspectionMarks(
    [{ anchor: null, marks }],
    { stroke: props.stroke, xray: true },
  );
  overlay.resize(props.width, props.height);
  props.scene.add(overlay.object);
  try {
    updateWorldPlacement(overlay.object);
    overlay.update();
    return draw();
  } finally {
    overlay.dispose();
  }
}
