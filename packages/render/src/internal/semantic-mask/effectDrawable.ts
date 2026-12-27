import type {
  IAutoMovieCompiledEffect,
  IAutoMovieRenderDrawable,
} from "@automovie/interface";

import { effectNodeName } from "./effectNodeName";

/** One compiled effect as a semantic-mask drawable. */
export function effectDrawable({
  id,
  zone,
  kind,
}: Pick<
  IAutoMovieCompiledEffect,
  "id" | "zone" | "kind"
>): IAutoMovieRenderDrawable {
  return {
    id: `effect:${id}`,
    kind: "effect",
    label: kind,
    owner: null,
    nodes: [effectNodeName(zone, id)],
  };
}
