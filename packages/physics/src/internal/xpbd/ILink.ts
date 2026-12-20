import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IBody } from "./IBody";

export interface ILink {
  parent: IBody;
  child: IBody;
  parentFrame: IAutoMovieRigidTransform;
  childFrame: IAutoMovieRigidTransform;
  joint: IAutoMoviePhysicalJoint;
  motor?: {
    strength: number;
    angles: IAutoMovieVector3;
    diagnostic: IAutoMoviePhysicalSimulationInput.IDiagnostic;
  };
}
