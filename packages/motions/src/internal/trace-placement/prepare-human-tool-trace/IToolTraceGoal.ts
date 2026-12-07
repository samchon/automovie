import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
} from "@automovie/interface";

export type IToolTraceGoal = Pick<IAutoMovieHumanLimbGoal, "point"> & {
  rotation: IAutoMovieQuaternion;
};
