import type { IToolPoseChoice } from "./IToolPoseChoice";
import type { ISawPoseFit } from "./ISawPoseFit";

export interface ISawPoseChoice extends IToolPoseChoice {
  fit: ISawPoseFit;
}
