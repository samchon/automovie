import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";
import {
  AutoMovieViewerInspector,
  type IAutoMovieViewerInspectorState,
} from "@automovie/viewer";
import { TestValidator } from "@nestia/e2e";

import { locateInspectorFinding } from "../../../../../packages/viewer/src/internal/inspection/locateInspectorFinding";

/**
 * A finding moves the inspector from a playing range to its witness second.
 * Two reported segments name one drawn cord, and an undrawn path is omitted.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the owner-path resolution cases, including derived paths and absent targets.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the locator with explicit drawn roots and a diagnostic whose paths include derived and repeated owners.
 * @evidence contracts/development/testing.md#independent-expectations The supplied exact drawable roots establish which descendant or slot paths can be labeled. Repeated references to the same owner yield one label.
 */
export function test_viewer_inspector_locate_inspector_finding(): void {
  const observation: IAutoMovieInspectionDiagnostics.IObservation = {
    time: { filmTime: 2.25, outputFrame: 54 },
    finding: {
      check: "collision",
      key: "k",
      code: "penetration",
      paths: ["rope/segment/1", "rope/segment/4", '["scene-mesh",2.25,3]'],
      category: "error",
      confidence: "confirmed",
      message: "Overlap.",
      witness: {},
    },
  };

  const playing: IAutoMovieViewerInspectorState =
    AutoMovieViewerInspector.createState("?from=0&to=4&rate=24&label=stage");
  const located: IAutoMovieViewerInspectorState =
    AutoMovieViewerInspector.reduceState(
      playing,
      locateInspectorFinding({
        observation,
        paths: ["stage", "rope"],
      }),
    );
  TestValidator.equals(
    "the located request names one second and the located label",
    [located.error, located.request.sampling, located.request.inspection.label],
    [null, { kind: "at", seconds: [2.25] }, ["rope"]],
  );
}
