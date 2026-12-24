import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import {
  AutoMovieRecoveryHumanPhoto,
  type AutoMovieRecoveryPhoto,
} from "@automovie/recovery";
import assert from "node:assert/strict";

import { checkRecoverySkin } from "./checkRecoverySkin";

/**
 * Measure the delivered skin at every row that the photos were measured at, the
 * waist among them.
 *
 * The skin is cut at each marked row, with no gap bridging, and the cut is
 * projected into the photo again. It may miss the marked width by half a pixel,
 * the rounding of a mark.
 *
 * @param parameters The person made from the photos, with a measured stature.
 * @param views The photos with their marks.
 */
export function checkAssembledWaist(
  parameters: IAutoMovieHumanParameters,
  views: readonly AutoMovieRecoveryPhoto.IPhotoMarks[],
): void {
  const location = { file: "checkAssembledWaist.ts", line: 24, column: 3 };
  const input: IAutoMovieHumanConstructionInput = {
    type: "skin",
    id: "skin",
    human: { type: "human", id: "subject", parameters, location },
    detail: "coordinates",
    piecesChord: 0.001,
    location,
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const skin = compiler.model.product(input, { type: "skin" });
    if (!skin.success) assert.fail(JSON.stringify(skin.errors));
    const { model, bodyMesh, coordinates, constructionDiagnostics, pieceDiagnostics } =
      skin.value;
    assert.ok(coordinates);
    // The photographed eyes open 7.5 and 6 mm high, and the skin draws the left one twice.
    assert.deepEqual(
      constructionDiagnostics.map(({ node, contract }) => ({ node, contract })),
      [
        {
          node: "head.face.eyePair.palpebralFissureHeight",
          contract: "a skin that follows each side",
        },
      ],
    );
    assert.deepEqual(pieceDiagnostics, {});
    checkRecoverySkin(bodyMesh, model);

    // The owners of the surface tell the trunk from an arm beside it.
    const positions: number[] = [...bodyMesh.positions];
    const owners: string[] = [];
    const charts: number[] = [];
    for (let vertex: number = 0; vertex < positions.length / 3; ++vertex) {
      const { owner } = coordinates.coordinate(vertex);
      if (!owners.includes(owner)) owners.push(owner);
      charts.push(owners.indexOf(owner), 0, 0);
    }
    const compared = AutoMovieRecoveryHumanPhoto.compareSurface(
      views,
      {
        positions,
        indices: [...bodyMesh.indices!],
        coordinates: charts,
        owners,
      },
      parameters.body.anatomy.stature,
    );
    if (!compared.success) assert.fail(JSON.stringify(compared.errors));
    console.log(
      "Skin against the photos",
      compared.value.map(({ field, observed, projected }) => ({
        field,
        observed,
        projected,
      })),
    );
    assert.deepEqual(
      compared.value.map(({ view, field }): string => `${view} ${field}`).sort(AutoMovieGeometryText.compareCodeUnits),
      views.flatMap(({ marks }, view: number): string[] =>
        Object.keys(marks.spans).map((field: string): string => `${view} ${field}`)).sort(AutoMovieGeometryText.compareCodeUnits),
      "Every marked width crosses the skin once",
    );
    for (const { field, residual } of compared.value)
      assert.ok(Math.abs(residual) <= HALF_PIXEL, `${field} misses its mark by ${residual} px.`);
  } finally {
    compiler.close();
  }
}

/** Pixels that a mark on a whole pixel may lie beside the edge it marks. */
const HALF_PIXEL: number = 0.5;
