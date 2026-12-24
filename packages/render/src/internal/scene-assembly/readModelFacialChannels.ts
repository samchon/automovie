import type {
  AutoMovieFacialControlChannel,
  IAutoMovieModel,
} from "@automovie/interface";

import { listFacialChannels } from "../skeletal-pose/listFacialChannels";

/** The channels past ARKit's 52 that a mesh part of the model has a target for. */
export function readModelFacialChannels(
  model: IAutoMovieModel,
): AutoMovieFacialControlChannel[] {
  return listFacialChannels(
    model.parts.flatMap(({ geometry }): string[] =>
      geometry.type === "mesh"
        ? (geometry.mesh.targets ?? []).map(({ name }) => name)
        : [],
    ),
  );
}
