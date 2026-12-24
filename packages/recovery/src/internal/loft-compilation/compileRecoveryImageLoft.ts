import { AutoMovieGeometryBicubicAtlasOperations } from "@automovie/geometry";
import type {
  IAutoMovieBicubicAtlasGeometry,
  IAutoMovieCreateEllipticLoftAtlas,
  IAutoMovieEllipticLoft,
  IAutoMoviePhysicalYInterval,
  IAutoMovieRecoveryError,
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
  IAutoMovieRecoveryImageRealization,
  IAutoMovieRecoveryResult,
} from "@automovie/interface";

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
        const bv: number = row === 0
          ? b0
          : row === 1
            ? b1
            : row === 2
              ? b2
              : b3;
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
        model: recoveredModel(named.objectId, "compileRecoveryImageLoft.ts", [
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
