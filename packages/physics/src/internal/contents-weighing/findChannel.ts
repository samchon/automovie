import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Resolve names in declaration order, only if a room actually uses a channel. */
export function findChannel(
  rig: Pick<IAutoMovieResolvedRig, "coordinates">,
): (id: string) => number | undefined {
  let channels: Map<string, number> | undefined;
  return (id) => {
    if (!channels) {
      channels = new Map();
      for (const [index, { of, axis }] of rig.coordinates.entries())
        if (axis === null && !channels.has(of)) channels.set(of, index);
    }
    return channels.get(id);
  };
}
