import {
  AutoMovieEngineMotionFrame,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import { refuseMovingGrip } from "../grasp/refuseMovingGrip";

/** Read the translating site's incoming velocity before custody changes. */
export function readGripArrival(
  context: IAutoMovieMotionHumanActionContext,
  target: IAutoMovieMotionFrameTarget,
  closed: number,
): IAutoMovieVector3 {
  // Preparing the placed action can already see its own grip on the
  // outgoing side. Keep all three frame samples strictly on the incoming
  // side, including after the grip time's conversion to the film clock.
  const margin: number =
    4 * Number.EPSILON * Math.max(1, Math.abs(context.offset + closed));
  const lookBack: number = AutoMovieEngineMotionFrame.STEP + margin;
  const sample = prepareHumanFrame(context, target)().sample(closed - lookBack);
  // Advance the central derivative to closure with its acceleration. This
  // gives the three-point endpoint derivative for a quadratic path.
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    sample.velocity,
    sample.acceleration,
    lookBack,
  );
  if (
    AutoMovieEngineVector3.length(sample.angularVelocity) > 1e-9 ||
    AutoMovieEngineVector3.length(velocity) <= 1e-9
  )
    refuseMovingGrip(closed, "the closing site must translate without turning");
  return velocity;
}
