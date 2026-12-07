import { AutoMovieEngineCollision } from "@automovie/engine";
import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMoviePlacedContinuity,
} from "@automovie/interface";
import type { Matrix4, Object3D } from "three";

import type { IAutoMovieRenderObservePlacedSceneProps } from "../../scene/IAutoMovieRenderObservePlacedSceneProps";
import type { IAutoMovieRenderObservePlacedSceneResult } from "../../scene/IAutoMovieRenderObservePlacedSceneResult";
import type { IPlacedObligation } from "../collision-inspection/IPlacedObligation";
import { NATIVE_CHECK } from "../collision-inspection/NATIVE_CHECK";
import { inspectNativePlacement } from "../collision-inspection/inspectNativePlacement";
import { measurePlacedObligation } from "../collision-inspection/measurePlacedObligation";
import { CHECK_NAMES } from "./CHECK_NAMES";
import type { IPlacedCheckIdentity } from "./IPlacedCheckIdentity";
import { SOURCE_CHECKS } from "./SOURCE_CHECKS";
import { appendViolations } from "./appendViolations";
import { receivedCoverage } from "./receivedCoverage";
import { withReceivedContact } from "./withReceivedContact";

/**
 * Observe displayed native placement and the source checks selected for a
 * placed sample. It reads current world matrices and never seeks or chooses
 * intended contact ownership itself.
 *
 * @param props The original scene, delivery camera, placed clock and checks.
 * @returns Findings and coverage for this placed observation.
 */
export function observePlacedScene(
  props: IAutoMovieRenderObservePlacedSceneProps,
): IAutoMovieRenderObservePlacedSceneResult {
  /**
   * Audit the actual visible native placement and any independent source rules.
   * Default coverage reads active native transforms and the available physical
   * snapshot. Unavailable source intent is reported as optional coverage.
   *
   * Precondition: the host has settled every world matrix of the scene and the
   * camera, as `observePlacedInspection` does. The observer reads each
   * displayed `matrixWorld` as drawn and never recomposes it. Native findings
   * address a node by `autoMovieInspectionEntityPathOf`, which stays unique when
   * names repeat.
   */
  const { scene, camera, physicalFrame, checks, time } = props;
  const findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
  const coverage: IAutoMovieInspectionDiagnostics.ICoverage[] = [
    { check: NATIVE_CHECK, key: "scene", required: true, success: true },
  ];
  inspectNativePlacement(scene, camera, findings);
  if (physicalFrame !== undefined)
    for (const [body, segments] of Object.entries(physicalFrame.bodies))
      for (const [bone, segment] of Object.entries(segments)) {
        const result: IAutoMoviePlacedContinuity.IResult =
          AutoMovieEngineCollision.measurePlacedContinuity({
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
        if (result.success)
          appendViolations(
            findings,
            NATIVE_CHECK,
            "scene",
            [],
            result.violations,
            {},
          );
      }

  const matrices: Map<Object3D, Matrix4 | undefined> = new Map();
  const provided: Set<string> = new Set();
  for (const rule of checks ?? []) {
    const check: string = CHECK_NAMES[rule.input.kind];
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
    );
    if (!observed.success) {
      coverage.push({
        ...identity,
        success: false,
        type: observed.type,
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
  for (const check of SOURCE_CHECKS)
    if (!provided.has(check))
      coverage.push({
        check,
        key: "source",
        required: false,
        success: false,
        type: "unsupported",
        reason:
          "This placed occurrence supplies no authored observation or expectation for this check.",
      });
  return { findings, coverage };
}
