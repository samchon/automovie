import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  prepareMountTread,
  type IPrepareMountTreadCandidate,
  type IPrepareMountTreadPlate,
} from "./prepareMountTread";

export interface ITread {
  side: AutoMovieHumanSide;
  frame: IAutoMovieRigidTransform;
  plate: IPrepareMountTreadPlate;
  iron: Parameters<typeof prepareMountTread>[0]["iron"];
  candidate: IPrepareMountTreadCandidate;
}
