import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
} from "../../authoring/AutoMovieMotionHumanAuthoring";
import {
  AutoMovieMotionHumanWeapon,
} from "../../authoring/AutoMovieMotionHumanWeapon";
import type { StageKind } from "./prepare-staged-blade-action/StageKind";
import type {
  StageParameters,
} from "./prepare-staged-blade-action/StageParameters";
import { request } from "./prepare-staged-blade-action/request";

/** Prepare the selected stage beat with the occurrence's original parameters. */
export function prepareStagedBladeAction<Kind extends StageKind>(
  context: IAutoMovieMotionHumanActionContext<NoInfer<StageParameters<Kind>>>,
  kind: Kind,
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const staging = AutoMovieMotionHumanWeapon.stageBlade(context, request[kind](context.params));
  if (!staging.success) return staging;
  return { success: true, value: AutoMovieMotionHumanAuthoring.prepare(context, staging.value) };
}
