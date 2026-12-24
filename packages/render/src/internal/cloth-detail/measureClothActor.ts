import type { IAutoMovieGarmentDetail } from "@automovie/interface";

/**
 * Bound one wearer's cloth from the world positions of the full cloth.
 *
 * No particle of a level lies farther than `drift` from its place on the full
 * cloth, so the grown bound holds both. A wearer without cloth gives null.
 */
export function measureClothActor(
  { actor, priority }: Pick<IAutoMovieGarmentDetail.IActor, "actor" | "priority">,
  garments: readonly (readonly number[])[],
  drift: number,
): IAutoMovieGarmentDetail.IActor | null {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const positions of garments)
    for (let i: number = 0; i < positions.length; ++i) {
      const axis: number = i % 3;
      const value: number = positions[i]!;
      if (value < low[axis]!) low[axis] = value;
      if (value > high[axis]!) high[axis] = value;
    }
  if (low[0] > high[0]) return null;
  const x: number = (high[0] - low[0]) / 2;
  const y: number = (high[1] - low[1]) / 2;
  const z: number = (high[2] - low[2]) / 2;
  return {
    actor,
    sphere: {
      center: {
        x: (low[0] + high[0]) / 2,
        y: (low[1] + high[1]) / 2,
        z: (low[2] + high[2]) / 2,
      },
      radius: Math.hypot(x, y, z) + drift,
    },
    cylinder: { radius: Math.hypot(x, z) + drift, halfHeight: y + drift },
    ...(priority === undefined ? {} : { priority }),
  };
}
