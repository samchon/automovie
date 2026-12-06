import type { IToolWork } from "../IToolWork";
import type { ISawPoseFit } from "./ISawPoseFit";

export interface IToolPoseChoice {
  pose: IToolWork;
  fit?: ISawPoseFit;
}
