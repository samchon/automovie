import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IPostureLimbReader<Link extends string> {
  parent: Link;
  place(
    t: number,
    parent: IAutoMovieRigidTransform,
    pose: Partial<Record<Link, IAutoMovieQuaternion>>,
  ): void;
}
