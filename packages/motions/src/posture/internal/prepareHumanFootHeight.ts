import type { AutoMovieHumanSide, IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot, IAutoMovieVector3 } from "@automovie/interface";
import { humanFootOffset } from "./humanFootOffset";
import { prepareHumanFootHeightHeight } from "./prepareHumanFootHeightHeight";

/*
 * Prepare only the world height of one fixed articulated sole socket.
 * Parameter body: The unchanged canonical body owning its socket and rest joints.
 * Parameter side: The foot.
 * Parameter point: The same sole socket or toes joint accepted by HumanFoot.point.
 * Parameter toes: Fixed toe flexion, degrees; zero when absent.
 * Returns: The exact metre Y component of HumanFoot.point for each actual
 * placement.
 */
export function prepareHumanFootHeight(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  point: PrepareHumanFootHeightPoint,
  toes: number = 0,
): (foot: IAutoMovieMotionHumanFoot.IPlacement) => number {
  const local: IAutoMovieVector3 = humanFootOffset(
    body,
    side,
    point,
    toes,
  );
  return (foot: IAutoMovieMotionHumanFoot.IPlacement): number =>
    prepareHumanFootHeightHeight(local, foot);
}

type PrepareHumanFootHeightPoint = "heel" | "ball" | "toe" | "sole" | "mtp";
