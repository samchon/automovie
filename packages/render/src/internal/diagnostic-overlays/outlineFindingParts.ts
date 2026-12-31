import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { COLOR } from "./COLOR";
import { EDGES } from "./EDGES";
import type { IKeptInspectionMark } from "./IKeptInspectionMark";
import { POSSIBLE_COLOR } from "./POSSIBLE_COLOR";

/**
 * A box around each part a finding of the sample's second concerns, such as one
 * copy of a herd, in the colour of the finding's witness.
 *
 * A finding about a whole object gets no box, because its name tells it.
 */
export function outlineFindingParts(
  diagnostics: IAutoMovieInspectionDiagnostics,
): IKeptInspectionMark[] {
  return diagnostics.findings
    .filter(
      ({
        hold,
        witness: { time },
      }: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
        time === undefined ||
        time.filmTime === diagnostics.time.filmTime ||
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
