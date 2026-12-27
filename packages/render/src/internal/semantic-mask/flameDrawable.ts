import type {
  IAutoMovieFlameCue,
  IAutoMovieRenderDrawable,
} from "@automovie/interface";

import { flameNodeName } from "./flameNodeName";

/** One flame cue as a semantic-mask drawable belonging to its node. */
export function flameDrawable({
  id,
  node,
}: Pick<IAutoMovieFlameCue, "id" | "node">): IAutoMovieRenderDrawable {
  const name: string = flameNodeName(node, id);
  return {
    id: name,
    kind: "flame",
    label: null,
    owner: `node:${node}`,
    nodes: [name],
  };
}
