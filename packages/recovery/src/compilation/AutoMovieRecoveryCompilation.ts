import {
  AutoMovieEngineConvexSupportLoft,
  AutoMovieEngineGeometry,
} from "@automovie/engine";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieConvexSupportLoft,
  IAutoMovieCreateEllipticLoftAtlas,
  IAutoMovieEllipticLoft,
  IAutoMoviePhysicalYInterval,
  IAutoMovieRealizeConvexSupportLoft,
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
  IAutoMovieRecoveryImageRealization,
  IAutoMovieRecoveryResult,
  IAutoMovieRecoverySupportLoft,
  IAutoMovieRecoverySupportLoftBudget,
  IAutoMovieRecoverySupportRealization,
} from "@automovie/interface";

import { scaleRecoveryLoftIntervals } from "../internal/loft-compilation/scaleRecoveryLoftIntervals";

/** Compiles saved lateral loft recipes into AutoMovie models. */
export namespace AutoMovieRecoveryCompilation {
  /**
   * Compiles saved aligned-ellipse coefficients into a bicubic model and its
   * construction curves, in metres.
   *
   * Width, depth and height factors are independently in [0.25, 4]. Height
   * scales about the lowest saved station. The construction samples the same
   * atlas as the model, including its circular-cubic arc approximation.
   *
   * The budget requires positive tolerance in metres, a positive safe cell cap,
   * and a safe vertex cap of at least three. The atlas stores these controls
   * for later realization.
   *
   * A valid recipe returns partial coverage with unobserved caps and interior.
   * An invalid recipe or budget returns a refusal without model data.
   */
  export function compileImageLoft(
    recipe: IAutoMovieRecoveryImageLoft,
    budget: IAutoMovieRecoveryImageLoftBudget,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageRealization> {
    const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
      "image-elliptic-loft-v1";
    try {
      if (
        !recipe.objectId.trim() ||
        !recipe.frame.trim() ||
        !recipe.loft.spans.length ||
        ![
          recipe.dimensions.widthScale,
          recipe.dimensions.depthScale,
          recipe.dimensions.heightScale,
        ].every((value: number): boolean => value >= 0.25 && value <= 4)
      )
        throw new Error(
          "invalid-image-recipe: named object and frame, aligned-section spans and admissible independent dimensions required",
        );
      if (budget.tolerance <= 0 || budget.maxCells < 1 || budget.maxVertices < 3)
        throw new Error(
          "invalid-image-loft-budget: positive tolerance, a cell cap and at least three vertices required",
        );
      const intervals: IAutoMoviePhysicalYInterval[] = scaleRecoveryLoftIntervals(
        recipe.loft.spans,
        recipe.dimensions.heightScale,
      );
      const scaled: IAutoMovieEllipticLoft = {
        spans: recipe.loft.spans.map(
          (
            span: IAutoMovieEllipticLoft["spans"][number],
            index: number,
          ): IAutoMovieEllipticLoft["spans"][number] => ({
            interval: intervals[index]!,
            radiusX: scale4(span.radiusX, recipe.dimensions.widthScale),
            radiusZ: scale4(span.radiusZ, recipe.dimensions.depthScale),
            centreX: scale4(span.centreX, recipe.dimensions.widthScale),
            centreZ: scale4(span.centreZ, recipe.dimensions.depthScale),
          }),
        ),
      };
      const atlas: IAutoMovieCreateEllipticLoftAtlas.IResult =
        AutoMovieEngineGeometry.createEllipticLoftAtlas({
          loft: scaled,
          topologyDomain: `image-loft:${recipe.objectId}`,
          tolerance: budget.tolerance,
          maxCells: budget.maxCells,
          maxVertices: budget.maxVertices,
        });
      const geometry: IAutoMovieBicubicAtlasGeometry = atlas.geometry;
      function point(
        patch: number,
        u: number,
        v: number,
      ): [number, number, number] {
        const a: number[] = [
          (1 - u) ** 3,
          3 * u * (1 - u) ** 2,
          3 * u * u * (1 - u),
          u ** 3,
        ];
        const b: number[] = [
          (1 - v) ** 3,
          3 * v * (1 - v) ** 2,
          3 * v * v * (1 - v),
          v ** 3,
        ];
        const result: [number, number, number] = [0, 0, 0];
        for (let row: number = 0; row < 4; row++)
          for (let column: number = 0; column < 4; column++) {
            const control: IAutoMovieBicubicAtlasGeometry["controls"][number] =
              geometry.controls[
                geometry.patches[patch].controlIds[4 * row + column]
              ];
            const weight: number = a[column] * b[row];
            result[0] += weight * control.x;
            result[1] += weight * control.y;
            result[2] += weight * control.z;
          }
        return result;
      }
      const construction: ICompileRecoveryImageLoftConstructionItem[] = [];
      for (let span: number = 0; span < scaled.spans.length; span++)
        for (let row: number = span === 0 ? 0 : 1; row <= 2; row++) {
          const points: [number, number, number][] = [];
          for (let quarter: number = 0; quarter < 4; quarter++)
            for (let column: number = 0; column < 32; column++)
              points.push(point(4 * span + quarter, column / 32, row / 2));
          construction.push({
            id: `section.${span}.${row}`,
            closed: true,
            points,
          });
        }
      for (let meridian: number = 0; meridian < 8; meridian++) {
        const points: [number, number, number][] = [];
        for (let span: number = 0; span < scaled.spans.length; span++)
          for (let row: number = span === 0 ? 0 : 1; row <= 16; row++)
            points.push(
              point(
                4 * span + Math.floor(meridian / 2),
                (meridian % 2) / 2,
                row / 16,
              ),
            );
        construction.push({
          id: `meridian.${meridian}`,
          closed: false,
          points,
        });
      }
      return {
        operator,
        success: true,
        type: "partial",
        diagnostics: [
          "Open lateral surface inferred under an aligned-ellipse prior; end caps and interior remain unobserved",
        ],
        value: {
          model: {
            id: recipe.objectId,
            name: null,
            origin: "generated",
            skeleton: null,
            body: null,
            asset: null,
            materials: [],
            parts: [
              {
                id: "lateral-surface",
                name: null,
                material: null,
                attachedBone: null,
                transform: null,
                geometry,
              },
            ],
          },
          construction,
          arcDeviationBoundMeters: atlas.arcDeviationBound,
        },
      };
    } catch (failure: unknown) {
      return {
        operator,
        success: false,
        type: "refused",
        diagnostics: [
          failure instanceof Error ? failure.message : String(failure),
        ],
      };
    }
  }

  /**
   * Compiles saved support curves into a lateral mesh, normal fans and
   * construction curves in metres.
   *
   * Width, depth and height factors are independently in [0.25, 4]. Plane
   * equations are transformed and renormalized in the edited horizontal chart.
   * Height scales about the lowest saved station. The Engine controls bound
   * topology events, cells and vertices during emission.
   *
   * Valid emission returns partial physical coverage. The finite-view model
   * leaves unseen concavity, caps and interior unobserved. Invalid recipes or
   * generation refusal return diagnostics without model data.
   */
  export function compileSupportLoft(
    recipe: IAutoMovieRecoverySupportLoft,
    budget: IAutoMovieRecoverySupportLoftBudget,
  ): IAutoMovieRecoveryResult<IAutoMovieRecoverySupportRealization> {
    const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
      "image-support-loft-v1";
    try {
      if (
        !recipe.objectId.trim() ||
        !recipe.frame.trim() ||
        !recipe.loft.spans.length ||
        ![
          recipe.dimensions.widthScale,
          recipe.dimensions.depthScale,
          recipe.dimensions.heightScale,
        ].every((scale: number): boolean => scale >= 0.25 && scale <= 4) ||
        budget.maxPlanes < 3 ||
        recipe.loft.planes.length > budget.maxPlanes
      )
        throw new Error(
          "invalid-support-recipe: named object and frame, support spans, independent scales and a plane budget required",
        );
      for (const plane of recipe.loft.planes)
        if (Math.abs(Math.hypot(...plane.normal) - 1) > 64 * Number.EPSILON)
          throw new Error(
            "invalid-support-recipe: original plane normals must already be unit vectors",
          );
      const intervals: IAutoMoviePhysicalYInterval[] = scaleRecoveryLoftIntervals(
        recipe.loft.spans,
        recipe.dimensions.heightScale,
      );
      const lengths: number[] = recipe.loft.planes.map(
        (plane: IAutoMovieConvexSupportLoft["planes"][number]): number =>
          Math.hypot(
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
      const generated: IAutoMovieRealizeConvexSupportLoft.IResult =
        AutoMovieEngineConvexSupportLoft.realize({
          ...budget,
          loft,
          topologyDomain: `support-loft:${recipe.objectId}`,
        });
      return {
        operator,
        success: true,
        type: "partial",
        diagnostics: [
          "Finite-view convex support approximation; physical concavity, end caps and interior remain unobserved, and enclosure is not certified",
        ],
        value: {
          model: {
            id: recipe.objectId,
            name: null,
            origin: "generated",
            skeleton: null,
            body: null,
            asset: null,
            materials: [],
            parts: [
              {
                id: "lateral-surface",
                name: null,
                material: null,
                attachedBone: null,
                transform: null,
                geometry: { type: "mesh", mesh: generated.mesh },
              },
            ],
          },
          construction: generated.construction,
          generation: {
            events: generated.events,
            intervals: generated.intervals,
            vertices: generated.mesh.positions.length / 3,
            maximumBoundaryDefectMeters: generated.maximumBoundaryDefectMeters,
            faceChordBoundMeters: generated.faceChordBoundMeters,
            eventQualification: generated.eventQualification,
          },
        },
      };
    } catch (failure: unknown) {
      return {
        operator,
        success: false,
        type: "refused",
        diagnostics: [
          failure instanceof Error ? failure.message : String(failure),
        ],
      };
    }
  }
}

/*
 * Scale each coefficient of one four-coefficient span row.
 */
function scale4(
  row: Readonly<[number, number, number, number]>,
  factor: number,
): [number, number, number, number] {
  return [row[0] * factor, row[1] * factor, row[2] * factor, row[3] * factor];
}

interface ICompileRecoveryImageLoftConstructionItem {
  id: string;
  closed: boolean;
  points: [number, number, number][];
}
