import {
  AutoMovieGeometryBernsteinAlgebra64,
  AutoMovieGeometryBernsteinGrid64,
  AutoMovieGeometryBicubicAtlasOperations,
} from "@automovie/geometry";
import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCreateEllipticLoftAtlas,
  IAutoMovieEllipticLoft,
  IAutoMoviePhysicalYInterval,
} from "@automovie/interface";
import type {
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
  IAutoMovieRecoveryImageRealization,
  IAutoMovieRecoveryResult,
} from "../contracts";

import { recoveredModel } from "../artifact-reconstruction/recoveredModel";
import type { IRecoveryCaptureName } from "../operation-results/IRecoveryCaptureName";
import { completeRecovery } from "../operation-results/completeRecovery";
import { interruptedRecovery } from "../operation-results/interruptedRecovery";
import { nameRecoveryCapture } from "../operation-results/nameRecoveryCapture";
import { recoveryGeometryFinding } from "../operation-results/recoveryGeometryFinding";
import { refuseRecoveryAdmission } from "../operation-results/refuseRecoveryAdmission";
import { terminateRecovery } from "../operation-results/terminateRecovery";
import { settleRecoverySettings } from "../operation-settings/settleRecoverySettings";
import { scaleRecoveryLoftIntervals } from "./scaleRecoveryLoftIntervals";

/**
 * Compiles saved aligned-ellipse coefficients into a bicubic model and its
 * construction curves, in metres. A blank name gets a stand-in and is named, and
 * so is a tolerance or cap without a meaning.
 */
export function compileRecoveryImageLoft(
  recipe: IAutoMovieRecoveryImageLoft,
  given: IAutoMovieRecoveryImageLoftBudget,
): IAutoMovieRecoveryResult<IAutoMovieRecoveryImageRealization> {
  const operator: IAutoMovieRecoveryResult<unknown>["operator"] =
    "image-elliptic-loft-v1";
  try {
    const { widthScale, depthScale, heightScale } = recipe.dimensions;
    if (
      !recipe.loft.spans.length ||
      ![widthScale, depthScale, heightScale].every(
        (scale: number): boolean => scale > 0 && scale < Infinity,
      )
    )
      return interruptedRecovery(operator, refuseRecoveryAdmission("$input.recipe",
        { spans: recipe.loft.spans.length, dimensions: recipe.dimensions },
        "Support spans and a positive finite scale of each independent dimension.",
        "invalid-image-recipe: aligned-section spans and admissible independent dimensions required",
        "Supply a registered image recipe with admissible metric scales."));
    const findings: IAutoMovieRecoveryError.IAdmission[] = [];
    const budget: IAutoMovieRecoveryImageLoftBudget = settleRecoverySettings(
      given,
      "$input.budget",
      ["tolerance", "maxCells", "maxVertices"],
      findings,
    );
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
        topologyDomain: `image-loft:${named.objectId}`,
        tolerance: budget.tolerance,
        maxCells: budget.maxCells,
        maxVertices: budget.maxVertices,
      });
    if (!realization.success)
      return interruptedRecovery(operator, { ...realization, value: null,
        errors: [...findings, ...realization.errors.map(recoveryGeometryFinding)],
        warnings: realization.warnings?.map(recoveryGeometryFinding) ?? [] });
    const atlas: IAutoMovieCreateEllipticLoftAtlas.IResult = realization.value;
    const geometry: IAutoMovieBicubicAtlasGeometry = atlas.geometry;
    const controls = geometry.controls;
    const patches = geometry.patches;
    /** The curve of a patch at one height, shared by the section and the meridians that cross it. */
    const levels: Map<number, AutoMovieBernsteinPolynomial64> = new Map();
    /** Point of a span at a number of quarter turns from +X. */
    function around(
      span: number,
      quarters: number,
      v: number,
    ): [number, number, number] {
      const arc: number = (quarters * atlas.arcs) / 4;
      const whole: number = Math.floor(arc);
      return point(atlas.arcs * span + whole, arc - whole, v);
    }
    function point(
      patch: number,
      u: number,
      v: number,
    ): [number, number, number] {
      // Every construction point lies on a sixteenth of its patch, so the key is an exact integer.
      const key: number = 17 * patch + 16 * v;
      let level: AutoMovieBernsteinPolynomial64 | undefined = levels.get(key);
      if (level === undefined) {
        const ids: readonly number[] = patches[patch]!.controlIds;
        const rows: AutoMovieVector3Tuple[][] = [0, 4, 8, 12].map(
          (row: number): AutoMovieVector3Tuple[] =>
            ids.slice(row, row + 4).map((id: number): AutoMovieVector3Tuple => {
              const { x, y, z } = controls[id]!;
              return [x, y, z];
            }),
        );
        level = AutoMovieGeometryBernsteinGrid64.gridValue(rows, v);
        levels.set(key, level);
      }
      return AutoMovieGeometryBernsteinAlgebra64.value(level, u);
    }
    const construction: ICompileRecoveryImageLoftConstructionItem[] = [];
    for (let span: number = 0; span < scaled.spans.length; span++)
      for (let row: number = span === 0 ? 0 : 1; row <= 2; row++) {
        const points: [number, number, number][] = [];
        for (let column: number = 0; column < 128; column++)
          points.push(around(span, column / 32, row / 2));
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
          points.push(around(span, meridian / 2, row / 16));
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
        model: recoveredModel(named.objectId, [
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
      findings,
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
