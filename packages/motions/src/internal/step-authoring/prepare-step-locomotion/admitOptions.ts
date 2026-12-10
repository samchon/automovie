import type { IAutoMovieMotionHumanStep } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { unsupported as prepareStepLocomotionUnsupported } from "./unsupported";

/** Admit the stepping options the existing level gait supports. */
export function admitOptions(props: IAutoMovieMotionHumanStep.IMeasureLocomote): void {
  AutoMovieMotionHumanRefusal.Bound.one("mode", props.mode, [
    "walk",
    "run",
    "backpedal",
    "crouch",
  ]);
  if (props.profile !== undefined && props.mode !== "walk")
    throw prepareStepLocomotionUnsupported("profile", props.profile.kind, "use the measured profile in walk mode");
  if (props.entrain !== undefined && props.mode !== "walk")
    throw prepareStepLocomotionUnsupported("entrain", null, "entrain a walk");
  if ((props.medium?.length ?? 0) > 0 && props.mode !== "walk")
    throw prepareStepLocomotionUnsupported("medium", null, "use walk mode through a medium");
  if (props.turn !== undefined)
    AutoMovieMotionHumanRefusal.Bound.one("turn", props.turn, ["step"]);
  if (props.stop === "moving")
    throw prepareStepLocomotionUnsupported("stop", "moving", "use a rest boundary");
  if (props.load !== undefined)
    throw prepareStepLocomotionUnsupported("load", null, "omit load for level locomotion");
}
