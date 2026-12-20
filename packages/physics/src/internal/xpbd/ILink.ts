import type {
  IAutoMoviePhysicalJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IBody } from "./IBody";

export interface ILink {
  parent: IBody;
  child: IBody;
  parentFrame: IAutoMovieRigidTransform;
  childFrame: IAutoMovieRigidTransform;
  joint: IAutoMoviePhysicalJoint;
}
