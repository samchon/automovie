import { AutoMovieGeometryBicubicAtlasOperations } from "@automovie/geometry";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCreateEllipticLoftAtlas,
  IAutoMovieEllipticLoft,
  IAutoMoviePhysicalYInterval,
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
  IAutoMovieRecoveryImageRealization,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

import { recoveredModel } from "../artifact-reconstruction/recoveredModel";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { recoveryGeometryFinding } from "../operation-results/recoveryGeometryFinding";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { scaleRecoveryLoftIntervals } from "./scaleRecoveryLoftIntervals";

/**
 * Compiles saved aligned-ellipse coefficients into a bicubic model and its
 * construction curves, in metres.
 */
export function compileRecoveryImageLoft(
  recipe: IAutoMovieRecoveryImageLoft,
  budget: IAutoMovieRecoveryImageLoftBudget,
): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageRealization> {
  const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
    "image-elliptic-loft-v1";
  try {
    const { widthScale, depthScale, heightScale } = recipe.dimensions;
    if (
      !recipe.objectId.trim() ||
      !recipe.frame.trim() ||
      !recipe.loft.spans.length ||
      widthScale < 0.25 ||
      widthScale > 4 ||
      depthScale < 0.25 ||
      depthScale > 4 ||
      heightScale < 0.25 ||
      heightScale > 4
    )
      return interruptedRecovery(operator, refuseRecoveryAdmission("$input.recipe",
        { object: recipe.objectId, frame: recipe.frame, spans: recipe.loft.spans.length, dimensions: recipe.dimensions },
        "Named object and frame, support spans and each independent dimension scale in [0.25, 4].",
        "invalid-image-recipe: named object and frame, aligned-section spans and admissible independent dimensions required",
        "Supply a registered image recipe with admissible metric scales."));
    if (budget.tolerance <= 0 || budget.maxCells < 1 || budget.maxVertices < 3)
      return interruptedRecovery(operator, refuseRecoveryAdmission("$input.budget", budget,
        "A positive tolerance, at least one cell and at least three vertices.",
        "invalid-image-loft-budget: positive tolerance, a cell cap and at least three vertices required",
        "Declare enough generation capacity and a positive tolerance."));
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
    const realization: ReturnType<typeof AutoMovieGeometryBicubicAtlasOperations.createEllipticLoftAtlas> =
      AutoMovieGeometryBicubicAtlasOperations.createEllipticLoftAtlas({
        loft: scaled,
        topologyDomain: `image-loft:${recipe.objectId}`,
        tolerance: budget.tolerance,
        maxCells: budget.maxCells,
        maxVertices: budget.maxVertices,
      });
    if (!realization.success)
      return interruptedRecovery(operator, { ...realization, value: null,
        errors: realization.errors.map(recoveryGeometryFinding),
        warnings: realization.warnings?.map(recoveryGeometryFinding) ?? [] });
    const atlas: IAutoMovieCreateEllipticLoftAtlas.IResult = realization.value;
    const geometry: IAutoMovieBicubicAtlasGeometry = atlas.geometry;
    const controls = geometry.controls;
    const patches = geometry.patches;
    function point(
      patch: number,
      u: number,
      v: number,
    ): [number, number, number] {
      const omU: number = 1 - u;
      const a0: number = omU * omU * omU;
      const a1: number = 3 * u * omU * omU;
      const a2: number = 3 * u * u * omU;
      const a3: number = u * u * u;
      const omV: number = 1 - v;
      const b0: number = omV * omV * omV;
      const b1: number = 3 * v * omV * omV;
      const b2: number = 3 * v * v * omV;
      const b3: number = v * v * v;
      const ids: readonly number[] = patches[patch]!.controlIds;
      let rx: number = 0;
      let ry: number = 0;
      let rz: number = 0;
      for (let row: number = 0; row < 4; row++) {
        const bv: number = row === 0 ? b0 : row === 1 ? b1 : row === 2 ? b2 : b3;
        const rowOff: number = 4 * row;
        const c0 = controls[ids[rowOff]!]!;
        const w0: number = a0 * bv;
        rx += w0 * c0.x;
        ry += w0 * c0.y;
        rz += w0 * c0.z;
        const c1 = controls[ids[rowOff + 1]!]!;
        const w1: number = a1 * bv;
        rx += w1 * c1.x;
        ry += w1 * c1.y;
        rz += w1 * c1.z;
        const c2 = controls[ids[rowOff + 2]!]!;
        const w2: number = a2 * bv;
        rx += w2 * c2.x;
        ry += w2 * c2.y;
        rz += w2 * c2.z;
        const c3 = controls[ids[rowOff + 3]!]!;
        const w3: number = a3 * bv;
        rx += w3 * c3.x;
        ry += w3 * c3.y;
        rz += w3 * c3.z;
      }
      return [rx, ry, rz];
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
    const completed: IAutoMovieRecoveryResult<IAutoMovieRecoveryImageRealization> = completeRecovery(
      operator,
      "partial",
      {
        model: recoveredModel(recipe.objectId, "compileRecoveryImageLoft.ts", [
          {
            id: "lateral-surface",
            name: null,
            material: null,
            attachedBone: null,
            transform: null,
            geometry,
          },
        ]),
        construction,
        arcDeviationBoundMeters: atlas.arcDeviationBound,
      },
      [
        "Open lateral surface inferred under an aligned-ellipse prior; end caps and interior remain unobserved",
      ],
    );
    return {
      ...completed,
      warnings: [
        ...(completed.warnings ?? []),
        ...(realization.warnings?.map(recoveryGeometryFinding) ?? []),
      ],
    };
  } catch (failure: unknown) {
    return terminateRecovery(operator, "refused", [
      failure instanceof Error ? failure.message : String(failure),
    ]);
  }
}

/**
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
