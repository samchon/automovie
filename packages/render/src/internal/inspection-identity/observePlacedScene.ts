import type {
  IAutoMovieCompilerInspection,
  IAutoMovieInspectionDiagnostics,
} from "@automovie/interface";

import type { IAutoMovieRenderObservePlacedSceneProps } from "../../scene/assembly/IAutoMovieRenderObservePlacedSceneProps";
import type { IAutoMovieRenderObservePlacedSceneResult } from "../../scene/assembly/IAutoMovieRenderObservePlacedSceneResult";
import type { IPlacedObligation } from "../collision-inspection/IPlacedObligation";
import { NATIVE_CHECK } from "../collision-inspection/NATIVE_CHECK";
import { inspectNativePlacement } from "../collision-inspection/inspectNativePlacement";
import { inspectPlacement } from "../collision-inspection/inspectPlacement";
import { measurePlacedObligation } from "../collision-inspection/measurePlacedObligation";
import { listDrawFaults } from "../draw-faults/listDrawFaults";
import type { IPlacedCheck } from "./IPlacedCheck";
import type { IPlacedCheckIdentity } from "./IPlacedCheckIdentity";
import { PLACED_CHECKS } from "./PLACED_CHECKS";
import { appendViolations } from "./appendViolations";

/**
 * Observe a placed sample's native placement and its selected source checks.
 *
 * The host settles every world matrix of the scene and the camera first, as
 * `observePlacedInspection` does. The observer reads each `matrixWorld` as
 * drawn, never recomposes it, and never seeks. Native coverage reads the active
 * transforms. A source check without an authored rule is reported as
 * optional unsupported coverage. Native findings address a node by
 * `autoMovieInspectionEntityPathOf`, which stays unique when names repeat. What
 * the scene draws otherwise than it was asked for is listed by
 * {@link listDrawFaults}.
 *
 * @param props The original scene, delivery camera, placed clock and checks.
 * @returns Findings and coverage for this placed observation.
 */
export function observePlacedScene(
  props: IAutoMovieRenderObservePlacedSceneProps,
): IAutoMovieRenderObservePlacedSceneResult {
  return inspectPlacement((inspection) => readPlacedScene(inspection, props));
}

function readPlacedScene(
  inspection: IAutoMovieCompilerInspection,
  props: IAutoMovieRenderObservePlacedSceneProps,
): IAutoMovieRenderObservePlacedSceneResult {
  const { scene, camera, checks, time } = props;
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [
    { check: NATIVE_CHECK, key: "scene", required: true, success: true },
  ];
  inspectNativePlacement(scene, camera, findings);
  const drawn: ReturnType<typeof listDrawFaults> = listDrawFaults(scene);
  findings.push(...drawn.findings);
  coverage.push(...drawn.coverage);
  const provided: Set<string> = new Set();
  for (const rule of checks ?? []) {
    const check: string =
      (rule.input.kind === "track" ? rule.input.check : undefined) ??
      PLACED_CHECKS[rule.input.kind].name;
    provided.add(check);
    const identity: IPlacedCheckIdentity = {
      check,
      key: rule.key,
      required: rule.required,
      ...(rule.paths === undefined ? {} : { paths: rule.paths }),
    };
    const observed: IPlacedObligation = measurePlacedObligation(
      rule.input,
      inspection,
    );
    if (!observed.success) {
      coverage.push({
        ...identity,
        success: false,
        type: observed.type,
        code: observed.code,
        reason: observed.reason,
      });
      continue;
    }
    coverage.push({ ...identity, success: true });
    if (observed.violations.length === 0) continue;
    const located: IAutoMovieInspectionDiagnostics.IWitness =
      time !== undefined &&
      observed.witness.time?.filmTime === time.filmTime
        ? { ...observed.witness, time }
        : observed.witness;
    appendViolations(
      findings,
      check,
      rule.key,
      rule.paths ?? [],
      observed.violations,
      located,
    );
  }
  const expected: Set<string> = new Set(
    Object.values(PLACED_CHECKS).flatMap((row: IPlacedCheck): string[] =>
      row.expected ? [row.name] : [],
    ),
  );
  for (const check of expected)
    if (!provided.has(check))
      coverage.push({
        check,
        key: "source",
        required: false,
        success: false,
        type: "unsupported",
        code: "no-authored-expectation",
        reason:
          "This placed occurrence supplies no authored observation or expectation for this check.",
      });
  return { findings, coverage };
}
