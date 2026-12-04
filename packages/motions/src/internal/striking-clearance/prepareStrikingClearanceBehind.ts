import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanObstacle,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanObstacleBlocking } from "../object-obstacles/prepareHumanObstacleBlocking";
import { prepareHumanFootPoint } from "../../posture/internal/prepareHumanFootPoint";
import { measureStrikingStanceLength } from "../striking-guard/measureStrikingStanceLength";

/** Prepare the rear clearance from the stage obstacles. */
export function prepareStrikingClearanceBehind(
  context: Pick<IAutoMovieMotionHumanActionContext, BehindContext>,
  line: IAutoMovieVector3,
): (
  feet: Readonly<
    Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
  >,
) => number {
  const limit: number = measureStrikingStanceLength(context.body);
  const back: IAutoMovieVector3 = AutoMovieEngineVector3.scale(line, limit);
  const size: IAutoMovieMotionHumanObstacle.INeed = {
    breadth: context.body.measure.chestBreadth,
    height: context.body.measure.stature,
  };
  const heels: readonly [
    AutoMovieHumanSide,
    ReturnType<ReturnType<typeof prepareHumanFootPoint>>,
  ][] = [
    ["left", prepareHumanFootPoint(context.body, "left", "heel")()],
    ["right", prepareHumanFootPoint(context.body, "right", "heel")()],
  ];
  return (
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >,
  ): number => {
    let room: number = limit;
    for (const [side, heelAt] of heels) {
      const heel: IAutoMovieVector3 = heelAt(feet[side]);
      // The scene's solids as they stand at this read.
      const block: IAutoMovieMotionHumanObstacle.IBlock | null =
        prepareHumanObstacleBlocking(
          context.obstacles(),
          size,
        )(heel, AutoMovieEngineVector3.subtract(heel, back));
      if (block !== null) room = Math.min(room, block.distance);
    }
    return room;
  };
}

type BehindContext = "body" | "obstacles";
