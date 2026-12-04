import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanStrikingStance,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { prepareHumanFramePoint } from "../../posture/internal/prepareHumanFramePoint";
import { STRIKING_GUARD_STANCE } from "./STRIKING_GUARD_STANCE";
import { STRIKING_STANCE } from "../striking-actions/STRIKING_STANCE";
import { measureStrikingStanceLength } from "./measureStrikingStanceLength";

/** Place both feet in the staged stance's floor frame. */
export function placeStrikingStanceFeet(
  body: IAutoMovieMotionHumanBody,
  stance: IAutoMovieMotionHumanStrikingStance.IStance,
  centre: IAutoMovieVector3,
): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
  const frame: IAutoMovieMotionHumanFrame = {
    origin: { x: centre.x, y: 0, z: centre.z },
    yaw: stance.line,
  };
  const half: number = measureStrikingStanceLength(body) / 2;
  const place: ReturnType<typeof prepareHumanFramePoint> =
    prepareHumanFramePoint(frame);
  const out = {} as Record<
    AutoMovieHumanSide,
    IAutoMovieMotionHumanFoot.IPlacement
  >;
  for (const side of ["left", "right"] as const) {
    const lead: boolean = side === stance.lead;
    const x: number = (side === "left" ? 1 : -1) * body.measure.hipHalfWidth;
    const ankle: IAutoMovieVector3 = place({
      x,
      y: body.measure.ankleHeight,
      z: lead ? half : -half,
    });
    const outward: number = side === "left" ? 1 : -1;
    const toe: number =
      stance.line +
      (lead
        ? stance.lead === "left"
          ? -STRIKING_GUARD_STANCE.leadToe
          : STRIKING_GUARD_STANCE.leadToe
        : outward * STRIKING_STANCE.rearToe);
    out[side] = { ankle, rotation: HumanFootRotation(toe, 0) };
  }
  return out;
}
