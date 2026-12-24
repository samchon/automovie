import type { IAutoMovieRigPose } from "@automovie/interface";

/** The pose of the rig of `createTubeRig` with its spine flexed by some degrees. */
export function bendTube(flexion: number = 0): IAutoMovieRigPose {
  return { root: null, values: [{ coordinate: { of: "spine", axis: "flexion" }, value: flexion }] };
}
