import type {
  IAutoMovieModelProducts,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import { linkRig } from "./linkRig";

/** State the links that carry a person's rigid parts, where they stand in the T-pose. */
export function figureRig(
  joints: IAutoMovieModelProducts.IHumanoid["joints"],
): IAutoMovieSkinRig {
  const carriers: ReadonlyMap<string, string> = new Map(
    joints.map(({ bone, carrier }) => [bone, carrier]),
  );
  // Several joints of the body may ride one link, which turns about the first of them.
  const places: Map<string, readonly [number, number, number]> = new Map();
  const rows: linkRig.IRow[] = [];
  for (const { parent, carrier, position } of joints) {
    if (places.has(carrier)) continue;
    const holder: string | null = parent === null ? null : carriers.get(parent)!;
    const from: readonly [number, number, number] = holder === null ? [0, 0, 0] : places.get(holder)!;
    places.set(carrier, position);
    rows.push({
      id: carrier,
      parent: holder,
      position: { x: position[0] - from[0], y: position[1] - from[1], z: position[2] - from[2] },
    });
  }
  return linkRig(rows);
}
