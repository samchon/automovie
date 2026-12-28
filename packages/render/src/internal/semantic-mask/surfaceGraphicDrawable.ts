import type {
  IAutoMovieRenderDrawable,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";

import { surfaceGraphicNodeName } from "./surfaceGraphicNodeName";

/** One surface graphic track as a semantic-mask drawable belonging to its node. */
export function surfaceGraphicDrawable({
  node,
  surface,
}: Pick<
  IAutoMovieSurfaceGraphicTrack,
  "node" | "surface"
>): IAutoMovieRenderDrawable {
  const name: string = surfaceGraphicNodeName(node, surface);
  return {
    id: name,
    kind: "surface-graphic",
    label: null,
    owner: `node:${node}`,
    nodes: [name],
  };
}
