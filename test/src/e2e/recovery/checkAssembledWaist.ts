import { AutoMovieCoreConstruction } from "@automovie/core";
import { AutoMovieGeometryMeshExtract } from "@automovie/geometry";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanBodyLane,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { checkRecoverySkin } from "./checkRecoverySkin";

/** Cut the assembled surface at the original front mark, with no gap bridging. */
export function checkAssembledWaist(
  lane: IAutoMovieHumanBodyLane.IDefinition,
  scale: number,
): void {
  if (!lane.root) assert.fail(JSON.stringify(lane.diagnostics));
  const assembly: IAutoMovieConstructionRealization.IRealization = AutoMovieCoreConstruction.realize(
    { name: "body", root: lane.root },
    { chord: lane.limits.gap / 1000, skin: true, sources: lane.sourceParts },
  );
  const { positions, indices } = assembly.mesh;
  // The body tree is in calibration metres. Convert to subject millimetres
  // before intersecting the section. With normal Y, its axes are Z and X.
  const [cut] = AutoMovieGeometryMeshExtract.outline(
    {
      positions: Float64Array.from(
        positions,
        (p: number): number => p * 1000 / scale,
      ),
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
    sourceFindings: lane.diagnostics.map(({ producer, contract }) => ({
      producer,
      contract,
    })),
    assemblyFindings: assembly.diagnostics.map(({ node, contract }) => ({
      node,
      contract,
    })),
  });
  // Match the original integer spans at each camera's pixel resolution.
  // The separate analytic source check still requires subpixel equality.
  assert.equal(Math.round(frontPx), 140);
  assert.equal(Math.round(sidePx), 50);
  assert.deepEqual(assembly.diagnostics, []);
  assert.deepEqual(lane.diagnostics, []);
  checkRecoverySkin(assembly.mesh);
}
