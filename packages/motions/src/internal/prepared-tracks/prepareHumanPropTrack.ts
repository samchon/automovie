import type { IAutoMovieMotionHumanPreparedProp } from "@automovie/interface";

import type { IHumanPropTrackKeys } from "./IHumanPropTrackKeys";
import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

/*
 * A prop's place and rotation as a prop track. In the frame of the hand that
 * holds it, its keys are the in-hand motion: a pen turned in the fingers, a
 * coin rolled across them.
 */
export function prepareHumanPropTrack(
  keys: IHumanPropTrackKeys,
): IAutoMovieMotionHumanPreparedProp {
  return {
    type: "prop",
    ...prepareHumanTrackBase(keys),
    prop: keys.prop,
    ...(keys.input === undefined ? {} : { input: keys.input }),
    ...(keys.upright === undefined ? {} : { upright: keys.upright }),
    position: prepareHumanCurve({ type: "vector", keys: keys.position }),
    rotation: prepareHumanCurve({ type: "rotation", keys: keys.rotation }),
  };
}
