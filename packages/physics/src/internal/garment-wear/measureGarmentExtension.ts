import type {
  IAutoMovieGarmentTopology,
} from "@automovie/interface";

import type { prepareGarmentPanels } from "./prepareGarmentPanels";
import { visitGarmentStrain } from "./visitGarmentStrain";

/**
 * Largest extension per flat metre in any direction, or infinity for a collapsed
 * face.
 *
 * The face's stretches along its warp and weft, the columns of F in the yarn
 * basis of Müller et al., Strain Based Dynamics (2014), tell along which yarn
 * it gives.
 *
 * @returns The extension, the draw vertices and place of the stretched face
 *   in the flat cloth, and its extensions along the grain and across it.
 */
export function measureGarmentExtension(
  topology: IAutoMovieGarmentTopology,
  panels: ReturnType<typeof prepareGarmentPanels>,
  pose: ArrayLike<number>,
): { extension: number; corners: readonly number[]; place: string; yarns: string } {
  let extension: number = 0;
  let widest: number = 0;
  let along: number = 0;
  let across: number = 0;
  const resolved: boolean = visitGarmentStrain(
    topology,
    panels,
    pose,
    (face, ratio, _area, _shear, warp, weft) => {
      if (ratio - 1 <= extension) return;
      extension = ratio - 1;
      widest = face;
      along = warp - 1;
      across = weft - 1;
    },
  );
  if (!resolved)
    return { extension: Infinity, corners: [], place: "a collapsed face", yarns: "" };
  const corners: number[] = topology.indices.slice(3 * widest, 3 * widest + 3);
  const [x, y] = (["x", "y"] as const).map((axis) =>
    (corners.reduce((sum, v) => sum + topology.flat[v]![axis], 0) / 3).toFixed(
      3,
    ),
  );
  return {
    extension,
    corners,
    place: `"${topology.panels[corners[0]!]}" at (${x}, ${y})`,
    yarns: `, ${along} along its grain and ${across} across it`,
  };
}
