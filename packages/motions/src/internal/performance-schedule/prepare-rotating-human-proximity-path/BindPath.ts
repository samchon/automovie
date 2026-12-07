import type {
  IAutoMovieResolveContactEventsRigidPath,
  IAutoMovieVector3,
} from "@automovie/interface";

export type BindPath = (
  point: (time: number) => IAutoMovieVector3,
) => IAutoMovieResolveContactEventsRigidPath;
