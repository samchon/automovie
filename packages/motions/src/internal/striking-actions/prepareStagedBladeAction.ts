import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconBladeParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanWeapon } from "../../authoring/AutoMovieMotionHumanWeapon";

type StageKind = AutoMovieMotionHumanWeapon.StagedBlade["type"];
type StageParameters<Kind extends StageKind> =
  IAutoMovieMotionHumanLexiconBladeParams[Kind];

const request: {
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

/** Prepare the selected stage beat with the occurrence's original parameters. */
export function prepareStagedBladeAction<Kind extends StageKind>(
  context: IAutoMovieMotionHumanActionContext<NoInfer<StageParameters<Kind>>>,
  kind: Kind,
): IAutoMovieMotionHumanPrepared {
  return AutoMovieMotionHumanAuthoring.prepare(
    context,
    AutoMovieMotionHumanWeapon.stageBlade(context, request[kind](context.params)),
  );
}
