import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBeneathLimbKey } from "../IHumanBeneathLimbKey";

export interface IHand {
  wrist: IAutoMovieRigidTransform;
  palm: IAutoMovieVector3;
  normal: IAutoMovieVector3;
  release: IAutoMovieVector3;
  catch: IAutoMovieVector3;
  bend: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  keys: IHumanBeneathLimbKey[];
  until: number;
}
