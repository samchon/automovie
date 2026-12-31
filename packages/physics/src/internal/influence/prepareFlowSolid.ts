import type { IAutoMovieRigSolid } from "@automovie/interface";

import type { IFlowSolid } from "./IFlowSolid";
import type { ISolidShown } from "./ISolidShown";
import type { measureSolid } from "./measureSolid";
import { readPoint } from "./readPoint";
import { showSolid } from "./showSolid";

/**
 * Prepare one solid for a fluid: its volume, its extents and the area that it shows.
 *
 * A ground never moves and nothing streams around it, so it gives `null`.
 *
 * @param link Number of its link.
 * @param measured Its volume, measured with its middle.
 */
export function prepareFlowSolid(
  solid: IAutoMovieRigSolid,
  link: number,
  { volume, positions, indices, middle }: ReturnType<typeof measureSolid>,
): IFlowSolid | null {
  const own: ISolidShown | null = showSolid(
    solid,
    positions && { positions, ...(indices && { indices }) },
  );
  if (own === null) return null;
  const { frame, axes, half, shown } = own;
  const [cx, cy, cz] = middle ?? own.middle;
  const [x, y, z] = readPoint(frame, 0, { x: cx, y: cy, z: cz });
  return { link, centre: { x, y, z }, axes, half, shown, volume };
}
