import {
  AutoMovieMotionHumanWeapon,
} from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanWeapon";
import type { StageKind } from "./StageKind";
import type { StageParameters } from "./StageParameters";

export const request: {
  [Kind in StageKind]: (
    params: StageParameters<Kind>,
  ) => AutoMovieMotionHumanWeapon.StagedBlade;
} = {
  stageBladeFootwork: (params) => ({ type: "stageBladeFootwork", params }),
  enGarde: (params) => ({ type: "enGarde", params }),
  cut: (params) => ({ type: "cut", params }),
  lunge: (params) => ({ type: "lunge", params }),
  parry: (params) => ({ type: "parry", params }),
  bind: (params) => ({ type: "bind", params }),
  riposte: (params) => ({ type: "riposte", params }),
  taken: (params) => ({ type: "taken", params }),
};
