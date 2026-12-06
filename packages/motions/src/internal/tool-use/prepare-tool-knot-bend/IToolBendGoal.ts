import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A wrist goal: its place, world metres, and the hand's rotation. */
export interface IToolBendGoal {
  point: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}
