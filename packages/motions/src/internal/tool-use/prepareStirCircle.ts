import {
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanToolWork } from "./IHumanToolWork";
import type { IStir } from "./prepare-human-tool-stir/IStir";

/** Bind the vessel and arm dimensions once, before any grip or stance trial. */
export function prepareStirCircle(
  stir: Pick<IStir, "frame" | "inside" | "rim" | "forearm">,
): {
  floor: IAutoMovieVector3;
  depth: number;
  work: (forward: IAutoMovieVector3) => IHumanToolWork;
} {
  const place = AutoMovieCoreRigidTransform.preparePoint(stir.frame);
  const floor = place(stir.inside.frame.translation);
  const depth = (place(stir.rim.frame.translation).y - floor.y) / 2;
  const radius = Math.min(stir.forearm / 3, stir.inside.width! / 4);
  const centre = { x: floor.x, y: floor.y + depth, z: floor.z };
  return {
    floor,
    depth,
    work: (forward) => ({
      on: AutoMovieCoreVector3.subtract(
        centre,
        AutoMovieCoreVector3.scale(forward, radius),
      ),
      radius,
    }),
  };
}
