import {
  AutoMovieGeometryConvexSupportLoft,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieConvexSupportLoft,
  IAutoMoviePhysicalYInterval,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySupportLoft,
  IAutoMovieRecoverySupportLoftBudget,
  IAutoMovieRecoverySupportRealization,
} from "../contracts";

import { recoveredModel } from "../artifact-reconstruction/recoveredModel";
import { recoveryNorm } from "../least-squares/recoveryNorm";
import type { IRecoveryCaptureName } from "../operation-results/IRecoveryCaptureName";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { nameRecoveryCapture } from "../operation-results/nameRecoveryCapture";
import { recoveryGeometryFinding } from "../operation-results/recoveryGeometryFinding";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { scaleRecoveryLoftIntervals } from "./scaleRecoveryLoftIntervals";

/**
 * Compiles saved support curves into a lateral mesh, normal fans and
 * construction curves in metres. An offset belongs to its plane's normal, so a
 * normal of another length keeps its plane. A blank name gets a stand-in and is
 * named, and so is a tolerance or cap without a meaning.
 */
export function compileRecoverySupportLoft(
  recipe: IAutoMovieRecoverySupportLoft,
  given: IAutoMovieRecoverySupportLoftBudget,
): IAutoMovieRecoveryResult<IAutoMovieRecoverySupportRealization> {
  const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
    "image-support-loft-v1";
  try {
    const findings: IAutoMovieRecoveryError.IAdmission[] = [];
    const budget: IAutoMovieRecoverySupportLoftBudget = settleRecoverySettings(
      given,
      "$input.budget",
      [
        "tolerance",
        "minimumDirectionSine",
        "maxPlanes",
        "maxEvents",
        "maxCells",
        "maxVertices",
      ],
      findings,
    );
    if (
      !recipe.loft.spans.length ||
      ![
        recipe.dimensions.widthScale,
        recipe.dimensions.depthScale,
        recipe.dimensions.heightScale,
      ].every((scale: number): boolean => scale > 0 && scale < Infinity) ||
      recipe.loft.planes.length > budget.maxPlanes
    )
      throw new Error(
        "invalid-support-recipe: support spans, independent scales and a plane budget required",
      );
    if (
      recipe.loft.planes.some(({ normal }): boolean => recoveryNorm(normal) === 0)
    )
      throw new Error("invalid-support-recipe: a plane without a normal has no direction");
    const named: IRecoveryCaptureName = nameRecoveryCapture(
      recipe.objectId,
      recipe.frame,
      "$input.recipe",
    );
    findings.push(...named.findings);
    const intervals: IAutoMoviePhysicalYInterval[] = scaleRecoveryLoftIntervals(
      recipe.loft.spans,
      recipe.dimensions.heightScale,
    );
    const lengths: number[] = recipe.loft.planes.map(
      (plane: IAutoMovieConvexSupportLoft["planes"][number]): number =>
        AutoMovieGeometryMath.hypot(
          plane.normal[0] / recipe.dimensions.widthScale,
          plane.normal[1] / recipe.dimensions.depthScale,
        ),
    );
    const loft: IAutoMovieConvexSupportLoft = {
      planes: recipe.loft.planes.map(
        (
          plane: IAutoMovieConvexSupportLoft["planes"][number],
          i: number,
        ): IAutoMovieConvexSupportLoft["planes"][number] => ({
          id: plane.id,
          normal: [
            plane.normal[0] / recipe.dimensions.widthScale / lengths[i],
            plane.normal[1] / recipe.dimensions.depthScale / lengths[i],
          ],
        }),
      ),
      spans: recipe.loft.spans.map(
        (
          span: IAutoMovieConvexSupportLoft["spans"][number],
          index: number,
        ): IAutoMovieConvexSupportLoft["spans"][number] => ({
          interval: intervals[index]!,
          offsets: span.offsets.map(
            (q: number[], i: number): [number, number, number, number] => [
              q[0]! / lengths[i]!,
              q[1]! / lengths[i]!,
              q[2]! / lengths[i]!,
              q[3]! / lengths[i]!,
            ],
          ),
        }),
      ),
    };
    const realized: ReturnType<typeof AutoMovieGeometryConvexSupportLoft.realize> =
      AutoMovieGeometryConvexSupportLoft.realize({
        ...budget,
        loft,
        topologyDomain: `support-loft:${named.objectId}`,
      });
    const warnings: IAutoMovieRecoveryError[] = realized.warnings?.map(recoveryGeometryFinding) ??
      [];
    if (!realized.success && realized.value === null)
      return interruptedRecovery(operator, {
        ...realized, value: null, errors: [...findings, ...realized.errors.map(recoveryGeometryFinding)], warnings,
      });
    const generated: NonNullable<(typeof realized)["value"]> = realized.value!;
    const value: IAutoMovieRecoverySupportRealization = {
      model: recoveredModel(named.objectId, [
        {
          id: "lateral-surface",
          name: null,
          material: null,
          attachedBone: null,
          transform: null,
          geometry: { type: "mesh", mesh: generated.mesh },
        },
      ]),
      construction: generated.construction,
      generation: {
        events: generated.events,
        intervals: generated.intervals,
        vertices: generated.mesh.positions.length / 3,
        maximumBoundaryDefectMeters: generated.maximumBoundaryDefectMeters,
        faceChordBoundMeters: generated.faceChordBoundMeters,
      },
    };
    if (!realized.success)
      return interruptedRecovery(operator, {
        ...realized, value, errors: [...findings, ...realized.errors.map(recoveryGeometryFinding)], warnings,
      });
    const completed: IAutoMovieRecoveryResult<IAutoMovieRecoverySupportRealization> = completeRecovery(
      operator,
      "partial",
      value,
      [
        "Finite-view convex support approximation; physical concavity, end caps and interior remain unobserved, and enclosure is not certified",
      ],
      findings,
    );
    return {
      ...completed,
      warnings: [...(completed.warnings ?? []), ...warnings],
    };
  } catch (failure: unknown) {
    return terminateRecovery(operator, "refused", [
      failure instanceof Error ? failure.message : String(failure),
    ]);
  }
}
