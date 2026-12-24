import type {
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlowSolid } from "./IFlowSolid";
import type { IPull } from "./IPull";
import { integrateFaceDistance } from "./integrateFaceDistance";
import { prepareFlowSolid } from "./prepareFlowSolid";

/**
 * Prepare how the solids of a link are pulled to a place, outside of them and inside.
 *
 * The mass is spread evenly over their volume, where one that overlaps another counts in full. The volume
 * is moved so that its middle is the stated centre of mass. A ball is pulled as a point, and inside of
 * it by what lies nearer to the place. Any other volume is turned into an integral over its faces, by
 * the theorem of Gauss, and that integral has a closed form.
 *
 * @param centre Centre of mass in the axes of the link, metres.
 */
export function preparePull(
  solids: readonly IAutoMovieRigSolid[],
  centre: IAutoMovieVector3,
): IPull {
  const parts: readonly IFlowSolid[] = solids.flatMap((solid) => {
    const part: IFlowSolid | null = prepareFlowSolid(solid, 0);
    return part && part.volume > 0 ? [part] : [];
  });
  const volume: number = parts.reduce((sum, part) => sum + part.volume, 0);
  const own: readonly [number, number, number] = [centre.x, centre.y, centre.z];
  const middle: readonly number[] = [0, 1, 2].map((axis) => (volume === 0
    ? own[axis]
    : parts.reduce((sum, part) => sum + part.volume * part.centre[axis], 0) / volume));
  const reach: number = Math.max(
    0,
    ...parts.map((part) => part.reach + Math.sqrt(part.middle.reduce((
      sum,
      one,
      axis,
    ) => sum + (one - middle[axis]) ** 2, 0))),
  );
  return {
    solid: volume > 0,
    read: (x, y, z) => {
      const way: readonly [number, number, number] = [own[0] - x, own[1] - y, own[2] - z];
      const far: number = Math.sqrt(way[0] * way[0] + way[1] * way[1] + way[2] * way[2]);
      if (volume === 0 || far > FAR * reach) {
        // The centre itself has no direction and gives nothing.
        const share: number = far === 0 ? 0 : 1 / (far * far * far);
        return { mean: [share * way[0], share * way[1], share * way[2]], whole: true };
      }
      const place: readonly [number, number, number] = [middle[0] - way[0], middle[1] - way[1], middle[2] - way[2]];
      const sum: [number, number, number] = [0, 0, 0];
      for (const { mesh, centre: at, reach: radius, volume: size } of parts) {
        if (!mesh) {
          const [dx, dy, dz]: readonly number[] = [at[0] - place[0], at[1] - place[1], at[2] - place[2]];
          const away: number = Math.max(radius, Math.sqrt(dx * dx + dy * dy + dz * dz));
          const share: number = size / (away * away * away);
          sum[0] += share * dx;
          sum[1] += share * dy;
          sum[2] += share * dz;
          continue;
        }
        for (let corner: number = 0; corner < mesh.length; corner += 9) {
          const [nx, ny, nz] = integrateFaceDistance(mesh, corner, place[0], place[1], place[2]);
          sum[0] -= nx;
          sum[1] -= ny;
          sum[2] -= nz;
        }
      }
      return { mean: [sum[0] / volume, sum[1] / volume, sum[2] / volume], whole: false };
    },
  };
}

/**
 * Lengths of a link from which on it is pulled as a point. The shape then changes the pull by the square
 * of its inverse, which is less than a ten thousandth, and its faces need not be read.
 */
const FAR: number = 128;
