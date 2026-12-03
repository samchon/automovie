import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface ILimbKey {
  time: number;
  type: "pass" | "stop";
  tip: IAutoMovieRigidTransform;
  rotations: readonly IAutoMovieQuaternion[];
  distal: IAutoMovieQuaternion | undefined;
  seated: boolean;
}
