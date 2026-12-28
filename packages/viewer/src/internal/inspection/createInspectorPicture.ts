import type { IInspectorPicture } from "./IInspectorPicture";
import type { IInspectorStages } from "./IInspectorStages";

/** Create a picture that holds no layer and is not prepared yet. */
export function createInspectorPicture(
  stages: Pick<IInspectorStages, "film">,
): IInspectorPicture {
  return {
    beauty: stages.film?.open() ?? null,
    shown: null,
    alone: null,
    composites: false,
    draw: null,
  };
}
