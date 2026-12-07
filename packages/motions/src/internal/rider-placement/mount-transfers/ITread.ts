import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IPrepareMountTreadCandidate } from "./IPrepareMountTreadCandidate";
import type { IPrepareMountTreadPlate } from "./IPrepareMountTreadPlate";
import type { prepareMountTread } from "./prepareMountTread";

export interface ITread {
  side: AutoMovieHumanSide;
  frame: IAutoMovieRigidTransform;
  plate: IPrepareMountTreadPlate;
  iron: Parameters<typeof prepareMountTread>[0]["iron"];
  candidate: IPrepareMountTreadCandidate;
}
