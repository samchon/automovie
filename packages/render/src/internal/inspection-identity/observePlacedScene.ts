import type {
  IAutoMovieCompilerInspection,
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePlacedContinuity,
} from "@automovie/interface";
import type { Matrix4, Object3D } from "three";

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
import { receivedCoverage } from "./receivedCoverage";
import { withReceivedContact } from "./withReceivedContact";

/**
 * Observe a placed sample's native placement and its selected source checks.
 *
 * The host settles every world matrix of the scene and the camera first, as
 * `observePlacedInspection` does. The observer reads each `matrixWorld` as
 * drawn, never recomposes it, and never seeks or chooses intended contact
 * ownership. Native coverage reads the active transforms and, when given, the
 * physical snapshot. A source check without an authored rule is reported as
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
  const { scene, camera, physicalFrame, checks, time } = props;
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [
    { check: NATIVE_CHECK, key: "scene", required: true, success: true },
  ];
  inspectNativePlacement(scene, camera, findings);
  const drawn: ReturnType<typeof listDrawFaults> = listDrawFaults(scene);
  findings.push(...drawn.findings);
  coverage.push(...drawn.coverage);
  if (physicalFrame !== undefined)
    for (const [body, segments] of Object.entries(physicalFrame.bodies))
      for (const [bone, segment] of Object.entries(segments)) {
        const result: IAutoMoviePlacedContinuity.IResult =
          inspection.continuity({
            kind: "transform",
            path: `physical.bodies[${JSON.stringify(body)}][${JSON.stringify(bone)}]`,
            observation: {
              kind: "present",
              transform: {
                translation: segment.position,
                rotation: segment.rotation,
                scale: { x: 1, y: 1, z: 1 },
              },
            },
          });
        if (result.success && result.value.type === "checked")
          appendViolations(
            findings,
            NATIVE_CHECK,
            "scene",
            [],
            result.value.violations,
            {},
          );
      }

  const matrices: Map<Object3D, Matrix4 | undefined> = new Map();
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
    const evidence: IAutoMovieInspectionDiagnostics.ICoverage | undefined = receivedCoverage(
      rule,
      check,
      time,
    );
    if (evidence !== undefined) coverage.push(evidence);
    const observed: IPlacedObligation = measurePlacedObligation(
      scene,
      matrices,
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
      withReceivedContact(located, rule, time),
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
