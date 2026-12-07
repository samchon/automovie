import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import type { ISprintSetBridge } from "./ISprintSetBridge";

/** Place the sprinter's hand support at the line from the selected stance frame. */
export function sprintStartSetHands(
  body: IAutoMovieMotionHumanBody,
  world: ReturnType<typeof prepareHumanFramePoint>,
  side: AutoMovieHumanSide,
): ISprintSetBridge {
  const index: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "indexPad",
    "bridge",
  )().point;
  const thumb: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "thumbPad",
    "bridge",
  )().point;
  const spread: number = AutoMovieEngineVector3.distance(index, thumb);
  const out: number = side === "left" ? 1 : -1;
  function at(lateral: number): IAutoMovieVector3 {
    return world({
      x: out * (body.measure.shoulderHalfWidth + lateral),
      y: 0,
      z: body.measure.footLength,
    });
  }
  const reach: number = AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.prepareLerp(index, thumb)(0.5),
  );
  return {
    targets: [
      {
        bone: side === "left" ? "leftHand" : "rightHand",
        point: index,
        goal: at(spread / 2),
        axes: ["x", "z"],
      },
      {
        bone: side === "left" ? "leftHand" : "rightHand",
        point: thumb,
        goal: at(-spread / 2),
        axes: ["x", "z"],
      },
    ],
    wrist: { ...at(0), y: reach },
  };
}
