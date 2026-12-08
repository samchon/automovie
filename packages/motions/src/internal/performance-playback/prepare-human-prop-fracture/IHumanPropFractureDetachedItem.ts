import type {
  IAutoMovieMotionHumanObject,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IHumanPropFractureDetachedItem<
  Piece extends IAutoMovieMotionHumanObject.IModel,
> {
  fragment: string;
  model: Piece;
  at: (t: number) => IAutoMovieRigidTransform;
}
