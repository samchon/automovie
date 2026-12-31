import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IFlowSolid } from "./IFlowSolid";

/** List the middles of the eight parts by which a solid lies in a fluid, in the axes of its link and the order of the law. */
export function listFlowParts({ centre, axes, half }: IFlowSolid): readonly IAutoMovieVector3[] {
  return Array.from({ length: 8 }, (_, corner) =>
    axes.reduce<IAutoMovieVector3>(({ x, y, z }, axis, k) => {
      const step: number = ((corner >> k) & 1 ? 1 : -1) * (half[k]! / 2);
      return { x: x + step * axis.x, y: y + step * axis.y, z: z + step * axis.z };
    }, centre),
  );
}
