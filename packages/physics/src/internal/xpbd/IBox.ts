import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IBox {
  center: IAutoMovieVector3;
  orientation: IAutoMovieQuaternion;
  halfExtents: IAutoMovieVector3;
  mass: number | null;
  friction: number;
  restitution: number;
}
