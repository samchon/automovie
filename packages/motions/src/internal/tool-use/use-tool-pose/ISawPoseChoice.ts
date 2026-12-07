import type { ISawPoseFit } from "./ISawPoseFit";
import type { IToolPoseChoice } from "./IToolPoseChoice";

export interface ISawPoseChoice extends IToolPoseChoice {
  fit: ISawPoseFit;
}
