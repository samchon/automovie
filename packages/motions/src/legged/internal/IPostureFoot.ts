import type { IAutoMovieEffector } from "@automovie/interface";

export interface IPostureFoot<Effector extends string, Link extends string> {
  id: Effector;
  effector: IAutoMovieEffector<Link>;
  pair: "fore" | "hind";
  side: "left" | "right";
}
