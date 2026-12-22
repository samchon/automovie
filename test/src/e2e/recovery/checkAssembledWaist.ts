import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import type {
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { checkRecoverySkin } from "./checkRecoverySkin";

/** Cut the delivered skin at the original front mark, with no gap bridging. */
export function checkAssembledWaist(
  parameters: IAutoMovieHumanParameters,
): void {
  const location = { file: "checkAssembledWaist.ts", line: 16, column: 3 };
  const human: IAutoMovieHumanInput = {
    type: "human",
    id: "subject",
    parameters,
    location,
  };
  const input: IAutoMovieHumanConstructionInput = {
    type: "skin",
    id: "skin",
    human,
    detail: "coordinates",
    piecesChord: 0.001,
    location,
  };
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const skin = compiler.model.product(input, { type: "skin" });
    if (!skin.success) assert.fail(JSON.stringify(skin.errors));
    const { bodyMesh, coordinates, constructionDiagnostics, pieceDiagnostics } =
      skin.value;
    assert.ok(coordinates);
    const positions: number[] = [...bodyMesh.positions];
    const indices: number[] = [...bodyMesh.indices!];
    // The skin is in subject metres. Intersect the section in millimetres.
    // With normal Y, its axes are Z and X.
    const [cut] = AutoMovieGeometryMeshExtract.outline(
      {
        positions: Float64Array.from(positions, (p: number): number => p * 1000),
        indices,
      },
      {
        origin: [0, 0, 0],
        axes: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
      },
      [1000],
      1,
      0,
      0,
    );
    assert.ok(cut);
    assert.deepEqual(cut.flags, []);
    // Other outer loops can belong to the forearms. At this station the
    // trunk is the enclosing loop of greatest area and straddles the midline.
    const torso = cut.outer[0];
    assert.ok(torso?.closed);
    const left: number[] = torso.points.map(([z]) => z);
    const forward: number[] = torso.points.map(([, x]) => x);
    assert.ok(Math.min(...left) < 0 && Math.max(...left) > 0);
    const frontPx: number = (Math.max(...left) - Math.min(...left)) / 2;
    const sidePx: number = (Math.max(...forward) - Math.min(...forward)) / 4;
    console.log("Assembled waist", {
      vertices: positions.length / 3,
      frontPx,
      sidePx,
    });
    // Match the original integer spans at each camera's pixel resolution.
    assert.equal(Math.round(frontPx), 140);
    assert.equal(Math.round(sidePx), 50);
    assert.deepEqual(constructionDiagnostics, []);
    assert.deepEqual(pieceDiagnostics, []);
    const owners: string[] = [];
    const charts: number[] = [];
    for (let vertex = 0; vertex < positions.length / 3; ++vertex) {
      const { owner } = coordinates.coordinate(vertex);
      if (!owners.includes(owner)) owners.push(owner);
      charts.push(owners.indexOf(owner), 0, 0);
    }
    checkRecoverySkin({ positions, indices, coordinates: charts, owners });
  } finally {
    compiler.close();
  }
}
