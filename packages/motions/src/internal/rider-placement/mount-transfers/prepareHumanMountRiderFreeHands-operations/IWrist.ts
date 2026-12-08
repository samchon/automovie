import type { AutoMovieHumanoidBone } from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../../body-kinematics/prepareResolveHumanPosture";

/**
 * A requested wrist: its bone, its side, its index and its elbow's bone.
 */
export interface IWrist {
  bone: AutoMovieHumanoidBone;
  left: boolean;
  index: number;
  elbow: AutoMovieHumanoidBone;
  elbowIndex: number;
  resolve: ReturnType<typeof prepareResolveHumanPosture>;
}
