import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import type { IAutoMovieRenderInspectionDiagnosticsProps } from "../../scene/inspection/IAutoMovieRenderInspectionDiagnosticsProps";
import type { IAutoMovieRenderInspectionOverlay } from "../../scene/inspection/IAutoMovieRenderInspectionOverlay";
import { updateWorldPlacement } from "../scene-assembly/updateWorldPlacement";
import { COLOR } from "./COLOR";
import { EDGES } from "./EDGES";
import type { IKeptInspectionMark } from "./IKeptInspectionMark";
import { POSSIBLE_COLOR } from "./POSSIBLE_COLOR";
import { buildInspectionMarks } from "./buildInspectionMarks";

/**
 * Draw a picture with a box around each part a finding of its second concerns,
 * such as one copy of a herd, in the colour of the finding's witness.
 *
 * A finding about a whole object draws no box, because its name tells it.
 */
export function withPartOutlines<T>(
  props: IAutoMovieRenderInspectionDiagnosticsProps,
  draw: () => T,
): T {
  const marks: IKeptInspectionMark[] = (props.diagnostics?.findings ?? [])
    .filter(
      ({
        hold,
        witness: { time },
      }: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
        time === undefined ||
        time.filmTime === props.diagnostics!.time.filmTime ||
        hold === true,
    )
    .flatMap(
      ({
        category,
        confidence,
        subjects,
      }: IAutoMovieInspectionDiagnostics.IFinding): IKeptInspectionMark[] =>
        (subjects ?? []).flatMap(
          ({
            path,
            part,
          }: IAutoMovieInspectionDiagnostics.ISubject): IKeptInspectionMark[] =>
            part?.bounds === undefined
              ? []
              : [
                  outline(
                    path,
                    part.bounds,
                    category === "error" && confidence === "confirmed"
                      ? COLOR
                      : POSSIBLE_COLOR,
                  ),
                ],
        ),
    );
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

/** The twelve edges of a world box. */
function outline(
  path: string,
  { min, max }: IAutoMovieSubjectBox,
  color: number,
): IKeptInspectionMark {
  function place(x: number, y: number, z: number): number[] {
    return [
      x < 0 ? min.x : max.x,
      y < 0 ? min.y : max.y,
      z < 0 ? min.z : max.z,
    ];
  }
  return {
    color,
    mark: {
      path,
      kind: "production/diagnostic",
      label: "production error",
      color,
      shape: {
        type: "segments",
        points: EDGES.flatMap(([a, b, c, d, e, f]): number[] => [
          ...place(a, b, c),
          ...place(d, e, f),
        ]),
      },
      flagged: true,
      anchor: null,
    },
  };
}
